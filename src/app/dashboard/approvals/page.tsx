"use client";

import React, { useEffect, useState } from "react";
import { Check, X, FileText, CheckCircle2, Search, MapPin, User } from "lucide-react";
import { useLocale } from "@/components/Providers";

interface PendingSubmission {
  id: string;
  quantity: number;
  claimedPoints: number;
  notes: string | null;
  submittedAt: string;
  user: { name: string; email: string; memberCode: string | null; area: string | null };
  activity: { name: string; nameBn?: string | null; category: { name: string; nameBn?: string | null } };
  rule: { maxPoints: number; maxCap: number; isBonus: boolean };
  period: { name: string };
  files: { id: string; originalName: string }[];
}

export default function ApprovalsPage() {
  const { locale, t } = useLocale();
  const [pending, setPending] = useState<PendingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pointsMap, setPointsMap] = useState<Record<string, number>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
    setNotice("");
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
    setNotice(
      decision === "APPROVED"
        ? locale === "bn"
          ? `অনুমোদিত হয়েছে (+${data.awardedPoints} পয়েন্ট)।`
          : `Approved (+${data.awardedPoints} pts).`
        : locale === "bn"
        ? "এন্ট্রিটি বাতিল করা হয়েছে।"
        : "Submission rejected."
    );
  }

  const filtered = pending.filter(
    (item) =>
      item.user.name.toLowerCase().includes(search.toLowerCase()) ||
      item.activity.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.user.area || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
            {locale === "bn" ? "রিভিউ ও অনুমোদন কিউ" : "Role-Scoped Review Queue"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">{t.approvals}</h1>
          <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
            {locale === "bn"
              ? "মেম্বারদের জমাকৃত কার্যক্রম ও প্রমাণপত্র যাচাই করে দ্রুত পয়েন্ট অনুমোদন করুন।"
              : "Verify member proof documents, adjust scores if needed, and approve or reject in one click."}
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center shrink-0">
          <span className="block text-2xl font-extrabold text-gold-300 tabular-nums leading-none">
            {pending.length}
          </span>
          <span className="text-[11px] text-brand-100 font-semibold">
            {locale === "bn" ? "অপেক্ষমান" : "Pending"}
          </span>
        </div>
      </section>

      {pending.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              locale === "bn" ? "মেম্বার, এলাকা বা কাজ খুঁজুন..." : "Filter by member, area, or activity..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="civic-input pl-10"
          />
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-crimson-50 border border-crimson-200 text-crimson-700 text-sm font-medium">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-sm font-semibold">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="civic-card p-12 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-ink font-bold text-base">
            {locale === "bn" ? "সব অনুমোদন সম্পন্ন হয়েছে!" : "All caught up!"}
          </p>
          <p className="text-ink-muted text-sm">
            {locale === "bn"
              ? "আপনার কিউতে কোনো অপেক্ষমান রিপোর্ট নেই।"
              : "No pending submissions waiting in your approval queue."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const maxCap = Math.min(item.rule.maxCap, item.rule.maxPoints);
            return (
              <article key={item.id} className="civic-card-hover p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-base text-ink">
                        {locale === "bn" && item.activity.nameBn
                          ? item.activity.nameBn
                          : item.activity.name}
                      </h2>
                      {item.rule.isBonus && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-gold-100 text-gold-700 rounded">
                          BONUS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-subtle">
                      {item.activity.category.name} • {item.period.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-col sm:items-end gap-x-4 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                      <User className="w-3.5 h-3.5 text-brand-600" />
                      {item.user.name}
                      {item.user.memberCode && (
                        <span className="font-mono text-[11px] text-ink-subtle">
                          ({item.user.memberCode})
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <MapPin className="w-3.5 h-3.5 text-crimson-600" />
                      {item.user.area || "Unassigned"}
                    </span>
                  </div>
                </div>

                {item.notes && (
                  <p className="text-sm text-ink-muted bg-canvas px-4 py-3 rounded-xl border border-stone-200/80">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-800 text-xs font-semibold transition"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {f.originalName}
                      </a>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-4 border-t border-stone-100 items-end">
                  <div className="md:col-span-4 space-y-1.5">
                    <label className="civic-label mb-0">
                      {locale === "bn" ? "অনুমোদিত পয়েন্ট" : "Awarded Points"}{" "}
                      <span className="text-ink-subtle font-normal tabular-nums">
                        (Claimed {item.claimedPoints} / Max {maxCap})
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={maxCap}
                        step="0.25"
                        value={pointsMap[item.id] ?? item.claimedPoints}
                        onChange={(e) =>
                          setPointsMap((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                        }
                        className="civic-input py-2 font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setPointsMap((prev) => ({ ...prev, [item.id]: maxCap }))}
                        className="px-2.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold shrink-0 transition"
                      >
                        Full
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-4">
                    <label className="civic-label">
                      {locale === "bn" ? "মন্তব্য / বাতিলের কারণ" : "Comment / Rejection Reason"}
                    </label>
                    <input
                      type="text"
                      placeholder={
                        locale === "bn"
                          ? "অনুমোদনে ঐচ্ছিক, বাতিলে আবশ্যক"
                          : "Optional for approve, required for reject"
                      }
                      value={commentsMap[item.id] || ""}
                      onChange={(e) =>
                        setCommentsMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="civic-input py-2"
                    />
                  </div>

                  <div className="md:col-span-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, "APPROVED")}
                      disabled={processingId === item.id}
                      className="btn-primary flex-1 py-2.5"
                    >
                      <Check className="w-4 h-4" />
                      {t.approve}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, "REJECTED")}
                      disabled={processingId === item.id}
                      className="btn-crimson flex-1 py-2.5"
                    >
                      <X className="w-4 h-4" />
                      {t.reject}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
