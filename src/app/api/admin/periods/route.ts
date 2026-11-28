import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRoles, writeAuditLog } from "@/lib/authz";

const createPeriodSchema = z.object({
  code: z.string().min(3).max(30),
  name: z.string().min(2).max(100),
  nameBn: z.string().max(100).optional().nullable(),
  type: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).default("MONTHLY"),
  startDate: z.string(),
  endDate: z.string(),
});

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const periods = await prisma.scoringPeriod.findMany({
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json({ periods });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = createPeriodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const period = await prisma.scoringPeriod.create({
      data: {
        code: d.code.trim(),
        name: d.name.trim(),
        nameBn: d.nameBn || null,
        type: d.type,
        startDate: new Date(d.startDate),
        endDate: new Date(d.endDate),
        status: "OPEN",
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "CREATE_PERIOD",
      entityType: "ScoringPeriod",
      entityId: period.id,
      details: { code: period.code },
    });

    return NextResponse.json({ period }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/periods error:", err);
    return NextResponse.json({ error: "Failed to create period" }, { status: 500 });
  }
}
