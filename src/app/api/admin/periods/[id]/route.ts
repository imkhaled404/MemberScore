import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRoles, writeAuditLog } from "@/lib/authz";

const patchSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"]).optional(),
  name: z.string().min(2).max(100).optional(),
  nameBn: z.string().max(100).optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const period = await prisma.scoringPeriod.update({
      where: { id: params.id },
      data: parsed.data,
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_PERIOD",
      entityType: "ScoringPeriod",
      entityId: period.id,
      details: parsed.data,
    });

    return NextResponse.json({ period });
  } catch (err) {
    console.error("PATCH /api/admin/periods/[id] error:", err);
    return NextResponse.json({ error: "Failed to update period" }, { status: 500 });
  }
}
