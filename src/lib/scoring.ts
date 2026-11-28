import { prisma } from "@/lib/prisma";
import type { ActivityRule, RatingBand } from "@prisma/client";

export interface SubItemConfig {
  key: string;
  label: string;
  maxPoints: number;
}

/**
 * Server-side score calculation based on the immutable ActivityRule snapshot.
 * Enforces maxCap and maxPoints so clients cannot tamper with scores.
 */
export function calculateClaimedPoints(
  rule: Pick<ActivityRule, "scoringMethod" | "maxPoints" | "pointsPerUnit" | "maxCap" | "subItemsConfig">,
  input: {
    quantity?: number;
    subItemValues?: Record<string, number>;
  }
): number {
  const cap = Math.min(rule.maxCap, rule.maxPoints);

  if (rule.scoringMethod === "FIXED") {
    const qty = input.quantity ?? 1;
    return qty > 0 ? round2(cap) : 0;
  }

  if (rule.scoringMethod === "PER_UNIT") {
    const qty = Math.max(0, Number(input.quantity ?? 0));
    const perUnit = rule.pointsPerUnit ?? 1;
    const raw = qty * perUnit;
    return round2(Math.min(raw, cap));
  }

  if (rule.scoringMethod === "SUB_ITEMS") {
    const configs = (Array.isArray(rule.subItemsConfig) ? rule.subItemsConfig : []) as unknown as SubItemConfig[];
    const values = input.subItemValues ?? {};
    let total = 0;
    for (const item of configs) {
      const val = Math.max(0, Number(values[item.key] ?? 0));
      total += Math.min(val, Number(item.maxPoints) || 0);
    }
    return round2(Math.min(total, cap));
  }

  return 0;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function resolveRatingBand(score: number, bands: RatingBand[]): RatingBand | null {
  const sorted = [...bands].sort((a, b) => b.minScore - a.minScore);
  for (const band of sorted) {
    if (score >= band.minScore && score <= band.maxScore) {
      return band;
    }
  }
  // Fallback if score exceeds max band (e.g., bonus included)
  if (sorted.length > 0 && score > sorted[0].maxScore) {
    return sorted[0];
  }
  return sorted[sorted.length - 1] ?? null;
}

export interface CategoryScoreSummary {
  categoryId: string;
  categoryName: string;
  categoryNameBn: string | null;
  maxPoints: number;
  earnedPoints: number;
  bonusPoints: number;
}

export interface MemberPeriodSummary {
  userId: string;
  periodId: string;
  baseScore: number;
  bonusScore: number;
  effectiveScore: number;
  baseMaxScore: number;
  bonusMode: "OUTSIDE_BASE" | "INSIDE_BASE";
  ratingBand: RatingBand | null;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  categories: CategoryScoreSummary[];
}

export async function computeMemberPeriodSummary(userId: string, periodId: string): Promise<MemberPeriodSummary> {
  const [setting, bands, categories, scoreRecords, submissions] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { id: "default" } }),
    prisma.ratingBand.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.scoringCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.scoreRecord.findMany({
      where: { userId, periodId },
    }),
    prisma.submission.groupBy({
      by: ["status"],
      where: { userId, periodId },
      _count: { _all: true },
    }),
  ]);

  const baseMaxScore = setting?.baseMaxScore ?? 100;
  const bonusMode = setting?.bonusMode ?? "OUTSIDE_BASE";

  let baseScore = 0;
  let bonusScore = 0;

  const catTotals = new Map<string, { earned: number; bonus: number }>();
  for (const rec of scoreRecords) {
    const prev = catTotals.get(rec.categoryId) ?? { earned: 0, bonus: 0 };
    if (rec.isBonus) {
      prev.bonus += rec.points;
      bonusScore += rec.points;
    } else {
      prev.earned += rec.points;
      baseScore += rec.points;
    }
    catTotals.set(rec.categoryId, prev);
  }

  baseScore = round2(Math.min(baseScore, baseMaxScore));
  bonusScore = round2(bonusScore);

  const effectiveScore =
    bonusMode === "INSIDE_BASE"
      ? round2(Math.min(baseScore + bonusScore, baseMaxScore))
      : round2(baseScore + bonusScore);

  const ratingScore = bonusMode === "INSIDE_BASE" ? effectiveScore : baseScore;
  const ratingBand = resolveRatingBand(ratingScore, bands);

  const statusCounts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  for (const s of submissions) {
    statusCounts[s.status] = s._count._all;
  }

  const categorySummaries: CategoryScoreSummary[] = categories.map((cat) => {
    const totals = catTotals.get(cat.id) ?? { earned: 0, bonus: 0 };
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      categoryNameBn: cat.nameBn,
      maxPoints: cat.maxPoints,
      earnedPoints: round2(Math.min(totals.earned, cat.maxPoints)),
      bonusPoints: round2(totals.bonus),
    };
  });

  return {
    userId,
    periodId,
    baseScore,
    bonusScore,
    effectiveScore,
    baseMaxScore,
    bonusMode,
    ratingBand,
    pendingCount: statusCounts.PENDING,
    approvedCount: statusCounts.APPROVED,
    rejectedCount: statusCounts.REJECTED,
    categories: categorySummaries,
  };
}
