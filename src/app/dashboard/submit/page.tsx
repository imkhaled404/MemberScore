"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Send,
  X,
  Paperclip,
} from "lucide-react";
import { useLocale } from "@/components/Providers";

interface SubItemConfig {
  key: string;
  label: string;
  maxPoints: number;
}

interface ActivityRuleItem {
  id: string;
  version: number;
  measurementType: "DAILY" | "WEEKLY" | "MONTHLY";
  scoringMethod: "FIXED" | "PER_UNIT" | "SUB_ITEMS";
  maxPoints: number;
  pointsPerUnit: number | null;
  unitLabel: string | null;
  maxCap: number;
  isBonus: boolean;
  documentPolicy: "REQUIRED" | "OPTIONAL" | "DISABLED";
  allowedFileTypes: string;
  maxFileSizeMb: number;
  approvalRequired: boolean;
  subItemsConfig: SubItemConfig[] | null;
}

interface ActivityItem {
  id: string;
  name: string;
  nameBn: string | null;
  description: string | null;
  rules: ActivityRuleItem[];
}

interface CategoryItem {
  id: string;
  name: string;
  nameBn: string | null;
  maxPoints: number;
  sortOrder: number;
  activities: ActivityItem[];
}

interface PeriodItem {
  id: string;
  code: string;
  name: string;
  status: string;
}

interface UploadedFileMeta {
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
}

interface RowState {
  quantity: number;
  subItemValues: Record<string, number>;
  notes: string;
  files: UploadedFileMeta[];
}

export default function SubmitActivitySheetPage() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/categories").then((r) => r.json()),
      fetch("/api/admin/periods").then((r) => r.json()),
    ])
      .then(([catRes, perRes]) => {
        const cats: CategoryItem[] = catRes.categories || [];
        setCategories(cats);
        const openPeriods = (perRes.periods || []).filter(
          (p: PeriodItem) => p.status === "OPEN"
        );
        setPeriods(openPeriods);
        if (openPeriods.length > 0) setPeriodId(openPeriods[0].id);

        const initRows: Record<string, RowState> = {};
        for (const c of cats) {
          for (const a of c.activities) {
            initRows[a.id] = {
              quantity: 0,
              subItemValues: {},
              notes: "",
              files: [],
            };
          }
        }
        setRows(initRows);
      })
      .finally(() => setLoading(false));
  }, []);

  function getRow(activityId: string): RowState {
    return (
      rows[activityId] ?? {
        quantity: 0,
        subItemValues: {},
        notes: "",
        files: [],
      }
    );
  }

  function updateRow(activityId: string, patch: Partial<RowState>) {
    setRows((prev) => ({
      ...prev,
      [activityId]: { ...getRow(activityId), ...patch },
    }));
  }

  function calcRowPoints(act: ActivityItem): number {
    const rule = act.rules[0];
    if (!rule) return 0;
    const state = getRow(act.id);
    const cap = Math.min(rule.maxCap, rule.maxPoints);

    if (rule.scoringMethod === "FIXED") {
      return state.quantity > 0 ? cap : 0;
    }
    if (rule.scoringMethod === "PER_UNIT") {
      return Math.min(
        cap,
        Math.round(state.quantity * (rule.pointsPerUnit ?? 1) * 100) / 100
      );
    }
    if (rule.scoringMethod === "SUB_ITEMS" && Array.isArray(rule.subItemsConfig)) {
      const sum = rule.subItemsConfig.reduce((acc, item) => {
        const val = Math.min(
          Math.max(0, Number(state.subItemValues[item.key] ?? 0)),
          item.maxPoints
        );
        return acc + val;
      }, 0);
      return Math.min(cap, Math.round(sum * 100) / 100);
    }
    return 0;
  }

  const allActivities = categories.flatMap((c) => c.activities);
  const filledActivities = allActivities.filter((a) => calcRowPoints(a) > 0);
  const totalBaseEst = categories.reduce((sum, cat) => {
    const catSum = cat.activities
      .filter((a) => !a.rules[0]?.isBonus)
      .reduce((s, a) => s + calcRowPoints(a), 0);
    return sum + Math.min(cat.maxPoints, catSum);
  }, 0);
  const totalBonusEst = allActivities
    .filter((a) => a.rules[0]?.isBonus)
    .reduce((s, a) => s + calcRowPoints(a), 0);

  async function handleFileUpload(
    activityId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setError("");
    setUploadingId(activityId);

    try {
      const uploaded: UploadedFileMeta[] = [];
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("activityId", activityId);

        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "File upload failed");
          break;
        }
        uploaded.push(data.file);
      }
      if (uploaded.length > 0) {
        const current = getRow(activityId);
        updateRow(activityId, { files: [...current.files, ...uploaded] });
      }
    } finally {
      setUploadingId(null);
      e.target.value = "";
    }
  }

  async function handleBulkSubmit() {
    setError("");
    setSuccess("");

    if (!periodId) {
      setError("Please select an open scoring period.");
      return;
    }

    if (filledActivities.length === 0) {
      setError("Please enter at least one activity score before submitting.");
      return;
    }

    // Client-side check for required documents
    for (const act of filledActivities) {
      const rule = act.rules[0];
      const state = getRow(act.id);
      if (rule?.documentPolicy === "REQUIRED" && state.files.length === 0) {
        setError(`Proof document is required for "${act.name}".`);
        return;
      }
    }

    setSubmitting(true);
    const items = filledActivities.map((act) => {
      const state = getRow(act.id);
      return {
        activityId: act.id,
        quantity: state.quantity,
        subItemValues: state.subItemValues,
        notes: state.notes,
        files: state.files,
      };
    });

    const res = await fetch("/api/submissions/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ periodId, items }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error || "Submission failed");
      return;
    }

    setSuccess(`Successfully submitted ${data.count} activities!`);
    setTimeout(() => router.push("/dashboard"), 1200);
  }

  if (loading) {
    return <div className="p-8 text-center text-slate-500">{t.loading}</div>;
  }

  return (
    <div className="space-y-5 pb-12">
      {/* Sticky Top Control Bar */}
      <div className="sticky top-16 z-20 bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white border border-emerald-500/25 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">
            {t.submitActivity} — Scoring Sheet
          </h1>
          <p className="text-xs text-slate-300">
            Enter your scores directly in the sheet below and submit all at once.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={periodId}
            onChange={(e) => setPeriodId(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-emerald-500/30 rounded-xl text-sm font-medium text-white outline-none"
          >
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs">
            <span className="text-slate-200">Est. Total: </span>
            <strong className="text-base text-emerald-300">{Math.round(totalBaseEst * 100) / 100}</strong>
            {totalBonusEst > 0 && (
              <span className="ml-1.5 text-cyan-300 font-bold">
                (+{Math.round(totalBonusEst * 100) / 100} bonus)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleBulkSubmit}
            disabled={submitting || !!uploadingId}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-950/50 transition"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? "Submitting..."
              : `Submit Filled (${filledActivities.length})`}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          {success}
        </div>
      )}

      {/* Excel-Style Category Tables */}
      <div className="space-y-6">
        {categories.map((cat) => {
          const catSubtotal = cat.activities.reduce(
            (sum, a) => sum + calcRowPoints(a),
            0
          );

          return (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              {/* Category Header */}
              <div className="px-4 sm:px-5 py-3 bg-gradient-to-r from-slate-900 to-emerald-950 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-sm sm:text-base">
                    {cat.sortOrder}.{" "}
                    {locale === "bn" && cat.nameBn ? cat.nameBn : cat.name}
                  </span>
                  <span className="text-xs text-slate-300">
                    (Max {cat.maxPoints} pts)
                  </span>
                </div>
                <div className="text-xs font-semibold bg-slate-800/90 px-3 py-1 rounded-lg">
                  Claimed: <span className="text-emerald-300">{Math.round(catSubtotal * 100) / 100}</span> / {cat.maxPoints}
                </div>
              </div>

              {/* Mobile Card View (No Horizontal Scroll) */}
              <div className="md:hidden divide-y divide-slate-100">
                {cat.activities.map((act) => {
                  const rule = act.rules[0];
                  if (!rule) return null;
                  const state = getRow(act.id);
                  const pts = calcRowPoints(act);
                  const cap = Math.min(rule.maxCap, rule.maxPoints);

                  return (
                    <div
                      key={act.id}
                      className={`p-4 space-y-3 ${pts > 0 ? "bg-emerald-50/40" : "bg-white"}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span>{locale === "bn" && act.nameBn ? act.nameBn : act.name}</span>
                            {rule.isBonus && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                BONUS
                              </span>
                            )}
                          </div>
                          {act.description && (
                            <p className="text-xs text-slate-500 mt-0.5">{act.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] text-slate-500">
                            <span className="px-1.5 py-0.5 bg-slate-100 rounded">{rule.measurementType}</span>
                            <span>{rule.approvalRequired ? "Approval" : "Auto"}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`font-bold text-base ${pts > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                            {pts}
                          </span>
                          <span className="text-xs text-slate-400"> / {cap}</span>
                        </div>
                      </div>

                      {rule.scoringMethod === "FIXED" && (
                        <label className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-slate-200 bg-white">
                          <input
                            type="checkbox"
                            checked={state.quantity > 0}
                            onChange={(e) =>
                              updateRow(act.id, { quantity: e.target.checked ? 1 : 0 })
                            }
                            className="w-4 h-4 accent-emerald-600 rounded"
                          />
                          <span className="text-xs font-semibold text-slate-700">
                            {state.quantity > 0 ? `Completed (${cap} pts)` : `Mark Done (+${cap})`}
                          </span>
                        </label>
                      )}

                      {rule.scoringMethod === "PER_UNIT" && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={state.quantity || ""}
                            placeholder="0"
                            onChange={(e) =>
                              updateRow(act.id, { quantity: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-24 px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold bg-white"
                          />
                          <span className="text-xs text-slate-500">
                            × {rule.pointsPerUnit ?? 1} ({rule.unitLabel || "unit"})
                          </span>
                        </div>
                      )}

                      {rule.scoringMethod === "SUB_ITEMS" &&
                        Array.isArray(rule.subItemsConfig) && (
                          <div className="space-y-2">
                            {rule.subItemsConfig.map((si) => (
                              <div key={si.key} className="flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-600">{si.label}</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={si.maxPoints}
                                  step="0.25"
                                  placeholder={`/${si.maxPoints}`}
                                  value={state.subItemValues[si.key] ?? ""}
                                  onChange={(e) =>
                                    updateRow(act.id, {
                                      subItemValues: {
                                        ...state.subItemValues,
                                        [si.key]: Math.max(0, Number(e.target.value)),
                                      },
                                    })
                                  }
                                  className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                      <div className="flex flex-wrap items-center gap-2">
                        {rule.documentPolicy !== "DISABLED" && (
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-emerald-600" />
                            <span>
                              {uploadingId === act.id
                                ? "Uploading..."
                                : rule.documentPolicy === "REQUIRED"
                                ? "Upload *"
                                : "Upload"}
                            </span>
                            <input
                              type="file"
                              multiple
                              onChange={(e) => handleFileUpload(act.id, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                        <input
                          type="text"
                          placeholder="Optional note..."
                          value={state.notes}
                          onChange={(e) => updateRow(act.id, { notes: e.target.value })}
                          className="flex-1 min-w-[140px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white"
                        />
                      </div>

                      {state.files.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {state.files.map((f, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-[11px] text-slate-700"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span className="truncate max-w-[140px]">{f.originalName}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateRow(act.id, {
                                    files: state.files.filter((_, i) => i !== idx),
                                  })
                                }
                                className="text-red-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Sheet Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 min-w-[220px]">Activity</th>
                      <th className="px-4 py-2.5 min-w-[210px]">Entry / Score Input</th>
                      <th className="px-4 py-2.5 min-w-[160px]">Proof Document</th>
                      <th className="px-4 py-2.5 min-w-[150px]">Note</th>
                      <th className="px-4 py-2.5 text-right w-24">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cat.activities.map((act) => {
                      const rule = act.rules[0];
                      if (!rule) return null;
                      const state = getRow(act.id);
                      const pts = calcRowPoints(act);
                      const cap = Math.min(rule.maxCap, rule.maxPoints);

                      return (
                        <tr
                          key={act.id}
                          className={
                            pts > 0 ? "bg-brand-50/30" : "hover:bg-slate-50/70"
                          }
                        >
                          {/* Activity Info */}
                          <td className="px-4 py-3 align-top">
                            <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                              <span>
                                {locale === "bn" && act.nameBn
                                  ? act.nameBn
                                  : act.name}
                              </span>
                              {rule.isBonus && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                  <Sparkles className="w-2.5 h-2.5" /> BONUS
                                </span>
                              )}
                            </div>
                            {act.description && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {act.description}
                              </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400 font-medium">
                              <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">
                                {rule.measurementType}
                              </span>
                              <span>Max {cap} pts</span>
                              <span>• {rule.approvalRequired ? "Approval" : "Auto"}</span>
                            </div>
                          </td>

                          {/* Dynamic Entry Input */}
                          <td className="px-4 py-3 align-top">
                            {rule.scoringMethod === "FIXED" && (
                              <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50">
                                <input
                                  type="checkbox"
                                  checked={state.quantity > 0}
                                  onChange={(e) =>
                                    updateRow(act.id, {
                                      quantity: e.target.checked ? 1 : 0,
                                    })
                                  }
                                  className="w-4 h-4 accent-brand-600 rounded"
                                />
                                <span className="text-xs font-semibold text-slate-700">
                                  {state.quantity > 0
                                    ? `Completed (${cap} pts)`
                                    : `Mark Done (+${cap})`}
                                </span>
                              </label>
                            )}

                            {rule.scoringMethod === "PER_UNIT" && (
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={state.quantity || ""}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateRow(act.id, {
                                      quantity: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold bg-white"
                                />
                                <span className="text-xs text-slate-500">
                                  × {rule.pointsPerUnit ?? 1} ({rule.unitLabel || "unit"})
                                </span>
                              </div>
                            )}

                            {rule.scoringMethod === "SUB_ITEMS" &&
                              Array.isArray(rule.subItemsConfig) && (
                                <div className="space-y-1.5">
                                  {rule.subItemsConfig.map((si) => (
                                    <div
                                      key={si.key}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="text-[11px] text-slate-600 truncate max-w-[130px]" title={si.label}>
                                        {si.label}
                                      </span>
                                      <input
                                        type="number"
                                        min={0}
                                        max={si.maxPoints}
                                        step="0.25"
                                        placeholder={`/${si.maxPoints}`}
                                        value={state.subItemValues[si.key] ?? ""}
                                        onChange={(e) =>
                                          updateRow(act.id, {
                                            subItemValues: {
                                              ...state.subItemValues,
                                              [si.key]: Math.max(
                                                0,
                                                Number(e.target.value)
                                              ),
                                            },
                                          })
                                        }
                                        className="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                          </td>

                          {/* Proof Upload */}
                          <td className="px-4 py-3 align-top">
                            {rule.documentPolicy === "DISABLED" ? (
                              <span className="text-xs text-slate-400">Not required</span>
                            ) : (
                              <div className="space-y-1.5">
                                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                                  <Upload className="w-3.5 h-3.5 text-brand-600" />
                                  <span>
                                    {uploadingId === act.id
                                      ? "Uploading..."
                                      : rule.documentPolicy === "REQUIRED"
                                      ? "Upload *"
                                      : "Upload"}
                                  </span>
                                  <input
                                    type="file"
                                    multiple
                                    onChange={(e) => handleFileUpload(act.id, e)}
                                    className="hidden"
                                  />
                                </label>
                                {state.files.map((f, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between gap-1 bg-slate-100 px-2 py-0.5 rounded text-[11px] text-slate-700"
                                  >
                                    <span className="inline-flex items-center gap-1 truncate max-w-[110px]">
                                      <Paperclip className="w-3 h-3 shrink-0" />
                                      {f.originalName}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateRow(act.id, {
                                          files: state.files.filter(
                                            (_, i) => i !== idx
                                          ),
                                        })
                                      }
                                      className="text-red-500 hover:text-red-700"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>

                          {/* Note */}
                          <td className="px-4 py-3 align-top">
                            <input
                              type="text"
                              placeholder="Optional note..."
                              value={state.notes}
                              onChange={(e) =>
                                updateRow(act.id, { notes: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                            />
                          </td>

                          {/* Calculated Points */}
                          <td className="px-4 py-3 align-top text-right">
                            <span
                              className={`inline-block font-bold text-sm ${
                                pts > 0 ? "text-brand-600" : "text-slate-400"
                              }`}
                            >
                              {pts}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {" "}
                              / {cap}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Submit Bar */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleBulkSubmit}
          disabled={submitting || !!uploadingId}
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md"
        >
          <Send className="w-4 h-4" />
          {submitting
            ? "Submitting..."
            : `Submit Filled Activities (${filledActivities.length})`}
        </button>
      </div>
    </div>
  );
}
