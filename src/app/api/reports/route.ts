import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/authz";
import { computeMemberPeriodSummary } from "@/lib/scoring";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRoles([
    "ADMIN",
    "DIRECTOR",
    "MODERATOR",
    "TREASURER",
    "ORGANIZER",
  ]);
  if (errorResponse) return errorResponse;

  const periods = await prisma.scoringPeriod.findMany({ orderBy: { startDate: "desc" } });
  const requestedPeriodId = req.nextUrl.searchParams.get("periodId");
  const areaFilter = req.nextUrl.searchParams.get("area") || "";
  const ratingFilter = req.nextUrl.searchParams.get("rating") || "";

  const activePeriod =
    periods.find((p) => p.id === requestedPeriodId) ??
    periods.find((p) => p.status === "OPEN") ??
    periods[0] ??
    null;

  const [totalMembers, activeMembers, pendingCount, approvedCount, rejectedCount, members] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.submission.count({
        where: { status: "PENDING", periodId: activePeriod?.id },
      }),
      prisma.submission.count({
        where: { status: "APPROVED", periodId: activePeriod?.id },
      }),
      prisma.submission.count({
        where: { status: "REJECTED", periodId: activePeriod?.id },
      }),
      prisma.user.findMany({
        where: {
          isActive: true,
          ...(areaFilter ? { area: areaFilter } : {}),
        },
        select: {
          id: true,
          memberCode: true,
          name: true,
          email: true,
          area: true,
          roles: { include: { role: true } },
        },
      }),
    ]);

  const areas = await prisma.user.findMany({
    where: { area: { not: null } },
    distinct: ["area"],
    select: { area: true },
  });

  if (!activePeriod) {
    return NextResponse.json({
      kpis: { totalMembers, activeMembers, pendingCount, approvedCount, rejectedCount, avgScore: 0 },
      periods: [],
      activePeriod: null,
      ranking: [],
      categoryPerformance: [],
      monthlyTrend: [],
      areas: areas.map((a) => a.area).filter(Boolean),
    });
  }

  const summaries = await Promise.all(
    members.map(async (m) => {
      const s = await computeMemberPeriodSummary(m.id, activePeriod.id);
      return {
        userId: m.id,
        memberCode: m.memberCode,
        name: m.name,
        email: m.email,
        area: m.area || "Unassigned",
        baseScore: s.baseScore,
        bonusScore: s.bonusScore,
        effectiveScore: s.effectiveScore,
        ratingLabel: s.ratingBand?.label ?? "Needs Improvement",
        ratingColor: s.ratingBand?.color ?? "#ef4444",
        categories: s.categories,
      };
    })
  );

  const filteredRanking = summaries
    .filter((r) => (ratingFilter ? r.ratingLabel === ratingFilter : true))
    .sort((a, b) => b.effectiveScore - a.effectiveScore)
    .map((r, idx) => ({ rank: idx + 1, ...r }));

  const avgScore =
    summaries.length > 0
      ? Math.round((summaries.reduce((acc, s) => acc + s.effectiveScore, 0) / summaries.length) * 100) / 100
      : 0;

  // Category-wise average performance
  const categoryMap = new Map<string, { name: string; totalEarned: number; maxPoints: number; count: number }>();
  for (const s of summaries) {
    for (const c of s.categories) {
      const prev = categoryMap.get(c.categoryId) ?? {
        name: c.categoryName,
        totalEarned: 0,
        maxPoints: c.maxPoints,
        count: 0,
      };
      prev.totalEarned += c.earnedPoints;
      prev.count += 1;
      categoryMap.set(c.categoryId, prev);
    }
  }

  const categoryPerformance = Array.from(categoryMap.values()).map((c) => ({
    name: c.name,
    avgEarned: c.count > 0 ? Math.round((c.totalEarned / c.count) * 100) / 100 : 0,
    maxPoints: c.maxPoints,
  }));

  // Monthly trend across up to 6 recent periods
  const monthlyTrend = await Promise.all(
    periods.slice(0, 6).map(async (p) => {
      const recs = await prisma.scoreRecord.groupBy({
        by: ["userId"],
        where: { periodId: p.id },
        _sum: { points: true },
      });
      const avg =
        recs.length > 0
          ? Math.round((recs.reduce((acc, r) => acc + (r._sum.points ?? 0), 0) / recs.length) * 100) / 100
          : 0;
      return {
        code: p.code,
        name: p.name,
        avgScore: avg,
        submissions: await prisma.submission.count({ where: { periodId: p.id } }),
      };
    })
  );

  return NextResponse.json({
    kpis: {
      totalMembers,
      activeMembers,
      pendingCount,
      approvedCount,
      rejectedCount,
      avgScore,
    },
    periods,
    activePeriod,
    ranking: filteredRanking,
    categoryPerformance,
    monthlyTrend: monthlyTrend.reverse(),
    areas: areas.map((a) => a.area).filter(Boolean),
  });
}
