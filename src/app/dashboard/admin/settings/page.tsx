"use client";

import React, { useEffect, useState } from "react";
import { Save, Plus, Lock, Unlock } from "lucide-react";

interface PeriodItem {
  id: string;
  code: string;
  name: string;
  type: "DAILY" | "WEEKLY" | "MONTHLY";
  startDate: string;
  endDate: string;
  status: "OPEN" | "CLOSED";
}

interface RatingBandItem {
  label: string;
  labelBn: string;
  minScore: number;
  maxScore: number;
  color: string;
  sortOrder: number;
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor: { name: string; email: string } | null;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    organizationName: "Member Performance Management System",
    baseMaxScore: 100,
    bonusMode: "OUTSIDE_BASE" as "OUTSIDE_BASE" | "INSIDE_BASE",
  });
  const [bands, setBands] = useState<RatingBandItem[]>([]);
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [newPeriod, setNewPeriod] = useState({
    code: "",
    name: "",
    type: "MONTHLY" as "DAILY" | "WEEKLY" | "MONTHLY",
    startDate: "",
    endDate: "",
  });
  const [message, setMessage] = useState("");

  function loadAll() {
    Promise.all([
      fetch("/api/admin/settings").then((r) => r.json()),
      fetch("/api/admin/rating-bands").then((r) => r.json()),
      fetch("/api/admin/periods").then((r) => r.json()),
      fetch("/api/admin/audit-logs").then((r) => r.json()),
    ]).then(([s, b, p, l]) => {
      if (s.settings) setSettings(s.settings);
      setBands(b.bands || []);
      setPeriods(p.periods || []);
      setLogs(l.logs || []);
    });
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setMessage("System settings saved.");
  }

  async function saveBands() {
    await fetch("/api/admin/rating-bands", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bands }),
    });
    setMessage("Rating bands updated.");
  }

  async function createPeriod(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/periods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPeriod),
    });
    setNewPeriod({ code: "", name: "", type: "MONTHLY", startDate: "", endDate: "" });
    loadAll();
  }

  async function togglePeriodStatus(p: PeriodItem) {
    await fetch(`/api/admin/periods/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: p.status === "OPEN" ? "CLOSED" : "OPEN" }),
    });
    loadAll();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">System Settings, Periods &amp; Rating Bands</h1>
        <p className="text-sm text-slate-500">
          Configure bonus calculation mode, scoring periods, performance rating bands, and inspect audit logs.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {message}
        </div>
      )}

      {/* System Settings */}
      <form
        onSubmit={saveSettings}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-bold text-slate-900">General &amp; Bonus Configuration</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Organization Name
            </label>
            <input
              value={settings.organizationName}
              onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Base Max Score
            </label>
            <input
              type="number"
              value={settings.baseMaxScore}
              onChange={(e) => setSettings({ ...settings, baseMaxScore: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Bonus Calculation Mode
            </label>
            <select
              value={settings.bonusMode}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  bonusMode: e.target.value as "OUTSIDE_BASE" | "INSIDE_BASE",
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            >
              <option value="OUTSIDE_BASE">Outside 100 (Base + Bonus)</option>
              <option value="INSIDE_BASE">Inside 100 (Capped at Base Max)</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold"
        >
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>

      {/* Rating Bands */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Performance Rating Bands</h2>
          <button
            onClick={saveBands}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" /> Save Bands
          </button>
        </div>

        <div className="space-y-2">
          {bands.map((b, idx) => (
            <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
              <input
                value={b.label}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].label = e.target.value;
                  setBands(copy);
                }}
                placeholder="Label (EN)"
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
              <input
                value={b.labelBn || ""}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].labelBn = e.target.value;
                  setBands(copy);
                }}
                placeholder="Label (বাংলা)"
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={b.minScore}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].minScore = Number(e.target.value);
                  setBands(copy);
                }}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={b.maxScore}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].maxScore = Number(e.target.value);
                  setBands(copy);
                }}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="color"
                value={b.color}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].color = e.target.value;
                  setBands(copy);
                }}
                className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Scoring Periods */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Scoring Periods</h2>
        <form onSubmit={createPeriod} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
          <input
            required
            placeholder="Code (2026-12)"
            value={newPeriod.code}
            onChange={(e) => setNewPeriod({ ...newPeriod, code: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
          <input
            required
            placeholder="Name (December 2026)"
            value={newPeriod.name}
            onChange={(e) => setNewPeriod({ ...newPeriod, name: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
          <select
            value={newPeriod.type}
            onChange={(e) =>
              setNewPeriod({
                ...newPeriod,
                type: e.target.value as "DAILY" | "WEEKLY" | "MONTHLY",
              })
            }
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs"
          >
            <option value="MONTHLY">MONTHLY</option>
            <option value="WEEKLY">WEEKLY</option>
            <option value="DAILY">DAILY</option>
          </select>
          <input
            required
            type="date"
            value={newPeriod.startDate}
            onChange={(e) => setNewPeriod({ ...newPeriod, startDate: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
          <input
            required
            type="date"
            value={newPeriod.endDate}
            onChange={(e) => setNewPeriod({ ...newPeriod, endDate: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {periods.map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-slate-900">{p.name}</span>{" "}
                <span className="text-xs text-slate-500">({p.code} • {p.type})</span>
              </div>
              <button
                onClick={() => togglePeriodStatus(p)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold ${
                  p.status === "OPEN"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {p.status === "OPEN" ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {p.status}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Recent Audit Logs</h2>
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
          {logs.map((log) => (
            <div key={log.id} className="py-2 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800">{log.action}</span>{" "}
                <span className="text-slate-500">
                  ({log.entityType}:{log.entityId}) by {log.actor?.name || "System"}
                </span>
              </div>
              <span className="text-slate-400">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
