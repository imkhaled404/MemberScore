"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  PlusCircle,
  FileText,
  Sparkles,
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
  activity: { name: string; nameBn: string | null; category: { name: string } };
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
    return <div className="p-8 text-center text-slate-500">{t.loading}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Modern Cyber-Emerald Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 p-6 sm:p-7 text-white shadow-xl border border-emerald-500/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-16 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold mb-2">
              <Sparkles className="w-3 h-3" /> Performance Overview
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.myPerformance}</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Track your dynamic KPI score, category progress, and submissions in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              className="px-3.5 py-2 bg-slate-900/90 border border-emerald-500/30 rounded-xl text-sm font-medium text-white outline-none"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </option>
              ))}
            </select>

            <Link
              href="/dashboard/submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-950/50 transition"
            >
              <PlusCircle className="w-4 h-4" />
              {t.submitActivity}
            </Link>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>{t.totalScore}</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Award className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {summary.baseScore}
              </span>
              <span className="text-sm text-slate-400">/ {summary.baseMaxScore}</span>
            </div>
            {summary.bonusScore > 0 && (
              <p className="mt-1.5 text-xs font-semibold text-emerald-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />+{summary.bonusScore} {t.bonusScore}
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>{t.performanceLevel}</span>
            </div>
            <div className="mt-3">
              <span
                className="inline-flex items-center px-3.5 py-1 rounded-full text-sm font-bold text-white shadow-sm"
                style={{ backgroundColor: summary.ratingBand?.color || "#64748b" }}
              >
                {locale === "bn" && summary.ratingBand?.labelBn
                  ? summary.ratingBand.labelBn
                  : summary.ratingBand?.label || "N/A"}
              </span>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Effective Score: <strong className="text-slate-800">{summary.effectiveScore}</strong>
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>{t.pendingApproval}</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-extrabold text-amber-600">
              {summary.pendingCount}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Awaiting reviewer action</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>{t.approvedActivities}</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-4">
              <span className="text-3xl font-extrabold text-emerald-600">
                {summary.approvedCount}
              </span>
              {summary.rejectedCount > 0 && (
                <span className="text-xs font-semibold text-rose-500 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> {summary.rejectedCount} rejected
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Category Progress + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">{t.categoryProgress}</h2>
          <div className="space-y-4">
            {summary?.categories.map((cat) => {
              const pct = cat.maxPoints > 0 ? Math.min(100, (cat.earnedPoints / cat.maxPoints) * 100) : 0;
              return (
                <div key={cat.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700">
                      {locale === "bn" && cat.categoryNameBn ? cat.categoryNameBn : cat.categoryName}
                    </span>
                    <span className="font-bold text-slate-900">
                      {cat.earnedPoints} / {cat.maxPoints}
                      {cat.bonusPoints > 0 && (
                        <span className="ml-1.5 text-xs text-emerald-600">(+{cat.bonusPoints} bonus)</span>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Performance History</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="effectiveScore"
                  name="Score"
                  stroke="#10b981"
                  fill="#a7f3d0"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Submissions */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">{t.recentSubmissions}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Activity</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Claimed</th>
                <th className="px-6 py-3">Approved</th>
                <th className="px-6 py-3">Proof</th>
                <th className="px-6 py-3">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No submissions for this period yet.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {locale === "bn" && sub.activity.nameBn ? sub.activity.nameBn : sub.activity.name}
                      {sub.rule.isBonus && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded">
                          BONUS
                        </span>
                      )}
                      {sub.approvals[0]?.comment && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          Note: {sub.approvals[0].comment}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{sub.activity.category.name}</td>
                    <td className="px-6 py-3 font-medium">{sub.claimedPoints}</td>
                    <td className="px-6 py-3 font-semibold text-slate-900">
                      {sub.approvedPoints !== null ? sub.approvedPoints : "—"}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {sub.files.map((f) => (
                          <a
                            key={f.id}
                            href={`/api/files/${f.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-emerald-50 text-xs text-emerald-700"
                          >
                            <FileText className="w-3 h-3" />
                            {f.originalName}
                          </a>
                        ))}
                        {sub.files.length === 0 && <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          sub.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-700"
                            : sub.status === "REJECTED"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
