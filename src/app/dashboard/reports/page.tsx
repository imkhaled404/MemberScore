"use client";

import React, { useEffect, useState } from "react";
import { Download, FileSpreadsheet, Users, CheckCircle, Clock, TrendingUp } from "lucide-react";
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
  const { t } = useLocale();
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
    doc.text(`MPMS Performance Report (${data.activePeriod?.name || ""})`, 14, 16);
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
    });
    doc.save(`mpms-report-${data.activePeriod?.code || "export"}.pdf`);
  }

  if (loading && !data) {
    return <div className="p-8 text-center text-slate-500">{t.loading}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.reports}</h1>
          <p className="text-sm text-slate-500">
            Organization-wide KPI analytics, member rankings, and Excel/PDF exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t.exportExcel}
          </button>
          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            {t.exportPdf}
          </button>
        </div>
      </div>

      {/* KPIs */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Members</span>
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data.kpis.activeMembers}{" "}
              <span className="text-xs font-normal text-slate-400">/ {data.kpis.totalMembers}</span>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Avg Score</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{data.kpis.avgScore}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Pending</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-amber-600">{data.kpis.pendingCount}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Approved</span>
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">{data.kpis.approvedCount}</p>
          </div>
        </div>
      )}

      {/* Charts */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Category-wise Average Performance</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="avgEarned" name="Avg Earned" fill="#1b68f5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="maxPoints" name="Max Points" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Monthly Performance Trend</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="avgScore" name="Avg Score" stroke="#10b981" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Filters + Ranking Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium"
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
              className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium"
            >
              <option value="">All Areas</option>
              {data?.areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium"
            >
              <option value="">All Levels</option>
              <option value="Outstanding">Outstanding</option>
              <option value="Strong">Strong</option>
              <option value="Average">Average</option>
              <option value="Needs Improvement">Needs Improvement</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Search member..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs w-full sm:w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Rank</th>
                <th className="px-6 py-3">Member</th>
                <th className="px-6 py-3">Area</th>
                <th className="px-6 py-3">Base</th>
                <th className="px-6 py-3">Bonus</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.userId} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-bold text-slate-700">#{row.rank}</td>
                  <td className="px-6 py-3">
                    <p className="font-semibold text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-400">{row.memberCode || row.email}</p>
                  </td>
                  <td className="px-6 py-3 text-slate-600">{row.area}</td>
                  <td className="px-6 py-3 font-medium">{row.baseScore}</td>
                  <td className="px-6 py-3 text-emerald-600 font-medium">+{row.bonusScore}</td>
                  <td className="px-6 py-3 font-bold text-slate-900">{row.effectiveScore}</td>
                  <td className="px-6 py-3">
                    <span
                      className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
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
      </div>
    </div>
  );
}
