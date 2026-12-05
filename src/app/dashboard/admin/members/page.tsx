"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Edit2, X, Search } from "lucide-react";
import type { RoleCode } from "@prisma/client";

interface MemberRow {
  id: string;
  memberCode: string | null;
  name: string;
  email: string;
  phone: string | null;
  area: string | null;
  isActive: boolean;
  roles: RoleCode[];
}

const ALL_ROLES: RoleCode[] = ["ADMIN", "DIRECTOR", "MODERATOR", "TREASURER", "ORGANIZER", "MEMBER"];

export default function AdminMembersPage() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MemberRow | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    memberCode: "",
    name: "",
    email: "",
    phone: "",
    area: "",
    password: "",
    isActive: true,
    roles: ["MEMBER"] as RoleCode[],
  });

  function loadMembers() {
    setLoading(true);
    fetch("/api/admin/members")
      .then((r) => r.json())
      .then((d) => setMembers(d.members || []))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function openNew() {
    setEditing(null);
    setError("");
    setForm({
      memberCode: "",
      name: "",
      email: "",
      phone: "",
      area: "",
      password: "",
      isActive: true,
      roles: ["MEMBER"],
    });
    setModalOpen(true);
  }

  function openEdit(m: MemberRow) {
    setEditing(m);
    setError("");
    setForm({
      memberCode: m.memberCode || "",
      name: m.name,
      email: m.email,
      phone: m.phone || "",
      area: m.area || "",
      password: "",
      isActive: m.isActive,
      roles: m.roles,
    });
    setModalOpen(true);
  }

  function toggleRole(r: RoleCode) {
    setForm((prev) => ({
      ...prev,
      roles: prev.roles.includes(r) ? prev.roles.filter((x) => x !== r) : [...prev.roles, r],
    }));
  }

  async function saveMember(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const url = editing ? `/api/admin/members/${editing.id}` : "/api/admin/members";
    const method = editing ? "PATCH" : "POST";

    const payload = editing
      ? {
          memberCode: form.memberCode || null,
          name: form.name,
          phone: form.phone || null,
          area: form.area || null,
          isActive: form.isActive,
          roles: form.roles,
          ...(form.password ? { password: form.password } : {}),
        }
      : form;

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to save member");
      return;
    }

    setModalOpen(false);
    loadMembers();
  }

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      (m.memberCode || "").toLowerCase().includes(search.toLowerCase()) ||
      (m.area || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
            Directory &amp; RBAC
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
            Member &amp; Role Management
          </h1>
          <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
            Add members, assign approver or admin roles, and manage account access.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 bg-gold-500 hover:bg-gold-400 text-brand-950 rounded-xl text-sm font-extrabold shadow-sm transition shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Add Member
        </button>
      </section>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by name, code, email, or area..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="civic-input pl-10"
        />
      </div>

      <section className="civic-card overflow-hidden">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-stone-100">
          {loading ? (
            <div className="p-8 text-center text-ink-subtle text-sm">Loading members...</div>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-ink">{m.name}</p>
                    <p className="text-xs text-ink-subtle">{m.email}</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {m.memberCode || "—"} • {m.area || "Unassigned"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(m)}
                    className="btn-secondary px-2.5 py-1.5 text-xs shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-brand-600" /> Edit
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      m.isActive ? "bg-brand-50 text-brand-700" : "bg-crimson-50 text-crimson-700"
                    }`}
                  >
                    {m.isActive ? "Active" : "Disabled"}
                  </span>
                  {m.roles.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded-md bg-canvas border border-stone-200 text-ink-muted text-[10px] font-bold"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-subtle border-b border-stone-200/80">
              <tr>
                <th className="px-6 py-3 font-bold">Code</th>
                <th className="px-6 py-3 font-bold">Name &amp; Email</th>
                <th className="px-6 py-3 font-bold">Area</th>
                <th className="px-6 py-3 font-bold">Roles</th>
                <th className="px-6 py-3 font-bold">Status</th>
                <th className="px-6 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-ink-subtle">
                    Loading...
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-canvas/70 transition-colors">
                    <td className="px-6 py-3.5 font-mono text-xs text-ink-muted">
                      {m.memberCode || "—"}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-bold text-ink">{m.name}</p>
                      <p className="text-xs text-ink-subtle">{m.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-ink-muted">{m.area || "—"}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {m.roles.map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          m.isActive
                            ? "bg-brand-50 text-brand-700"
                            : "bg-crimson-50 text-crimson-700"
                        }`}
                      >
                        {m.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-brand-600" /> Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveMember}
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-stone-200 my-8"
          >
            <div className="civic-stripe h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-ink">
                  {editing ? "Edit Member" : "Add New Member"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-crimson-50 border border-crimson-200 text-crimson-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="civic-label">Member Code</label>
                  <input
                    placeholder="e.g. MPMS-105"
                    value={form.memberCode}
                    onChange={(e) => setForm({ ...form, memberCode: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">Full Name *</label>
                  <input
                    required
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">Email Address *</label>
                  <input
                    required
                    type="email"
                    disabled={!!editing}
                    placeholder="Email Address"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="civic-input disabled:bg-canvas"
                  />
                </div>
                <div>
                  <label className="civic-label">Area / Zone</label>
                  <input
                    placeholder="e.g. Dhaka North"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">Phone</label>
                  <input
                    placeholder="01XXXXXXXXX"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">
                    {editing ? "New Password (optional)" : "Password (min 6 chars) *"}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="civic-input"
                  />
                </div>
              </div>

              <div>
                <label className="civic-label">Assign Roles</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleRole(r)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        form.roles.includes(r)
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-white text-ink-muted border-stone-300 hover:border-brand-400"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                  Account Active
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Member
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
