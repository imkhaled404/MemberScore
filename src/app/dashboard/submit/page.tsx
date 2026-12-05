"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Send,
  X,
  Paperclip,
  Plus,
  Minus,
  Check,
  Calendar,
  FileWarning,
  RotateCcw,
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

const EMPTY_ROW: RowState = {
  quantity: 0,
  subItemValues: {},
  notes: "",
  files: [],
};

export default function SubmitActivitySheetPage() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState<string>("ALL");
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
            initRows[a.id] = { quantity: 0, subItemValues: {}, notes: "", files: [] };
          }
        }
        setRows(initRows);
      })
      .finally(() => setLoading(false));
  }, []);

  function getRow(activityId: string): RowState {
    return rows[activityId] ?? EMPTY_ROW;
  }

  function updateRow(activityId: string, patch: Partial<RowState>) {
    setRows((prev) => ({
      ...prev,
      [activityId]: { ...(prev[activityId] ?? EMPTY_ROW), ...patch },
    }));
  }

  function clearAll() {
    const reset: Record<string, RowState> = {};
    for (const c of categories) {
      for (const a of c.activities) {
        reset[a.id] = { quantity: 0, subItemValues: {}, notes: "", files: [] };
      }
    }
    setRows(reset);
    setError("");
    setSuccess("");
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
  const missingProofActivities = filledActivities.filter((a) => {
    const rule = a.rules[0];
    return rule?.documentPolicy === "REQUIRED" && getRow(a.id).files.length === 0;
  });

  const totalBaseEst =
    Math.round(
      categories.reduce((sum, cat) => {
        const catSum = cat.activities
          .filter((a) => !a.rules[0]?.isBonus)
          .reduce((s, a) => s + calcRowPoints(a), 0);
        return sum + Math.min(cat.maxPoints, catSum);
      }, 0) * 100
    ) / 100;

  const totalBonusEst =
    Math.round(
      allActivities
        .filter((a) => a.rules[0]?.isBonus)
        .reduce((s, a) => s + calcRowPoints(a), 0) * 100
    ) / 100;

  const visibleCategories =
    activeCategoryId === "ALL"
      ? categories
      : categories.filter((c) => c.id === activeCategoryId);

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
      setError(
        locale === "bn"
          ? "অনুগ্রহ করে একটি খোলা সময়কাল নির্বাচন করুন।"
          : "Please select an open scoring period."
      );
      return;
    }

    if (filledActivities.length === 0) {
      setError(
        locale === "bn"
          ? "জমা দেওয়ার আগে অন্তত একটি কার্যক্রমে পয়েন্ট যোগ করুন।"
          : "Please fill at least one activity before submitting your report."
      );
      return;
    }

    if (missingProofActivities.length > 0) {
      const first = missingProofActivities[0];
      setError(
        locale === "bn"
          ? `"${first.nameBn || first.name}" এর জন্য প্রমাণপত্র আপলোড আবশ্যক।`
          : `Proof document is required for "${first.name}".`
      );
      setActiveCategoryId("ALL");
      document.getElementById(`activity-${first.id}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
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

    setSuccess(
      locale === "bn"
        ? `সফলভাবে ${data.count} টি কার্যক্রম জমা হয়েছে! ড্যাশবোর্ডে নেওয়া হচ্ছে...`
        : `Successfully submitted ${data.count} activities! Redirecting to dashboard...`
    );
    setTimeout(() => router.push("/dashboard"), 1100);
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 rounded-3xl bg-brand-900/15" />
        <div className="h-64 rounded-2xl bg-white border border-stone-200" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-28 lg:pb-24">
      {/* Top Heritage Report Entry Header */}
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
              {locale === "bn" ? "সহজ রিপোর্ট এন্ট্রি ফর্ম" : "Quick Activity Report Entry"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
              {t.submitActivity}
            </h1>
            <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
              {locale === "bn"
                ? "ক্যাটাগরি বেছে নিন, সম্পন্ন কাজগুলোতে টিক দিন বা সংখ্যা লিখুন এবং এক ক্লিকে রিপোর্ট জমা দিন।"
                : "Tap to mark completed tasks, adjust counts with +/- buttons, attach proof where needed, and submit all at once."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none">
              <Calendar className="w-4 h-4 text-brand-200 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Scoring period"
                value={periodId}
                onChange={(e) => setPeriodId(e.target.value)}
                className="w-full sm:w-auto pl-9 pr-8 py-2.5 bg-brand-950/60 border border-white/20 rounded-xl text-sm font-semibold text-white outline-none focus:border-gold-400"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id} className="text-ink bg-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {filledActivities.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {locale === "bn" ? "রিসেট" : "Reset"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Category Quick-Jump Tabs */}
      <div className="sticky top-[60px] sm:top-[68px] z-20 -mx-3 px-3 sm:mx-0 sm:px-0 py-2 bg-canvas/95 backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategoryId("ALL")}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              activeCategoryId === "ALL"
                ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                : "bg-white text-ink-muted border-stone-200 hover:border-brand-400"
            }`}
          >
            <span>{locale === "bn" ? "সব ক্যাটাগরি" : "All Categories"}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                activeCategoryId === "ALL" ? "bg-white/20 text-white" : "bg-canvas text-ink"
              }`}
            >
              {filledActivities.length}/{allActivities.length}
            </span>
          </button>

          {categories.map((cat) => {
            const filledInCat = cat.activities.filter((a) => calcRowPoints(a) > 0).length;
            const selected = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  selected
                    ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                    : "bg-white text-ink-muted border-stone-200 hover:border-brand-400"
                }`}
              >
                <span className="truncate max-w-[160px]">
                  {cat.sortOrder}. {locale === "bn" && cat.nameBn ? cat.nameBn : cat.name}
                </span>
                {filledInCat > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                      selected ? "bg-gold-400 text-brand-950" : "bg-brand-50 text-brand-700"
                    }`}
                  >
                    {filledInCat}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-crimson-50 border border-crimson-200 text-crimson-700 text-sm font-medium flex items-center gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 text-brand-800 text-sm font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-brand-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Category Cards with Easy Interactive Entry Controls */}
      <div className="space-y-6">
        {visibleCategories.map((cat) => {
          const catSubtotal =
            Math.round(cat.activities.reduce((sum, a) => sum + calcRowPoints(a), 0) * 100) / 100;
          const catPct = Math.min(100, (catSubtotal / Math.max(1, cat.maxPoints)) * 100);

          return (
            <section key={cat.id} className="civic-card overflow-hidden">
              {/* Category Banner */}
              <div className="px-4 sm:px-6 py-4 bg-brand-900 text-white space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-gold-500 text-brand-950 font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      {cat.sortOrder}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-sm sm:text-base text-white truncate">
                        {locale === "bn" && cat.nameBn ? cat.nameBn : cat.name}
                      </h2>
                      <p className="text-[11px] text-brand-200/80">
                        {locale === "bn" ? `সর্বোচ্চ ${cat.maxPoints} পয়েন্ট` : `Max ${cat.maxPoints} base points`}
                      </p>
                    </div>
                  </div>

                  <div className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-bold tabular-nums">
                    <span className="text-gold-300">{catSubtotal}</span>
                    <span className="text-brand-200"> / {cat.maxPoints} pts</span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gold-400 rounded-full transition-all duration-300"
                    style={{ width: `${catPct}%` }}
                  />
                </div>
              </div>

              {/* Activity Cards Grid — Clean & Effortless on Mobile + Desktop */}
              <div className="divide-y divide-stone-100">
                {cat.activities.map((act) => {
                  const rule = act.rules[0];
                  if (!rule) return null;
                  const state = getRow(act.id);
                  const pts = calcRowPoints(act);
                  const cap = Math.min(rule.maxCap, rule.maxPoints);
                  const needsProofNow =
                    pts > 0 && rule.documentPolicy === "REQUIRED" && state.files.length === 0;
                  const maxUnits =
                    rule.scoringMethod === "PER_UNIT" && rule.pointsPerUnit
                      ? Math.ceil(cap / rule.pointsPerUnit)
                      : 10;

                  return (
                    <div
                      id={`activity-${act.id}`}
                      key={act.id}
                      className={`p-4 sm:p-5 transition-colors ${
                        needsProofNow
                          ? "bg-crimson-50/40"
                          : pts > 0
                          ? "bg-brand-50/45"
                          : "bg-white hover:bg-canvas/60"
                      }`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                        {/* Column 1: Activity Details */}
                        <div className="lg:col-span-4 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-sm sm:text-[15px] text-ink leading-snug">
                              {locale === "bn" && act.nameBn ? act.nameBn : act.name}
                            </h3>
                            <span
                              className={`lg:hidden shrink-0 px-2.5 py-0.5 rounded-full text-xs font-extrabold tabular-nums ${
                                pts > 0
                                  ? "bg-brand-600 text-white"
                                  : "bg-stone-100 text-ink-subtle"
                              }`}
                            >
                              {pts} / {cap}
                            </span>
                          </div>

                          {act.description && (
                            <p className="text-xs text-ink-muted leading-relaxed">
                              {act.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-stone-100 text-ink-muted text-[10px] font-bold">
                              {rule.measurementType}
                            </span>
                            {rule.isBonus && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-gold-100 text-gold-700 text-[10px] font-bold">
                                <Sparkles className="w-2.5 h-2.5" /> BONUS
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                rule.approvalRequired
                                  ? "bg-stone-100 text-ink-subtle"
                                  : "bg-brand-50 text-brand-700"
                              }`}
                            >
                              {rule.approvalRequired
                                ? locale === "bn"
                                  ? "অনুমোদন প্রয়োজন"
                                  : "Needs Approval"
                                : locale === "bn"
                                ? "অটো-অনুমোদিত"
                                : "Auto-Approved"}
                            </span>
                            {rule.documentPolicy === "REQUIRED" && (
                              <span className="px-2 py-0.5 rounded-md bg-crimson-50 text-crimson-700 text-[10px] font-bold">
                                {locale === "bn" ? "প্রমাণপত্র আবশ্যক *" : "Proof Required *"}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Column 2: Tactile Easy Score Input */}
                        <div className="lg:col-span-4">
                          {rule.scoringMethod === "FIXED" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateRow(act.id, { quantity: state.quantity > 0 ? 0 : 1 })
                              }
                              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 text-left transition ${
                                state.quantity > 0
                                  ? "bg-brand-600 border-brand-600 text-white shadow-sm"
                                  : "bg-white border-stone-200 hover:border-brand-400 text-ink"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 text-sm font-bold">
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                                    state.quantity > 0
                                      ? "bg-white text-brand-700 border-white"
                                      : "border-stone-300 bg-canvas"
                                  }`}
                                >
                                  {state.quantity > 0 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </span>
                                {state.quantity > 0
                                  ? locale === "bn"
                                    ? "সম্পন্ন হয়েছে"
                                    : "Completed"
                                  : locale === "bn"
                                  ? "সম্পন্ন হিসেবে চিহ্নিত করুন"
                                  : "Tap to Mark Done"}
                              </span>
                              <span
                                className={`text-xs font-extrabold tabular-nums px-2 py-0.5 rounded-lg ${
                                  state.quantity > 0
                                    ? "bg-white/20 text-white"
                                    : "bg-brand-50 text-brand-700"
                                }`}
                              >
                                +{cap} pts
                              </span>
                            </button>
                          )}

                          {rule.scoringMethod === "PER_UNIT" && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  onClick={() =>
                                    updateRow(act.id, {
                                      quantity: Math.max(0, (state.quantity || 0) - 1),
                                    })
                                  }
                                  className="w-10 h-10 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 flex items-center justify-center text-ink active:scale-95 transition shrink-0"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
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
                                  className="civic-input text-center font-extrabold text-base py-2 tabular-nums"
                                />
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  onClick={() =>
                                    updateRow(act.id, {
                                      quantity: (state.quantity || 0) + 1,
                                    })
                                  }
                                  className="w-10 h-10 rounded-xl bg-brand-600 hover:bg-brand-700 text-white flex items-center justify-center active:scale-95 transition shrink-0"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateRow(act.id, { quantity: maxUnits })}
                                  className="px-2.5 h-10 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold shrink-0 transition"
                                >
                                  Max
                                </button>
                              </div>
                              <p className="text-[11px] text-ink-muted tabular-nums">
                                {state.quantity || 0} {rule.unitLabel || "units"} ×{" "}
                                {rule.pointsPerUnit ?? 1} pts ={" "}
                                <strong className="text-brand-700">{pts}</strong> / {cap} pts
                              </p>
                            </div>
                          )}

                          {rule.scoringMethod === "SUB_ITEMS" &&
                            Array.isArray(rule.subItemsConfig) && (
                              <div className="space-y-2 bg-white/80 p-3 rounded-xl border border-stone-200/80">
                                {rule.subItemsConfig.map((si) => {
                                  const currentVal = Number(state.subItemValues[si.key] ?? 0);
                                  return (
                                    <div
                                      key={si.key}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="text-xs font-medium text-ink leading-tight flex-1">
                                        {si.label}{" "}
                                        <span className="text-ink-subtle tabular-nums">
                                          (max {si.maxPoints})
                                        </span>
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <input
                                          type="number"
                                          min={0}
                                          max={si.maxPoints}
                                          step="0.25"
                                          placeholder="0"
                                          value={state.subItemValues[si.key] ?? ""}
                                          onChange={(e) =>
                                            updateRow(act.id, {
                                              subItemValues: {
                                                ...state.subItemValues,
                                                [si.key]: Math.min(
                                                  si.maxPoints,
                                                  Math.max(0, Number(e.target.value))
                                                ),
                                              },
                                            })
                                          }
                                          className="w-16 px-2 py-1.5 border border-stone-300 rounded-lg text-xs font-bold text-center bg-white tabular-nums focus:border-brand-600 outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateRow(act.id, {
                                              subItemValues: {
                                                ...state.subItemValues,
                                                [si.key]: currentVal >= si.maxPoints ? 0 : si.maxPoints,
                                              },
                                            })
                                          }
                                          className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition ${
                                            currentVal >= si.maxPoints
                                              ? "bg-brand-600 text-white"
                                              : "bg-brand-50 text-brand-700 hover:bg-brand-100"
                                          }`}
                                        >
                                          {currentVal >= si.maxPoints ? "✓" : "Full"}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                        </div>

                        {/* Column 3: Proof Upload & Note */}
                        <div className="lg:col-span-3 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {rule.documentPolicy !== "DISABLED" && (
                              <label
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                                  needsProofNow
                                    ? "border-crimson-500 bg-crimson-50 text-crimson-700 hover:bg-crimson-100"
                                    : "border-stone-300 bg-white hover:border-brand-500 text-ink"
                                }`}
                              >
                                <Upload className="w-3.5 h-3.5 text-brand-600" />
                                <span>
                                  {uploadingId === act.id
                                    ? locale === "bn"
                                      ? "আপলোড হচ্ছে..."
                                      : "Uploading..."
                                    : rule.documentPolicy === "REQUIRED"
                                    ? locale === "bn"
                                      ? "প্রমাণপত্র দিন *"
                                      : "Attach Proof *"
                                    : locale === "bn"
                                    ? "ফাইল যুক্ত করুন"
                                    : "Attach File"}
                                </span>
                                <input
                                  type="file"
                                  multiple
                                  accept="image/*,.pdf"
                                  onChange={(e) => handleFileUpload(act.id, e)}
                                  className="hidden"
                                />
                              </label>
                            )}

                            <input
                              type="text"
                              placeholder={
                                locale === "bn" ? "সংক্ষিপ্ত নোট (ঐচ্ছিক)..." : "Short note (optional)..."
                              }
                              value={state.notes}
                              onChange={(e) => updateRow(act.id, { notes: e.target.value })}
                              className="flex-1 min-w-[140px] px-3 py-2 border border-stone-200 rounded-xl text-xs bg-white focus:border-brand-500 outline-none"
                            />
                          </div>

                          {state.files.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {state.files.map((f, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-brand-800"
                                >
                                  <Paperclip className="w-3 h-3 shrink-0" />
                                  <span className="truncate max-w-[130px]">{f.originalName}</span>
                                  <button
                                    type="button"
                                    aria-label="Remove file"
                                    onClick={() =>
                                      updateRow(act.id, {
                                        files: state.files.filter((_, i) => i !== idx),
                                      })
                                    }
                                    className="text-crimson-600 hover:text-crimson-700 ml-0.5"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Column 4: Desktop Score Badge */}
                        <div className="hidden lg:flex lg:col-span-1 flex-col items-end justify-center pt-1">
                          <span
                            className={`text-lg font-extrabold tabular-nums ${
                              pts > 0 ? "text-brand-700" : "text-stone-300"
                            }`}
                          >
                            {pts}
                          </span>
                          <span className="text-[11px] text-ink-subtle tabular-nums">/ {cap}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Floating Bottom Submit Dock — Always Easy to Tap on Mobile & Desktop */}
      <div className="fixed bottom-[64px] lg:bottom-4 inset-x-0 z-30 px-3 sm:px-6 lg:pl-72 pointer-events-none">
        <div className="max-w-5xl mx-auto pointer-events-auto bg-brand-950/95 backdrop-blur-md text-white rounded-2xl border border-brand-700/60 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-brand-200 font-bold">
                {locale === "bn" ? "আনুমানিক স্কোর" : "Estimated Score"}
              </p>
              <p className="text-lg font-extrabold tabular-nums leading-tight">
                {totalBaseEst}
                <span className="text-xs font-medium text-brand-200"> pts</span>
                {totalBonusEst > 0 && (
                  <span className="ml-1.5 text-xs font-bold text-gold-300">
                    +{totalBonusEst} {t.bonus}
                  </span>
                )}
              </p>
            </div>

            {missingProofActivities.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-crimson-600/25 border border-crimson-400/40 text-crimson-100 text-xs font-semibold">
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {missingProofActivities.length}{" "}
                  {locale === "bn" ? "টি প্রমাণপত্র বাকি" : "proof missing"}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleBulkSubmit}
            disabled={submitting || !!uploadingId || filledActivities.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 disabled:opacity-45 text-brand-950 text-sm font-extrabold shadow-md transition"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? locale === "bn"
                  ? "জমা হচ্ছে..."
                  : "Submitting..."
                : locale === "bn"
                ? `রিপোর্ট জমা দিন (${filledActivities.length})`
                : `Submit Report (${filledActivities.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
