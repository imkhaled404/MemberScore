"use client";

import React, { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  Sparkles,
  FileText,
  Edit3,
  Save,
  X,
  CheckCircle,
} from "lucide-react";
import { useLocale } from "@/components/Providers";

interface ProfileData {
  profile: {
    id: string;
    memberCode: string | null;
    name: string;
    email: string;
    phone: string | null;
    area: string | null;
    createdAt: string;
    roles: { code: string; name: string; nameBn: string | null }[];
  };
  activePeriod: { id: string; name: string; code: string } | null;
  currentKpi: {
    baseScore: number;
    bonusScore: number;
    effectiveScore: number;
    baseMaxScore: number;
    ratingBand: { label: string; labelBn: string | null; color: string } | null;
    categories: {
      categoryId: string;
      categoryName: string;
      categoryNameBn: string | null;
      maxPoints: number;
      earnedPoints: number;
      bonusPoints: number;
    }[];
  } | null;
  lifetime: {
    totalPoints: number;
    totalApprovedRecords: number;
    totalSubmissions: number;
  };
  submissions: {
    id: string;
    claimedPoints: number;
    approvedPoints: number | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
    submittedAt: string;
    period: { code: string; name: string };
    activity: { name: string; nameBn: string | null; category: { name: string } };
    rule: { isBonus: boolean };
    files: { id: string; originalName: string }[];
    approvals: { comment: string | null; approver: { name: string } }[];
  }[];
}

export default function ProfilePage() {
  const { locale, t } = useLocale();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    area: "",
    currentPassword: "",
    newPassword: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function loadProfile() {
    setLoading(true);
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d: ProfileData) => {
        setData(d);
        if (d.profile) {
          setForm({
            name: d.profile.name,
            phone: d.profile.phone || "",
            area: d.profile.area || "",
            currentPassword: "",
            newPassword: "",
          });
        }
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        phone: form.phone || null,
        area: form.area || null,
        ...(form.newPassword
          ? { currentPassword: form.currentPassword, newPassword: form.newPassword }
          : {}),
      }),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error || "Update failed");
      return;
    }

    setSuccess("Profile updated successfully!");
    setEditing(false);
    loadProfile();
  }

  if (loading || !data) {
    return <div className="p-8 text-center text-slate-500">{t.loading}</div>;
  }

  const { profile, currentKpi, lifetime, submissions, activePeriod } = data;
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Profile Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-emerald-500/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-2xl font-extrabold shadow-lg shadow-emerald-950/50 shrink-0">
              {initials}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold">{profile.name}</h1>
                {profile.memberCode && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-semibold">
                    {profile.memberCode}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" /> {profile.email}
                </span>
                {profile.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" /> {profile.phone}
                  </span>
                )}
                {profile.area && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {profile.area}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Joined{" "}
                  {new Date(profile.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {profile.roles.map((r) => (
                  <span
                    key={r.code}
                    className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wide"
                  >
                    {locale === "bn" && r.nameBn ? r.nameBn : r.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => setEditing(!editing)}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold transition"
          >
            {editing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            {editing ? "Cancel" : "Edit Profile"}
          </button>
        </div>
      </div>

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4" /> {success}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Edit Profile Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Update Personal Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Area / Zone</label>
              <input
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Current Password (only if changing password)
              </label>
              <input
                type="password"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {/* Personal KPI & Lifetime Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Current Period Score</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {currentKpi?.baseScore ?? 0}
            <span className="text-sm font-normal text-slate-400">
              {" "}
              / {currentKpi?.baseMaxScore ?? 100}
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1">{activePeriod?.name || "No active period"}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Current Rating</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <span
              className="inline-flex px-3 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: currentKpi?.ratingBand?.color || "#64748b" }}
            >
              {locale === "bn" && currentKpi?.ratingBand?.labelBn
                ? currentKpi.ratingBand.labelBn
                : currentKpi?.ratingBand?.label || "N/A"}
            </span>
          </div>
          {currentKpi && currentKpi.bonusScore > 0 && (
            <p className="text-xs font-semibold text-emerald-600 mt-2">
              +{currentKpi.bonusScore} Bonus Points
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Lifetime Points</span>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">{lifetime.totalPoints}</p>
          <p className="text-xs text-slate-500 mt-1">
            Across {lifetime.totalApprovedRecords} approved records
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Submissions</span>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{lifetime.totalSubmissions}</p>
          <p className="text-xs text-slate-500 mt-1">All periods combined</p>
        </div>
      </div>

      {/* Category-wise KPI Breakdown */}
      {currentKpi && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Personal Category KPI ({activePeriod?.name})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentKpi.categories.map((cat) => {
              const pct =
                cat.maxPoints > 0 ? Math.min(100, (cat.earnedPoints / cat.maxPoints) * 100) : 0;
              return (
                <div key={cat.categoryId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">
                      {locale === "bn" && cat.categoryNameBn ? cat.categoryNameBn : cat.categoryName}
                    </span>
                    <span className="font-bold text-slate-900">
                      {cat.earnedPoints} / {cat.maxPoints}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Personal Activity & Document History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Personal Activity History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Activity</th>
                <th className="px-5 py-3">Points</th>
                <th className="px-5 py-3">Proof</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    No activity history yet.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-xs font-medium text-slate-500">
                      {sub.period.code}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">
                        {locale === "bn" && sub.activity.nameBn
                          ? sub.activity.nameBn
                          : sub.activity.name}
                      </p>
                      <p className="text-xs text-slate-500">{sub.activity.category.name}</p>
                    </td>
                    <td className="px-5 py-3 font-bold text-slate-900">
                      {sub.approvedPoints ?? sub.claimedPoints}
                      {sub.rule.isBonus && (
                        <span className="ml-1.5 text-[10px] text-emerald-600 font-bold">
                          BONUS
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {sub.files.map((f) => (
                          <a
                            key={f.id}
                            href={`/api/files/${f.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-xs text-emerald-700"
                          >
                            <FileText className="w-3 h-3" />
                            {f.originalName}
                          </a>
                        ))}
                        {sub.files.length === 0 && <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3">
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
