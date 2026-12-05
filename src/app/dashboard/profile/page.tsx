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
  CheckCircle2,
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

    setSuccess(
      locale === "bn" ? "প্রোফাইল সফলভাবে হালনাগাদ হয়েছে!" : "Profile updated successfully!"
    );
    setEditing(false);
    loadProfile();
  }

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 rounded-3xl bg-brand-900/15" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
      </div>
    );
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
      {/* Civic Heritage Profile Banner */}
      <section className="civic-hero rounded-3xl p-6 sm:p-7 text-white shadow-lg border border-brand-700/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-brand-950/60 border-2 border-gold-400/70 flex items-center justify-center text-2xl font-extrabold text-gold-300 shadow-md shrink-0">
              {initials}
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white">{profile.name}</h1>
                {profile.memberCode && (
                  <span className="px-2.5 py-0.5 rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-200 text-xs font-mono font-bold">
                    {profile.memberCode}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-100/85">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-gold-400" /> {profile.email}
                </span>
                {profile.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-gold-400" /> {profile.phone}
                  </span>
                )}
                {profile.area && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gold-400" /> {profile.area}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gold-400" />{" "}
                  {new Date(profile.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {profile.roles.map((r) => (
                  <span
                    key={r.code}
                    className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wide text-white"
                  >
                    {locale === "bn" && r.nameBn ? r.nameBn : r.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-brand-950 text-xs font-extrabold transition shrink-0"
          >
            {editing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            {editing
              ? locale === "bn"
                ? "বাতিল"
                : "Cancel"
              : locale === "bn"
              ? "প্রোফাইল এডিট"
              : "Edit Profile"}
          </button>
        </div>
      </section>

      {success && (
        <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-brand-600" /> {success}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-crimson-50 border border-crimson-200 text-crimson-700 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Edit Profile Form */}
      {editing && (
        <form onSubmit={handleSave} className="civic-card p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-ink">
            {locale === "bn" ? "ব্যক্তিগত তথ্য ও পাসওয়ার্ড হালনাগাদ" : "Update Profile & Password"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="civic-label">{locale === "bn" ? "পূর্ণ নাম" : "Full Name"}</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="civic-input"
              />
            </div>
            <div>
              <label className="civic-label">{locale === "bn" ? "মোবাইল নম্বর" : "Phone"}</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="civic-input"
              />
            </div>
            <div>
              <label className="civic-label">{locale === "bn" ? "এলাকা / জোন" : "Area / Zone"}</label>
              <input
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="civic-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-stone-100">
            <div>
              <label className="civic-label">
                {locale === "bn"
                  ? "বর্তমান পাসওয়ার্ড (পাসওয়ার্ড বদলাতে চাইলে)"
                  : "Current Password (only if changing password)"}
              </label>
              <input
                type="password"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                className="civic-input"
              />
            </div>
            <div>
              <label className="civic-label">
                {locale === "bn" ? "নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" : "New Password (min 6 chars)"}
              </label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="civic-input"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            {saving
              ? locale === "bn"
                ? "সংরক্ষণ হচ্ছে..."
                : "Saving..."
              : locale === "bn"
              ? "পরিবর্তন সংরক্ষণ করুন"
              : "Save Changes"}
          </button>
        </form>
      )}

      {/* Personal Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="civic-card-hover p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            <span>{locale === "bn" ? "চলমান স্কোর" : "Period Score"}</span>
            <Award className="w-4 h-4 text-brand-600" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
            {currentKpi?.baseScore ?? 0}
            <span className="text-xs font-semibold text-ink-subtle">
              {" "}
              / {currentKpi?.baseMaxScore ?? 100}
            </span>
          </p>
          <p className="text-xs text-ink-muted mt-1">{activePeriod?.name || "No active period"}</p>
        </div>

        <div className="civic-card-hover p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            <span>{t.performanceLevel}</span>
            <Sparkles className="w-4 h-4 text-gold-600" />
          </div>
          <div className="mt-3">
            <span
              className="inline-flex px-3 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: currentKpi?.ratingBand?.color || "#6B7E77" }}
            >
              {locale === "bn" && currentKpi?.ratingBand?.labelBn
                ? currentKpi.ratingBand.labelBn
                : currentKpi?.ratingBand?.label || "N/A"}
            </span>
          </div>
          {currentKpi && currentKpi.bonusScore > 0 && (
            <p className="text-xs font-bold text-gold-700 mt-2 tabular-nums">
              +{currentKpi.bonusScore} {t.bonus}
            </p>
          )}
        </div>

        <div className="civic-card-hover p-4 sm:p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            {locale === "bn" ? "মোট অর্জিত পয়েন্ট" : "Lifetime Points"}
          </span>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-brand-700 tabular-nums">
            {lifetime.totalPoints}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {lifetime.totalApprovedRecords} {locale === "bn" ? "টি অনুমোদিত রেকর্ড" : "approved records"}
          </p>
        </div>

        <div className="civic-card-hover p-4 sm:p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            {locale === "bn" ? "সর্বমোট এন্ট্রি" : "Total Submissions"}
          </span>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
            {lifetime.totalSubmissions}
          </p>
          <p className="text-xs text-ink-muted mt-1">
            {locale === "bn" ? "সকল সময়কাল মিলে" : "All periods combined"}
          </p>
        </div>
      </section>

      {/* Personal Category KPI */}
      {currentKpi && (
        <section className="civic-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-ink">
            {t.categoryProgress} ({activePeriod?.name})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {currentKpi.categories.map((cat) => {
              const pct =
                cat.maxPoints > 0 ? Math.min(100, (cat.earnedPoints / cat.maxPoints) * 100) : 0;
              return (
                <div
                  key={cat.categoryId}
                  className="p-3.5 rounded-xl bg-canvas border border-stone-200/70 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm gap-2">
                    <span className="font-semibold text-ink truncate">
                      {locale === "bn" && cat.categoryNameBn
                        ? cat.categoryNameBn
                        : cat.categoryName}
                    </span>
                    <span className="font-bold text-ink tabular-nums shrink-0">
                      {cat.earnedPoints} / {cat.maxPoints}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-stone-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Activity History */}
      <section className="civic-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-stone-100">
          <h2 className="text-base font-bold text-ink">
            {locale === "bn" ? "ব্যক্তিগত কার্যক্রমের ইতিহাস" : "Personal Activity History"}
          </h2>
        </div>

        {submissions.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-subtle">
            {locale === "bn" ? "এখনো কোনো কার্যক্রম জমা নেই।" : "No activity history yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-subtle border-b border-stone-200/80">
                <tr>
                  <th className="px-5 py-3 font-bold">Period</th>
                  <th className="px-5 py-3 font-bold">Activity</th>
                  <th className="px-5 py-3 font-bold text-right">Points</th>
                  <th className="px-5 py-3 font-bold">Proof</th>
                  <th className="px-5 py-3 font-bold text-right">{t.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3 text-xs font-semibold text-ink-subtle tabular-nums">
                      {sub.period.code}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">
                        {locale === "bn" && sub.activity.nameBn
                          ? sub.activity.nameBn
                          : sub.activity.name}
                      </p>
                      <p className="text-xs text-ink-subtle">{sub.activity.category.name}</p>
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-ink tabular-nums">
                      {sub.approvedPoints ?? sub.claimedPoints}
                      {sub.rule.isBonus && (
                        <span className="ml-1.5 text-[10px] text-gold-700 font-bold">BONUS</span>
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
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brand-50 text-xs font-medium text-brand-700"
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
                    <td className="px-5 py-3 text-right">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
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
        )}
      </section>
    </div>
  );
}
