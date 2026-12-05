"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  ClipboardPlus,
  FileText,
  Sparkles,
  TrendingUp,
  Calendar,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useLocale } from "@/components/Providers";

interface PeriodItem {
  id: string;
  code: string;
  name: string;
  status: string;
}

interface CategorySummary {
  categoryId: string;
  categoryName: string;
  categoryNameBn: string | null;
  maxPoints: number;
  earnedPoints: number;
  bonusPoints: number;
}

interface MemberSummary {
  baseScore: number;
  bonusScore: number;
  effectiveScore: number;
  baseMaxScore: number;
  bonusMode: "OUTSIDE_BASE" | "INSIDE_BASE";
  ratingBand: { label: string; labelBn: string | null; color: string } | null;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  categories: CategorySummary[];
}

interface SubmissionItem {
  id: string;
  claimedPoints: number;
  approvedPoints: number | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submittedAt: string;
  notes: string | null;
  activity: { name: string; nameBn: string | null; category: { name: string; nameBn?: string | null } };
  rule: { isBonus: boolean };
  files: { id: string; originalName: string }[];
  approvals: { comment: string | null; approver: { name: string } }[];
}

interface HistoryPoint {
  code: string;
  name: string;
  baseScore: number;
  bonusScore: number;
  effectiveScore: number;
}

export default function MemberDashboardPage() {
  const { locale, t } = useLocale();
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [summary, setSummary] = useState<MemberSummary | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = selectedPeriodId ? `?periodId=${selectedPeriodId}` : "";
    fetch(`/api/dashboard/member${qs}`)
      .then((r) => r.json())
      .then((d) => {
        setPeriods(d.periods || []);
        if (!selectedPeriodId && d.activePeriod?.id) {
          setSelectedPeriodId(d.activePeriod.id);
        }
        setSummary(d.summary);
        setSubmissions(d.recentSubmissions || []);
        setHistory(d.history || []);
      })
      .finally(() => setLoading(false));
  }, [selectedPeriodId]);

  if (loading && !summary) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-44 rounded-3xl bg-brand-900/15" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  const scorePct = summary
    ? Math.min(100, Math.round((summary.baseScore / Math.max(1, summary.baseMaxScore)) * 100))
    : 0;
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (scorePct / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Dignified Bangladesh Green Civic Hero Banner with Score Ring */}
      <section className="civic-hero rounded-3xl p-5 sm:p-7 text-white shadow-lg border border-brand-700/40 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Radial KPI Gauge */}
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#E5B243"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">
                  {summary?.baseScore ?? 0}
                </span>
                <span className="text-[10px] text-brand-100/80 font-semibold mt-0.5 tabular-nums">
                  / {summary?.baseMaxScore ?? 100}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-200">
                {locale === "bn" ? "পারফরম্যান্স সারসংক্ষেপ" : "Performance Summary"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {t.myPerformance}
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {summary?.ratingBand && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: summary.ratingBand.color }}
                  >
                    <Award className="w-3.5 h-3.5" />
                    {locale === "bn" && summary.ratingBand.labelBn
                      ? summary.ratingBand.labelBn
                      : summary.ratingBand.label}
                  </span>
                )}
                {summary && summary.bonusScore > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-200 text-xs font-bold tabular-nums">
                    <Sparkles className="w-3 h-3" />+{summary.bonusScore} {t.bonus}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative">
              <Calendar className="w-4 h-4 text-brand-200 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Select scoring period"
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="w-full sm:w-auto pl-9 pr-8 py-2.5 bg-brand-950/60 border border-white/20 rounded-xl text-sm font-semibold text-white outline-none focus:border-gold-400"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id} className="text-ink bg-white">
                    {p.name} ({p.status})
                  </option>
                ))}
              </select>
            </div>

            <Link
              href="/dashboard/submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gold-500 hover:bg-gold-400 text-brand-950 rounded-xl text-sm font-bold shadow-md transition"
            >
              <ClipboardPlus className="w-4 h-4" />
              {t.submitActivity}
            </Link>
          </div>
        </div>
      </section>

      {/* Clean 4-Metric KPI Row */}
      {summary && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{t.totalScore}</span>
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
              {summary.effectiveScore}
            </p>
            <p className="mt-1 text-xs text-ink-muted tabular-nums">
              {locale === "bn" ? "মূল" : "Base"} {summary.baseScore}
              {summary.bonusScore > 0 ? ` + ${summary.bonusScore} ${t.bonus}` : ""}
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{t.performanceLevel}</span>
              <div className="w-8 h-8 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span
                className="inline-flex px-3 py-1 rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: summary.ratingBand?.color || "#6B7E77" }}
              >
                {locale === "bn" && summary.ratingBand?.labelBn
                  ? summary.ratingBand.labelBn
                  : summary.ratingBand?.label || "N/A"}
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-muted tabular-nums">
              {scorePct}% {locale === "bn" ? "লক্ষ্য অর্জন" : "of base target"}
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{t.pendingApproval}</span>
              <div className="w-8 h-8 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-gold-600 tabular-nums">
              {summary.pendingCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {locale === "bn" ? "রিভিউয়ের অপেক্ষায়" : "Awaiting reviewer"}
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{t.approvedActivities}</span>
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-extrabold text-brand-700 tabular-nums">
                {summary.approvedCount}
              </span>
              {summary.rejectedCount > 0 && (
                <span className="text-xs font-semibold text-crimson-600 inline-flex items-center gap-1 tabular-nums">
                  <XCircle className="w-3.5 h-3.5" /> {summary.rejectedCount}{" "}
                  {locale === "bn" ? "বাতিল" : "rejected"}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {locale === "bn" ? "চলমান সময়কালে" : "In selected period"}
            </p>
          </div>
        </section>
      )}

      {/* Category Progress + History Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="civic-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">{t.categoryProgress}</h2>
            <Link
              href="/dashboard/submit"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              + {locale === "bn" ? "নতুন এন্ট্রি" : "Add Entry"}
            </Link>
          </div>
          <div className="space-y-4">
            {summary?.categories.map((cat) => {
              const pct =
                cat.maxPoints > 0 ? Math.min(100, (cat.earnedPoints / cat.maxPoints) * 100) : 0;
              return (
                <div key={cat.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-ink truncate">
                      {locale === "bn" && cat.categoryNameBn
                        ? cat.categoryNameBn
                        : cat.categoryName}
                    </span>
                    <span className="font-bold text-ink tabular-nums shrink-0">
                      {cat.earnedPoints} / {cat.maxPoints}
                      {cat.bonusPoints > 0 && (
                        <span className="ml-1.5 text-xs font-semibold text-gold-600">
                          (+{cat.bonusPoints})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="civic-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-ink">
            {locale === "bn" ? "মাসিক পারফরম্যান্স প্রবণতা" : "Performance History"}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="brandScoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006A4E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#006A4E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: "#4A5E57" }} />
                <YAxis tick={{ fontSize: 12, fill: "#4A5E57" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8E4",
                    boxShadow: "0 8px 24px rgba(15,31,26,0.08)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="effectiveScore"
                  name={locale === "bn" ? "মোট স্কোর" : "Effective Score"}
                  stroke="#006A4E"
                  fill="url(#brandScoreFill)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Submissions — Responsive Cards on Mobile + Crisp Table on Desktop */}
      <section className="civic-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">{t.recentSubmissions}</h2>
          <span className="text-xs font-semibold text-ink-subtle tabular-nums">
            {submissions.length} {locale === "bn" ? "টি এন্ট্রি" : "entries"}
          </span>
        </div>

        {submissions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-ink-muted">
              {locale === "bn"
                ? "এই সময়কালে এখনো কোনো কার্যক্রম জমা দেওয়া হয়নি।"
                : "No activity submissions for this period yet."}
            </p>
            <Link href="/dashboard/submit" className="btn-primary text-xs">
              <ClipboardPlus className="w-4 h-4" />
              {t.submitActivity}
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-stone-100">
              {submissions.map((sub) => (
                <div key={sub.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink leading-snug">
                        {locale === "bn" && sub.activity.nameBn
                          ? sub.activity.nameBn
                          : sub.activity.name}
                        {sub.rule.isBonus && (
                          <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold bg-gold-100 text-gold-700 rounded">
                            BONUS
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-ink-subtle mt-0.5">
                        {locale === "bn" && sub.activity.category.nameBn
                          ? sub.activity.category.nameBn
                          : sub.activity.category.name}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        sub.status === "APPROVED"
                          ? "bg-brand-50 text-brand-700"
                          : sub.status === "REJECTED"
                          ? "bg-crimson-50 text-crimson-700"
                          : "bg-gold-100 text-gold-700"
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
                    <span>
                      {locale === "bn" ? "দাবিকৃত" : "Claimed"}: <strong>{sub.claimedPoints}</strong>
                    </span>
                    <span>
                      {locale === "bn" ? "অনুমোদিত" : "Approved"}:{" "}
                      <strong className="text-ink">
                        {sub.approvedPoints !== null ? sub.approvedPoints : "—"}
                      </strong>
                    </span>
                  </div>

                  {sub.approvals[0]?.comment && (
                    <p className="text-xs text-ink-muted bg-canvas px-3 py-1.5 rounded-lg border border-stone-200/70">
                      {sub.approvals[0].comment}
                    </p>
                  )}

                  {sub.files.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {sub.files.map((f) => (
                        <a
                          key={f.id}
                          href={`/api/files/${f.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-medium"
                        >
                          <FileText className="w-3 h-3" />
                          {f.originalName}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-subtle border-b border-stone-200/80">
                  <tr>
                    <th className="px-6 py-3 font-bold">
                      {locale === "bn" ? "কার্যক্রম" : "Activity"}
                    </th>
                    <th className="px-6 py-3 font-bold">
                      {locale === "bn" ? "ক্যাটাগরি" : "Category"}
                    </th>
                    <th className="px-6 py-3 font-bold text-right">
                      {locale === "bn" ? "দাবিকৃত" : "Claimed"}
                    </th>
                    <th className="px-6 py-3 font-bold text-right">
                      {locale === "bn" ? "অনুমোদিত" : "Approved"}
                    </th>
                    <th className="px-6 py-3 font-bold">
                      {locale === "bn" ? "প্রমাণপত্র" : "Proof"}
                    </th>
                    <th className="px-6 py-3 font-bold text-right">{t.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-canvas/70 transition-colors">
                      <td className="px-6 py-3.5 font-semibold text-ink">
                        <div className="flex items-center gap-2">
                          <span>
                            {locale === "bn" && sub.activity.nameBn
                              ? sub.activity.nameBn
                              : sub.activity.name}
                          </span>
                          {sub.rule.isBonus && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-gold-100 text-gold-700 rounded">
                              BONUS
                            </span>
                          )}
                        </div>
                        {sub.approvals[0]?.comment && (
                          <p className="text-xs font-normal text-ink-muted mt-0.5">
                            Note: {sub.approvals[0].comment}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-ink-muted">
                        {locale === "bn" && sub.activity.category.nameBn
                          ? sub.activity.category.nameBn
                          : sub.activity.category.name}
                      </td>
                      <td className="px-6 py-3.5 text-right font-medium tabular-nums">
                        {sub.claimedPoints}
                      </td>
                      <td className="px-6 py-3.5 text-right font-bold text-ink tabular-nums">
                        {sub.approvedPoints !== null ? sub.approvedPoints : "—"}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {sub.files.map((f) => (
                            <a
                              key={f.id}
                              href={`/api/files/${f.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-xs font-medium text-brand-700 transition"
                            >
                              <FileText className="w-3 h-3" />
                              {f.originalName}
                            </a>
                          ))}
                          {sub.files.length === 0 && (
                            <span className="text-xs text-stone-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            sub.status === "APPROVED"
                              ? "bg-brand-50 text-brand-700"
                              : sub.status === "REJECTED"
                              ? "bg-crimson-50 text-crimson-700"
                              : "bg-gold-100 text-gold-700"
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
