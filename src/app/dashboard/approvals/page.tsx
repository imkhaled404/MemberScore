"use client";

import React, { useEffect, useState } from "react";
import { Check, X, FileText, Clock } from "lucide-react";
import { useLocale } from "@/components/Providers";

interface PendingSubmission {
  id: string;
  quantity: number;
  claimedPoints: number;
  notes: string | null;
  submittedAt: string;
  user: { name: string; email: string; memberCode: string | null; area: string | null };
  activity: { name: string; category: { name: string } };
  rule: { maxPoints: number; maxCap: number; isBonus: boolean };
  period: { name: string };
  files: { id: string; originalName: string }[];
}

export default function ApprovalsPage() {
  const { t } = useLocale();
  const [pending, setPending] = useState<PendingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [pointsMap, setPointsMap] = useState<Record<string, number>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function loadPending() {
    setLoading(true);
    fetch("/api/approvals")
      .then((r) => r.json())
      .then((d) => {
        const list: PendingSubmission[] = d.pending || [];
        setPending(list);
        const initPts: Record<string, number> = {};
        for (const item of list) {
          initPts[item.id] = item.claimedPoints;
        }
        setPointsMap(initPts);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function handleDecision(submissionId: string, decision: "APPROVED" | "REJECTED") {
    setError("");
    setProcessingId(submissionId);
    const res = await fetch("/api/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId,
        decision,
        awardedPoints: pointsMap[submissionId],
        comment: commentsMap[submissionId] || "",
      }),
    });
    const data = await res.json();
    setProcessingId(null);
    if (!res.ok) {
      setError(data.error || "Action failed");
      return;
    }
    setPending((prev) => prev.filter((p) => p.id !== submissionId));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.approvals}</h1>
        <p className="text-sm text-slate-500">
          Review pending member submissions assigned to your role, verify proof documents, and award points.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-500">{t.loading}</div>
      ) : pending.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Clock className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-slate-600 font-medium">No pending submissions for your approval queue.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map((item) => {
            const maxCap = Math.min(item.rule.maxCap, item.rule.maxPoints);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900">{item.activity.name}</h3>
                      {item.rule.isBonus && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded">
                          BONUS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.activity.category.name} • {item.period.name}
                    </p>
                  </div>
                  <div className="text-xs text-right">
                    <p className="font-semibold text-slate-800">
                      {item.user.name} ({item.user.memberCode || item.user.email})
                    </p>
                    <p className="text-slate-500">Area: {item.user.area || "N/A"}</p>
                  </div>
                </div>

                {item.notes && (
                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {item.notes}
                  </p>
                )}

                {item.files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {item.files.map((f) => (
                      <a
                        key={f.id}
                        href={`/api/files/${f.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-medium"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {f.originalName}
                      </a>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Awarded Points (Claimed: {item.claimedPoints}, Max: {maxCap})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={maxCap}
                      step="0.25"
                      value={pointsMap[item.id] ?? item.claimedPoints}
                      onChange={(e) =>
                        setPointsMap((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Comment / Rejection Reason
                    </label>
                    <input
                      type="text"
                      placeholder="Optional for approve, required for reject"
                      value={commentsMap[item.id] || ""}
                      onChange={(e) =>
                        setCommentsMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDecision(item.id, "APPROVED")}
                      disabled={processingId === item.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold"
                    >
                      <Check className="w-4 h-4" />
                      {t.approve}
                    </button>
                    <button
                      onClick={() => handleDecision(item.id, "REJECTED")}
                      disabled={processingId === item.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold"
                    >
                      <X className="w-4 h-4" />
                      {t.reject}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
