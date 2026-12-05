"use client";

import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Sparkles, Shield, FileCheck, X } from "lucide-react";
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
      <section className="civic-hero rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-brand-700/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gold-200">
            Admin Scoring Engine
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
            Dynamic Scoring Configuration
          </h1>
          <p className="text-xs sm:text-sm text-brand-100/85 mt-1">
            Configure Categories, Activities, Points, Bonus rules, Proof policies, and Approver roles with automatic rule versioning.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewCategory}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 bg-gold-500 hover:bg-gold-400 text-brand-950 rounded-xl text-sm font-extrabold shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </section>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {categories.map((cat) => (
            <section
              key={cat.id}
              className={`civic-card overflow-hidden ${!cat.isActive ? "opacity-75 border-crimson-200" : ""}`}
            >
              <div className="px-5 py-4 bg-canvas border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-brand-600 text-white font-bold text-xs flex items-center justify-center tabular-nums">
                    {cat.sortOrder}
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-ink">{cat.name}</h2>
                  {cat.nameBn && <span className="text-sm text-ink-muted">({cat.nameBn})</span>}
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 tabular-nums">
                    {cat.maxPoints} pts
                  </span>
                  {!cat.isActive && (
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-crimson-50 text-crimson-700">
                      Disabled
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openNewActivity(cat.id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-brand-600" /> Add Activity
                  </button>
                  <button
                    type="button"
                    aria-label="Edit category"
                    onClick={() => openEditCategory(cat)}
                    className="p-2 rounded-xl hover:bg-stone-200/70 text-ink-muted transition"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete category"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-2 rounded-xl hover:bg-crimson-50 text-crimson-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-stone-100">
                {cat.activities.map((act) => {
                  const r = act.rules[0];
                  return (
                    <div
                      key={act.id}
                      className="px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-canvas/60 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-ink">{act.name}</span>
                          {act.nameBn && (
                            <span className="text-xs text-ink-muted">({act.nameBn})</span>
                          )}
                          {r?.isBonus && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gold-100 text-gold-700 text-[10px] font-bold">
                              <Sparkles className="w-3 h-3" /> BONUS
                            </span>
                          )}
                          {!act.isActive && (
                            <span className="px-2 py-0.5 rounded bg-crimson-50 text-crimson-700 text-[10px] font-bold">
                              DISABLED
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle tabular-nums">
                          <span className="font-semibold text-brand-700">v{r?.version ?? 1}</span>
                          <span>• {r?.measurementType}</span>
                          <span>• {r?.scoringMethod}</span>
                          <span>• Max: {r?.maxCap} pts</span>
                          <span className="inline-flex items-center gap-1">
                            <FileCheck className="w-3 h-3 text-brand-600" /> Doc: {r?.documentPolicy}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Shield className="w-3 h-3 text-crimson-600" />
                            {r?.approvalRequired
                              ? `Approvers: ${act.approverRoles.map((ar) => ar.role.code).join(", ") || "ADMIN"}`
                              : "Auto-Approved"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditActivity(act)}
                        className="self-start md:self-center btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-brand-600" /> Configure Rule
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveCategory}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-stone-200"
          >
            <div className="civic-stripe h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-ink">
                  {editingCat ? "Edit Category" : "New Category"}
                </h3>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="civic-label">Category Name (English)</label>
                  <input
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">Category Name (বাংলা)</label>
                  <input
                    value={catForm.nameBn}
                    onChange={(e) => setCatForm({ ...catForm, nameBn: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="civic-label">Max Points</label>
                    <input
                      type="number"
                      required
                      value={catForm.maxPoints}
                      onChange={(e) => setCatForm({ ...catForm, maxPoints: Number(e.target.value) })}
                      className="civic-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="civic-label">Sort Order</label>
                    <input
                      type="number"
                      required
                      value={catForm.sortOrder}
                      onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                      className="civic-input tabular-nums"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={catForm.isActive}
                    onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                  Active
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Category
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Activity & Rule Modal */}
      {actModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveActivity}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-200 my-8"
          >
            <div className="civic-stripe h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-ink">
                  {editingAct ? "Configure Activity & Rule (New Version)" : "New Activity"}
                </h3>
                <button
                  type="button"
                  onClick={() => setActModalOpen(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="civic-label">Activity Name (English)</label>
                  <input
                    required
                    value={actForm.name}
                    onChange={(e) => setActForm({ ...actForm, name: e.target.value })}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="civic-label">Activity Name (বাংলা)</label>
                  <input
                    value={actForm.nameBn}
                    onChange={(e) => setActForm({ ...actForm, nameBn: e.target.value })}
                    className="civic-input"
                  />
                </div>
              </div>

              <div>
                <label className="civic-label">Measurement Description</label>
                <input
                  value={actForm.description}
                  onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
                  className="civic-input"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="civic-label">Period Type</label>
                  <select
                    value={actForm.measurementType}
                    onChange={(e) =>
                      setActForm({
                        ...actForm,
                        measurementType: e.target.value as "DAILY" | "WEEKLY" | "MONTHLY",
                      })
                    }
                    className="civic-input"
                  >
                    <option value="DAILY">DAILY</option>
                    <option value="WEEKLY">WEEKLY</option>
                    <option value="MONTHLY">MONTHLY</option>
                  </select>
                </div>
                <div>
                  <label className="civic-label">Scoring Method</label>
                  <select
                    value={actForm.scoringMethod}
                    onChange={(e) =>
                      setActForm({
                        ...actForm,
                        scoringMethod: e.target.value as "FIXED" | "PER_UNIT" | "SUB_ITEMS",
                      })
                    }
                    className="civic-input"
                  >
                    <option value="FIXED">FIXED</option>
                    <option value="PER_UNIT">PER_UNIT</option>
                    <option value="SUB_ITEMS">SUB_ITEMS (e.g. 3+2)</option>
                  </select>
                </div>
                <div>
                  <label className="civic-label">Max Points</label>
                  <input
                    type="number"
                    step="0.25"
                    value={actForm.maxPoints}
                    onChange={(e) => setActForm({ ...actForm, maxPoints: Number(e.target.value) })}
                    className="civic-input tabular-nums"
                  />
                </div>
                <div>
                  <label className="civic-label">Max Cap</label>
                  <input
                    type="number"
                    step="0.25"
                    value={actForm.maxCap}
                    onChange={(e) => setActForm({ ...actForm, maxCap: Number(e.target.value) })}
                    className="civic-input tabular-nums"
                  />
                </div>
              </div>

              {actForm.scoringMethod === "PER_UNIT" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="civic-label">Points Per Unit</label>
                    <input
                      type="number"
                      step="0.25"
                      value={actForm.pointsPerUnit}
                      onChange={(e) =>
                        setActForm({ ...actForm, pointsPerUnit: Number(e.target.value) })
                      }
                      className="civic-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="civic-label">Unit Label</label>
                    <input
                      placeholder="e.g. articles, persons"
                      value={actForm.unitLabel}
                      onChange={(e) => setActForm({ ...actForm, unitLabel: e.target.value })}
                      className="civic-input"
                    />
                  </div>
                </div>
              )}

              {actForm.scoringMethod === "SUB_ITEMS" && (
                <div className="space-y-2 p-3.5 bg-canvas rounded-xl border border-stone-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">Sub-Items (Split Score)</span>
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
                      className="text-xs text-brand-600 font-bold"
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
                        className="civic-input py-1.5 text-xs"
                      />
                      <input
                        placeholder="Label"
                        value={si.label}
                        onChange={(e) => {
                          const copy = [...actForm.subItemsConfig];
                          copy[idx].label = e.target.value;
                          setActForm({ ...actForm, subItemsConfig: copy });
                        }}
                        className="civic-input py-1.5 text-xs"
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
                        className="civic-input py-1.5 text-xs tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="civic-label">Document Policy</label>
                  <select
                    value={actForm.documentPolicy}
                    onChange={(e) =>
                      setActForm({
                        ...actForm,
                        documentPolicy: e.target.value as "REQUIRED" | "OPTIONAL" | "DISABLED",
                      })
                    }
                    className="civic-input"
                  >
                    <option value="REQUIRED">REQUIRED</option>
                    <option value="OPTIONAL">OPTIONAL</option>
                    <option value="DISABLED">DISABLED</option>
                  </select>
                </div>
                <div>
                  <label className="civic-label">Max File Size (MB)</label>
                  <input
                    type="number"
                    value={actForm.maxFileSizeMb}
                    onChange={(e) => setActForm({ ...actForm, maxFileSizeMb: Number(e.target.value) })}
                    className="civic-input tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={actForm.isBonus}
                      onChange={(e) => setActForm({ ...actForm, isBonus: e.target.checked })}
                      className="w-4 h-4 accent-brand-600 rounded"
                    />
                    Bonus Activity
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={actForm.approvalRequired}
                      onChange={(e) =>
                        setActForm({ ...actForm, approvalRequired: e.target.checked })
                      }
                      className="w-4 h-4 accent-brand-600 rounded"
                    />
                    Approval Required
                  </label>
                </div>
              </div>

              {actForm.approvalRequired && (
                <div>
                  <label className="civic-label">Approver Roles</label>
                  <div className="flex flex-wrap gap-2">
                    {APPROVER_ROLES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleApproverRole(r)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                          actForm.approverRoleCodes.includes(r)
                            ? "bg-brand-600 text-white border-brand-600"
                            : "bg-white text-ink-muted border-stone-300 hover:border-brand-400"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-stone-100">
                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={actForm.isActive}
                    onChange={(e) => setActForm({ ...actForm, isActive: e.target.checked })}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                  Active
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActModalOpen(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Save Activity
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
