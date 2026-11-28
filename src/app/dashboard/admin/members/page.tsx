"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Edit2 } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Member &amp; Role Management</h1>
          <p className="text-sm text-slate-500">
            Create members, assign organizational roles, and manage account status.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Name &amp; Email</th>
                <th className="px-6 py-3">Area</th>
                <th className="px-6 py-3">Roles</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-mono text-xs text-slate-600">
                      {m.memberCode || "—"}
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                    </td>
                    <td className="px-6 py-3 text-slate-600">{m.area || "—"}</td>
                    <td className="px-6 py-3">
                      <div className="flex flex-wrap gap-1">
                        {m.roles.map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[10px] font-bold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          m.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {m.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={() => openEdit(m)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveMember}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {editing ? "Edit Member" : "Add New Member"}
            </h3>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Member Code (e.g. MPMS-105)"
                value={form.memberCode}
                onChange={(e) => setForm({ ...form, memberCode: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                required
                type="email"
                disabled={!!editing}
                placeholder="Email Address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm disabled:bg-slate-100"
              />
              <input
                placeholder="Area / Zone"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                type="password"
                required={!editing}
                placeholder={editing ? "New Password (optional)" : "Password (min 6 chars)"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Assign Roles
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRole(r)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                      form.roles.includes(r)
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-white text-slate-600 border-slate-300"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {editing && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Account Active
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                Save Member
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
