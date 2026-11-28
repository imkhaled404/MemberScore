import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authz";
import { computeMemberPeriodSummary } from "@/lib/scoring";

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  const periods = await prisma.scoringPeriod.findMany({
    orderBy: { startDate: "desc" },
  });

  const requestedPeriodId = req.nextUrl.searchParams.get("periodId");
  const activePeriod =
    periods.find((p) => p.id === requestedPeriodId) ??
    periods.find((p) => p.status === "OPEN") ??
    periods[0] ??
    null;

  if (!activePeriod) {
    return NextResponse.json({
      periods: [],
      activePeriod: null,
      summary: null,
      recentSubmissions: [],
      history: [],
    });
  }

  const [summary, recentSubmissions] = await Promise.all([
    computeMemberPeriodSummary(user.id, activePeriod.id),
    prisma.submission.findMany({
      where: { userId: user.id, periodId: activePeriod.id },
      orderBy: { submittedAt: "desc" },
      take: 30,
      include: {
        activity: { include: { category: true } },
        rule: true,
        files: { select: { id: true, originalName: true, mimeType: true } },
        approvals: {
          orderBy: { decidedAt: "desc" },
          take: 1,
          include: { approver: { select: { name: true } } },
        },
      },
    }),
  ]);

  // Previous periods performance history (up to 6 periods)
  const history = await Promise.all(
    periods.slice(0, 6).map(async (p) => {
      const s = await computeMemberPeriodSummary(user.id, p.id);
      return {
        periodId: p.id,
        code: p.code,
        name: p.name,
        baseScore: s.baseScore,
        bonusScore: s.bonusScore,
        effectiveScore: s.effectiveScore,
        ratingLabel: s.ratingBand?.label ?? "N/A",
      };
    })
  );

  return NextResponse.json({
    periods,
    activePeriod,
    summary,
    recentSubmissions,
    history: history.reverse(),
  });
}
