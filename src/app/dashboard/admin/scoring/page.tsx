"use client";

import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Sparkles, Shield, FileCheck } from "lucide-react";
import type { RoleCode } from "@prisma/client";

interface SubItemConfig {
  key: string;
  label: string;
  maxPoints: number;
}

interface RuleData {
  id: string;
  version: number;
  measurementType: "DAILY" | "WEEKLY" | "MONTHLY";
  scoringMethod: "FIXED" | "PER_UNIT" | "SUB_ITEMS";
  maxPoints: number;
  pointsPerUnit: number | null;
  unitLabel: string | null;
  maxCap: number;
  isBonus: boolean;
  documentPolicy: "REQUIRED" | "OPTIONAL" | "DISABLED";
  allowedFileTypes: string;
  maxFileSizeMb: number;
  approvalRequired: boolean;
  subItemsConfig: SubItemConfig[] | null;
}

interface ActivityData {
  id: string;
  categoryId: string;
  name: string;
  nameBn: string | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  rules: RuleData[];
  approverRoles: { role: { code: RoleCode } }[];
}

interface CategoryData {
  id: string;
  name: string;
  nameBn: string | null;
  description: string | null;
  maxPoints: number;
  sortOrder: number;
  isActive: boolean;
  activities: ActivityData[];
}

const APPROVER_ROLES: RoleCode[] = ["ADMIN", "DIRECTOR", "MODERATOR", "TREASURER", "ORGANIZER"];

export default function AdminScoringConfigPage() {
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryData | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    nameBn: "",
    description: "",
    maxPoints: 20,
    sortOrder: 1,
    isActive: true,
  });

  // Activity Modal
  const [actModalOpen, setActModalOpen] = useState(false);
  const [editingAct, setEditingAct] = useState<ActivityData | null>(null);
  const [actForm, setActForm] = useState({
    categoryId: "",
    name: "",
    nameBn: "",
    description: "",
    sortOrder: 1,
    isActive: true,
    measurementType: "MONTHLY" as "DAILY" | "WEEKLY" | "MONTHLY",
    scoringMethod: "FIXED" as "FIXED" | "PER_UNIT" | "SUB_ITEMS",
    maxPoints: 5,
    pointsPerUnit: 1,
    unitLabel: "",
    maxCap: 5,
    isBonus: false,
    documentPolicy: "OPTIONAL" as "REQUIRED" | "OPTIONAL" | "DISABLED",
    allowedFileTypes: "image/jpeg,image/png,image/webp,application/pdf",
    maxFileSizeMb: 5,
    approvalRequired: true,
    approverRoleCodes: [] as RoleCode[],
    subItemsConfig: [] as SubItemConfig[],
  });

  function loadData() {
    setLoading(true);
    fetch("/api/admin/categories?all=true")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  function openNewCategory() {
    setEditingCat(null);
    setCatForm({
      name: "",
      nameBn: "",
      description: "",
      maxPoints: 20,
      sortOrder: categories.length + 1,
      isActive: true,
    });
    setCatModalOpen(true);
  }

  function openEditCategory(cat: CategoryData) {
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      nameBn: cat.nameBn || "",
      description: cat.description || "",
      maxPoints: cat.maxPoints,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    });
    setCatModalOpen(true);
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    const url = editingCat
      ? `/api/admin/categories/${editingCat.id}`
      : "/api/admin/categories";
    const method = editingCat ? "PATCH" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    setCatModalOpen(false);
    loadData();
  }

  async function deleteCategory(id: string) {
    if (!confirm("Delete or disable this category?")) return;
    await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    loadData();
  }

  function openNewActivity(categoryId: string) {
    setEditingAct(null);
    setActForm({
      categoryId,
      name: "",
      nameBn: "",
      description: "",
      sortOrder: 1,
      isActive: true,
      measurementType: "MONTHLY",
      scoringMethod: "FIXED",
      maxPoints: 5,
      pointsPerUnit: 1,
      unitLabel: "",
      maxCap: 5,
      isBonus: false,
      documentPolicy: "OPTIONAL",
      allowedFileTypes: "image/jpeg,image/png,image/webp,application/pdf",
      maxFileSizeMb: 5,
      approvalRequired: true,
      approverRoleCodes: ["ADMIN"],
      subItemsConfig: [],
    });
    setActModalOpen(true);
  }

  function openEditActivity(act: ActivityData) {
    const r = act.rules[0];
    setEditingAct(act);
    setActForm({
      categoryId: act.categoryId,
      name: act.name,
      nameBn: act.nameBn || "",
      description: act.description || "",
      sortOrder: act.sortOrder,
      isActive: act.isActive,
      measurementType: r?.measurementType || "MONTHLY",
      scoringMethod: r?.scoringMethod || "FIXED",
      maxPoints: r?.maxPoints ?? 5,
      pointsPerUnit: r?.pointsPerUnit ?? 1,
      unitLabel: r?.unitLabel || "",
      maxCap: r?.maxCap ?? 5,
      isBonus: r?.isBonus ?? false,
      documentPolicy: r?.documentPolicy || "OPTIONAL",
      allowedFileTypes: r?.allowedFileTypes || "image/jpeg,image/png,image/webp,application/pdf",
      maxFileSizeMb: r?.maxFileSizeMb ?? 5,
      approvalRequired: r?.approvalRequired ?? true,
      approverRoleCodes: act.approverRoles.map((ar) => ar.role.code),
      subItemsConfig: Array.isArray(r?.subItemsConfig) ? r.subItemsConfig : [],
    });
    setActModalOpen(true);
  }

  async function saveActivity(e: React.FormEvent) {
    e.preventDefault();
    const url = editingAct
      ? `/api/admin/activities/${editingAct.id}`
      : "/api/admin/activities";
    const method = editingAct ? "PATCH" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...actForm,
        subItemsConfig: actForm.scoringMethod === "SUB_ITEMS" ? actForm.subItemsConfig : null,
      }),
    });
    setActModalOpen(false);
    loadData();
  }

  function toggleApproverRole(role: RoleCode) {
    setActForm((prev) => ({
      ...prev,
      approverRoleCodes: prev.approverRoleCodes.includes(role)
        ? prev.approverRoleCodes.filter((r) => r !== role)
        : [...prev.approverRoleCodes, role],
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dynamic Scoring Configuration</h1>
          <p className="text-sm text-slate-500">
            Manage Categories (Heads), Activities (Sub-heads), Points, Bonus rules, Document policies, and Approver roles. Editing rules creates a new Rule Version so past months remain intact.
          </p>
        </div>
        <button
          onClick={openNewCategory}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-500">Loading configuration...</div>
      ) : (
        <div className="space-y-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`bg-white rounded-2xl border ${
                cat.isActive ? "border-slate-200" : "border-red-200 opacity-75"
              } shadow-sm overflow-hidden`}
            >
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      {cat.sortOrder}. {cat.name}
                    </h2>
                    {cat.nameBn && <span className="text-sm text-slate-500">({cat.nameBn})</span>}
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-100 text-brand-800">
                      {cat.maxPoints} pts
                    </span>
                    {!cat.isActive && (
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-700">
                        Disabled
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openNewActivity(cat.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Activity
                  </button>
                  <button
                    onClick={() => openEditCategory(cat)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteCategory(cat.id)}
                    className="p-1.5 rounded-lg hover:bg-red-100 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {cat.activities.map((act) => {
                  const r = act.rules[0];
                  return (
                    <div
                      key={act.id}
                      className="px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-slate-50/50"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{act.name}</span>
                          {act.nameBn && (
                            <span className="text-xs text-slate-500">({act.nameBn})</span>
                          )}
                          {r?.isBonus && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <Sparkles className="w-3 h-3" /> BONUS
                            </span>
                          )}
                          {!act.isActive && (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                              DISABLED
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>v{r?.version ?? 1}</span>
                          <span>• {r?.measurementType}</span>
                          <span>• {r?.scoringMethod}</span>
                          <span>• Max: {r?.maxCap} pts</span>
                          <span className="inline-flex items-center gap-1">
                            <FileCheck className="w-3 h-3" /> Doc: {r?.documentPolicy}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Shield className="w-3 h-3" />
                            {r?.approvalRequired
                              ? `Approvers: ${act.approverRoles.map((ar) => ar.role.code).join(", ") || "ADMIN"}`
                              : "Auto-Approved"}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => openEditActivity(act)}
                        className="self-start md:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Configure Rule
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveCategory}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {editingCat ? "Edit Category" : "New Category"}
            </h3>
            <div className="space-y-3">
              <input
                required
                placeholder="Category Name (English)"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                placeholder="Category Name (বাংলা)"
                value={catForm.nameBn}
                onChange={(e) => setCatForm({ ...catForm, nameBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Max Points</label>
                  <input
                    type="number"
                    required
                    value={catForm.maxPoints}
                    onChange={(e) => setCatForm({ ...catForm, maxPoints: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Sort Order</label>
                  <input
                    type="number"
                    required
                    value={catForm.sortOrder}
                    onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                />
                Active
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Activity & Rule Modal */}
      {actModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveActivity}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {editingAct ? "Configure Activity & Rule (Creates New Version)" : "New Activity"}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Activity Name (English)"
                value={actForm.name}
                onChange={(e) => setActForm({ ...actForm, name: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                placeholder="Activity Name (বাংলা)"
                value={actForm.nameBn}
                onChange={(e) => setActForm({ ...actForm, nameBn: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>

            <input
              placeholder="Measurement Description"
              value={actForm.description}
              onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Period Type</label>
                <select
                  value={actForm.measurementType}
                  onChange={(e) =>
                    setActForm({
                      ...actForm,
                      measurementType: e.target.value as "DAILY" | "WEEKLY" | "MONTHLY",
                    })
                  }
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="DAILY">DAILY</option>
                  <option value="WEEKLY">WEEKLY</option>
                  <option value="MONTHLY">MONTHLY</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Scoring Method</label>
                <select
                  value={actForm.scoringMethod}
                  onChange={(e) =>
                    setActForm({
                      ...actForm,
                      scoringMethod: e.target.value as "FIXED" | "PER_UNIT" | "SUB_ITEMS",
                    })
                  }
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="FIXED">FIXED</option>
                  <option value="PER_UNIT">PER_UNIT</option>
                  <option value="SUB_ITEMS">SUB_ITEMS (e.g. 3+2)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Max Points</label>
                <input
                  type="number"
                  step="0.25"
                  value={actForm.maxPoints}
                  onChange={(e) => setActForm({ ...actForm, maxPoints: Number(e.target.value) })}
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Max Cap</label>
                <input
                  type="number"
                  step="0.25"
                  value={actForm.maxCap}
                  onChange={(e) => setActForm({ ...actForm, maxCap: Number(e.target.value) })}
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>

            {actForm.scoringMethod === "PER_UNIT" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Points Per Unit</label>
                  <input
                    type="number"
                    step="0.25"
                    value={actForm.pointsPerUnit}
                    onChange={(e) =>
                      setActForm({ ...actForm, pointsPerUnit: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Unit Label</label>
                  <input
                    placeholder="e.g. articles, persons"
                    value={actForm.unitLabel}
                    onChange={(e) => setActForm({ ...actForm, unitLabel: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>
            )}

            {actForm.scoringMethod === "SUB_ITEMS" && (
              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Sub-Items (Split Score)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setActForm({
                        ...actForm,
                        subItemsConfig: [
                          ...actForm.subItemsConfig,
                          { key: `item_${actForm.subItemsConfig.length + 1}`, label: "", maxPoints: 2 },
                        ],
                      })
                    }
                    className="text-xs text-brand-600 font-semibold"
                  >
                    + Add Sub-Item
                  </button>
                </div>
                {actForm.subItemsConfig.map((si, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2">
                    <input
                      placeholder="key"
                      value={si.key}
                      onChange={(e) => {
                        const copy = [...actForm.subItemsConfig];
                        copy[idx].key = e.target.value;
                        setActForm({ ...actForm, subItemsConfig: copy });
                      }}
                      className="px-2 py-1 border rounded text-xs"
                    />
                    <input
                      placeholder="Label"
                      value={si.label}
                      onChange={(e) => {
                        const copy = [...actForm.subItemsConfig];
                        copy[idx].label = e.target.value;
                        setActForm({ ...actForm, subItemsConfig: copy });
                      }}
                      className="px-2 py-1 border rounded text-xs"
                    />
                    <input
                      type="number"
                      step="0.25"
                      value={si.maxPoints}
                      onChange={(e) => {
                        const copy = [...actForm.subItemsConfig];
                        copy[idx].maxPoints = Number(e.target.value);
                        setActForm({ ...actForm, subItemsConfig: copy });
                      }}
                      className="px-2 py-1 border rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Document Policy</label>
                <select
                  value={actForm.documentPolicy}
                  onChange={(e) =>
                    setActForm({
                      ...actForm,
                      documentPolicy: e.target.value as "REQUIRED" | "OPTIONAL" | "DISABLED",
                    })
                  }
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="REQUIRED">REQUIRED</option>
                  <option value="OPTIONAL">OPTIONAL</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Max File Size (MB)</label>
                <input
                  type="number"
                  value={actForm.maxFileSizeMb}
                  onChange={(e) => setActForm({ ...actForm, maxFileSizeMb: Number(e.target.value) })}
                  className="w-full px-2 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={actForm.isBonus}
                    onChange={(e) => setActForm({ ...actForm, isBonus: e.target.checked })}
                  />
                  Bonus Activity
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={actForm.approvalRequired}
                    onChange={(e) => setActForm({ ...actForm, approvalRequired: e.target.checked })}
                  />
                  Approval Required
                </label>
              </div>
            </div>

            {actForm.approvalRequired && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Approver Roles
                </label>
                <div className="flex flex-wrap gap-2">
                  {APPROVER_ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleApproverRole(r)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                        actForm.approverRoleCodes.includes(r)
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-white text-slate-600 border-slate-300"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={actForm.isActive}
                  onChange={(e) => setActForm({ ...actForm, isActive: e.target.checked })}
                />
                Active
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                >
                  Save Activity
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
