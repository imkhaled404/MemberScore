"use client";

import React, { useEffect, useState } from "react";
import { Save, Plus, Lock, Unlock, CheckCircle2 } from "lucide-react";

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
    setMessage("Scoring period created.");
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
    <div className="space-y-6">
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40">
        <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
          System Governance
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
          Settings, Periods &amp; Rating Bands
        </h1>
        <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
          Configure bonus mode, manage open/closed scoring periods, adjust rating bands, and review audit logs.
        </p>
      </section>

      {message && (
        <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-brand-600" />
          {message}
        </div>
      )}

      {/* System Settings */}
      <form onSubmit={saveSettings} className="civic-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-ink">General &amp; Bonus Configuration</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="civic-label">Organization Name</label>
            <input
              value={settings.organizationName}
              onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
              className="civic-input"
            />
          </div>
          <div>
            <label className="civic-label">Base Max Score</label>
            <input
              type="number"
              value={settings.baseMaxScore}
              onChange={(e) => setSettings({ ...settings, baseMaxScore: Number(e.target.value) })}
              className="civic-input tabular-nums"
            />
          </div>
          <div>
            <label className="civic-label">Bonus Calculation Mode</label>
            <select
              value={settings.bonusMode}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  bonusMode: e.target.value as "OUTSIDE_BASE" | "INSIDE_BASE",
                })
              }
              className="civic-input"
            >
              <option value="OUTSIDE_BASE">Outside 100 (Base + Bonus)</option>
              <option value="INSIDE_BASE">Inside 100 (Capped at Base Max)</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>

      {/* Rating Bands */}
      <section className="civic-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Performance Rating Bands</h2>
          <button type="button" onClick={saveBands} className="btn-primary px-3.5 py-2 text-xs">
            <Save className="w-3.5 h-3.5" /> Save Bands
          </button>
        </div>

        <div className="space-y-2.5">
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
                className="civic-input py-2"
              />
              <input
                value={b.labelBn || ""}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].labelBn = e.target.value;
                  setBands(copy);
                }}
                placeholder="Label (বাংলা)"
                className="civic-input py-2"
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
                className="civic-input py-2 tabular-nums"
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
                className="civic-input py-2 tabular-nums"
              />
              <input
                type="color"
                value={b.color}
                onChange={(e) => {
                  const copy = [...bands];
                  copy[idx].color = e.target.value;
                  setBands(copy);
                }}
                className="h-10 w-full rounded-xl border border-stone-300 cursor-pointer p-1 bg-white"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Scoring Periods */}
      <section className="civic-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-ink">Scoring Periods</h2>
        <form onSubmit={createPeriod} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            required
            placeholder="Code (2027-01)"
            value={newPeriod.code}
            onChange={(e) => setNewPeriod({ ...newPeriod, code: e.target.value })}
            className="civic-input py-2 text-xs"
          />
          <input
            required
            placeholder="Name (January 2027)"
            value={newPeriod.name}
            onChange={(e) => setNewPeriod({ ...newPeriod, name: e.target.value })}
            className="civic-input py-2 text-xs"
          />
          <select
            value={newPeriod.type}
            onChange={(e) =>
              setNewPeriod({
                ...newPeriod,
                type: e.target.value as "DAILY" | "WEEKLY" | "MONTHLY",
              })
            }
            className="civic-input py-2 text-xs"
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
            className="civic-input py-2 text-xs"
          />
          <input
            required
            type="date"
            value={newPeriod.endDate}
            onChange={(e) => setNewPeriod({ ...newPeriod, endDate: e.target.value })}
            className="civic-input py-2 text-xs"
          />
          <button type="submit" className="btn-primary py-2 text-xs">
            <Plus className="w-3.5 h-3.5" /> Add Period
          </button>
        </form>

        <div className="divide-y divide-stone-100">
          {periods.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between gap-2 text-sm">
              <div>
                <span className="font-bold text-ink">{p.name}</span>{" "}
                <span className="text-xs text-ink-subtle">
                  ({p.code} • {p.type})
                </span>
              </div>
              <button
                type="button"
                onClick={() => togglePeriodStatus(p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  p.status === "OPEN"
                    ? "bg-brand-50 text-brand-700 hover:bg-brand-100"
                    : "bg-stone-200/80 text-ink-muted hover:bg-stone-300/80"
                }`}
              >
                {p.status === "OPEN" ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {p.status}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Logs */}
      <section className="civic-card p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-bold text-ink">Recent Audit Logs</h2>
        <div className="max-h-64 overflow-y-auto divide-y divide-stone-100 text-xs">
          {logs.length === 0 ? (
            <p className="py-4 text-center text-ink-subtle">No audit logs recorded yet.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-brand-800">{log.action}</span>{" "}
                  <span className="text-ink-muted">
                    ({log.entityType}:{log.entityId}) by {log.actor?.name || "System"}
                  </span>
                </div>
                <span className="text-ink-subtle tabular-nums">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
