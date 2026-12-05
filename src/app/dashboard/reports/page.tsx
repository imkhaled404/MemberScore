"use client";

import React, { useEffect, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Users,
  CheckCircle2,
  Clock,
  TrendingUp,
  Search,
  Trophy,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useLocale } from "@/components/Providers";

interface RankingRow {
  rank: number;
  userId: string;
  memberCode: string | null;
  name: string;
  email: string;
  area: string;
  baseScore: number;
  bonusScore: number;
  effectiveScore: number;
  ratingLabel: string;
  ratingColor: string;
}

interface ReportData {
  kpis: {
    totalMembers: number;
    activeMembers: number;
    pendingCount: number;
    approvedCount: number;
    rejectedCount: number;
    avgScore: number;
  };
  periods: { id: string; code: string; name: string }[];
  activePeriod: { id: string; code: string; name: string } | null;
  ranking: RankingRow[];
  categoryPerformance: { name: string; avgEarned: number; maxPoints: number }[];
  monthlyTrend: { code: string; name: string; avgScore: number; submissions: number }[];
  areas: string[];
}

export default function ReportsPage() {
  const { locale, t } = useLocale();
  const [data, setData] = useState<ReportData | null>(null);
  const [periodId, setPeriodId] = useState("");
  const [area, setArea] = useState("");
  const [rating, setRating] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (periodId) params.set("periodId", periodId);
    if (area) params.set("area", area);
    if (rating) params.set("rating", rating);

    fetch(`/api/reports?${params.toString()}`)
      .then((r) => r.json())
      .then((d: ReportData) => {
        setData(d);
        if (!periodId && d.activePeriod?.id) {
          setPeriodId(d.activePeriod.id);
        }
      })
      .finally(() => setLoading(false));
  }, [periodId, area, rating]);

  const filteredRows = (data?.ranking || []).filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.memberCode || "").toLowerCase().includes(search.toLowerCase()) ||
      r.email.toLowerCase().includes(search.toLowerCase())
  );

  function exportExcel() {
    if (!data) return;
    const rows = filteredRows.map((r) => ({
      Rank: r.rank,
      Code: r.memberCode || "",
      Name: r.name,
      Email: r.email,
      Area: r.area,
      "Base Score": r.baseScore,
      "Bonus Score": r.bonusScore,
      "Effective Score": r.effectiveScore,
      Rating: r.ratingLabel,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Member Ranking");
    XLSX.writeFile(wb, `mpms-report-${data.activePeriod?.code || "export"}.xlsx`);
  }

  function exportPdf() {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`NIRAT MPMS Performance Report (${data.activePeriod?.name || ""})`, 14, 16);
    autoTable(doc, {
      startY: 24,
      head: [["Rank", "Code", "Name", "Area", "Base", "Bonus", "Total", "Rating"]],
      body: filteredRows.map((r) => [
        r.rank,
        r.memberCode || "-",
        r.name,
        r.area,
        r.baseScore,
        r.bonusScore,
        r.effectiveScore,
        r.ratingLabel,
      ]),
      headStyles: { fillColor: [0, 106, 78] },
    });
    doc.save(`mpms-report-${data.activePeriod?.code || "export"}.pdf`);
  }

  if (loading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-3xl bg-brand-900/15" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
            {locale === "bn" ? "সাংগঠনিক অ্যানালিটিক্স ও র‍্যাংকিং" : "Organizational Analytics & Leaderboard"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">{t.reports}</h1>
          <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
            {locale === "bn"
              ? "এলাকা ও লেভেল অনুযায়ী ফিল্টার করুন এবং এক ক্লিকে Excel বা PDF রিপোর্ট ডাউনলোড করুন।"
              : "Filter by period, area, or performance level, and export instant Excel or PDF reports."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gold-500 hover:bg-gold-400 text-brand-950 rounded-xl text-xs font-extrabold shadow-sm transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t.exportExcel}
          </button>
          <button
            type="button"
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/20 text-white rounded-xl text-xs font-bold transition"
          >
            <Download className="w-4 h-4" />
            {t.exportPdf}
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      {data && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{locale === "bn" ? "সক্রিয় মেম্বার" : "Active Members"}</span>
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
              {data.kpis.activeMembers}
              <span className="text-xs font-semibold text-ink-subtle"> / {data.kpis.totalMembers}</span>
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{locale === "bn" ? "গড় স্কোর" : "Average Score"}</span>
              <TrendingUp className="w-4 h-4 text-brand-600" />
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-brand-700 tabular-nums">
              {data.kpis.avgScore}
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{locale === "bn" ? "অপেক্ষমান" : "Pending"}</span>
              <Clock className="w-4 h-4 text-gold-600" />
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-gold-600 tabular-nums">
              {data.kpis.pendingCount}
            </p>
          </div>

          <div className="civic-card-hover p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              <span>{locale === "bn" ? "অনুমোদিত" : "Approved"}</span>
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-brand-700 tabular-nums">
              {data.kpis.approvedCount}
            </p>
          </div>
        </section>
      )}

      {/* Charts */}
      {data && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="civic-card p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink mb-4">
              {locale === "bn" ? "ক্যাটাগরি অনুযায়ী গড় পারফরম্যান্স" : "Category-wise Average Performance"}
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#4A5E57" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#4A5E57" }} />
                  <Tooltip />
                  <Bar dataKey="avgEarned" name="Avg Earned" fill="#006A4E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="maxPoints" name="Max Points" fill="#D6DDD9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="civic-card p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink mb-4">
              {locale === "bn" ? "মাসিক পারফরম্যান্স প্রবণতা" : "Monthly Performance Trend"}
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" />
                  <XAxis dataKey="code" tick={{ fontSize: 12, fill: "#4A5E57" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#4A5E57" }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="avgScore"
                    name="Avg Score"
                    stroke="#C81E2B"
                    strokeWidth={2.5}
                    dot={{ fill: "#006A4E", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Filters + Ranking List/Table */}
      <section className="civic-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between bg-canvas/50">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="civic-input py-2 text-xs font-semibold"
            >
              {data?.periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="civic-input py-2 text-xs font-semibold"
            >
              <option value="">{locale === "bn" ? "সব এলাকা" : "All Areas"}</option>
              {data?.areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="civic-input py-2 text-xs font-semibold"
            >
              <option value="">{locale === "bn" ? "সব লেভেল" : "All Levels"}</option>
              <option value="Outstanding">Outstanding</option>
              <option value="Strong">Strong</option>
              <option value="Average">Average</option>
              <option value="Needs Improvement">Needs Improvement</option>
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={locale === "bn" ? "মেম্বার খুঁজুন..." : "Search member..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="civic-input py-2 pl-9 text-xs"
            />
          </div>
        </div>

        {/* Mobile Ranking Cards */}
        <div className="md:hidden divide-y divide-stone-100">
          {filteredRows.map((row) => (
            <div key={row.userId} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                    row.rank === 1
                      ? "bg-gold-500 text-brand-950"
                      : row.rank === 2
                      ? "bg-stone-300 text-ink"
                      : row.rank === 3
                      ? "bg-amber-700/20 text-amber-900"
                      : "bg-canvas text-ink-muted"
                  }`}
                >
                  #{row.rank}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-ink truncate">{row.name}</p>
                  <p className="text-xs text-ink-subtle truncate">
                    {row.area} • {row.memberCode || row.email}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-base font-extrabold text-brand-700 tabular-nums">
                  {row.effectiveScore}
                </p>
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: row.ratingColor }}
                >
                  {row.ratingLabel}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Ranking Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-subtle border-b border-stone-200/80">
              <tr>
                <th className="px-6 py-3 font-bold">Rank</th>
                <th className="px-6 py-3 font-bold">Member</th>
                <th className="px-6 py-3 font-bold">Area</th>
                <th className="px-6 py-3 font-bold text-right">Base</th>
                <th className="px-6 py-3 font-bold text-right">Bonus</th>
                <th className="px-6 py-3 font-bold text-right">Total</th>
                <th className="px-6 py-3 font-bold text-right">Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRows.map((row) => (
                <tr key={row.userId} className="hover:bg-canvas/70 transition-colors">
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums ${
                        row.rank === 1
                          ? "bg-gold-100 text-gold-700"
                          : row.rank <= 3
                          ? "bg-brand-50 text-brand-700"
                          : "text-ink-muted"
                      }`}
                    >
                      {row.rank === 1 && <Trophy className="w-3.5 h-3.5" />}#{row.rank}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    <p className="font-bold text-ink">{row.name}</p>
                    <p className="text-xs text-ink-subtle">{row.memberCode || row.email}</p>
                  </td>
                  <td className="px-6 py-3.5 text-ink-muted">{row.area}</td>
                  <td className="px-6 py-3.5 text-right font-medium tabular-nums">
                    {row.baseScore}
                  </td>
                  <td className="px-6 py-3.5 text-right text-gold-700 font-semibold tabular-nums">
                    +{row.bonusScore}
                  </td>
                  <td className="px-6 py-3.5 text-right font-extrabold text-brand-700 tabular-nums">
                    {row.effectiveScore}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span
                      className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: row.ratingColor }}
                    >
                      {row.ratingLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
