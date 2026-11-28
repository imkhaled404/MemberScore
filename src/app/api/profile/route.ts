import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth, writeAuditLog } from "@/lib/authz";
import { computeMemberPeriodSummary } from "@/lib/scoring";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().max(30).optional().nullable(),
  area: z.string().max(100).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(100).optional(),
});

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  const [profile, periods, allSubmissions, lifetimeScore] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        memberCode: true,
        name: true,
        email: true,
        phone: true,
        area: true,
        isActive: true,
        createdAt: true,
        roles: { include: { role: true } },
      },
    }),
    prisma.scoringPeriod.findMany({ orderBy: { startDate: "desc" } }),
    prisma.submission.findMany({
      where: { userId: user.id },
      orderBy: { submittedAt: "desc" },
      take: 50,
      include: {
        period: { select: { code: true, name: true } },
        activity: { include: { category: { select: { name: true, nameBn: true } } } },
        rule: { select: { isBonus: true } },
        files: { select: { id: true, originalName: true } },
        approvals: {
          orderBy: { decidedAt: "desc" },
          take: 1,
          include: { approver: { select: { name: true } } },
        },
      },
    }),
    prisma.scoreRecord.aggregate({
      where: { userId: user.id },
      _sum: { points: true },
      _count: { _all: true },
    }),
  ]);

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const activePeriod = periods.find((p) => p.status === "OPEN") ?? periods[0] ?? null;
  const currentKpi = activePeriod
    ? await computeMemberPeriodSummary(user.id, activePeriod.id)
    : null;

  return NextResponse.json({
    profile: {
      ...profile,
      roles: profile.roles.map((r) => ({
        code: r.role.code,
        name: r.role.name,
        nameBn: r.role.nameBn,
      })),
    },
    activePeriod,
    currentKpi,
    lifetime: {
      totalPoints: Math.round((lifetimeScore._sum.points ?? 0) * 100) / 100,
      totalApprovedRecords: lifetimeScore._count._all,
      totalSubmissions: allSubmissions.length,
    },
    submissions: allSubmissions,
  });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let passwordHash: string | undefined;

    if (d.newPassword) {
      if (!d.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to set a new password" },
          { status: 400 }
        );
      }
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (!dbUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      const valid = await bcrypt.compare(d.currentPassword, dbUser.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
      }
      passwordHash = await bcrypt.hash(d.newPassword, 12);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: d.name,
        phone: d.phone !== undefined ? d.phone : undefined,
        area: d.area !== undefined ? d.area : undefined,
        passwordHash,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_OWN_PROFILE",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ updated: true });
  } catch (err) {
    console.error("PATCH /api/profile error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
