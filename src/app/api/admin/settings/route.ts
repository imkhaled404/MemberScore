import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRoles, writeAuditLog } from "@/lib/authz";

const settingsSchema = z.object({
  organizationName: z.string().min(2).max(120).optional(),
  baseMaxScore: z.number().min(10).max(1000).optional(),
  bonusMode: z.enum(["OUTSIDE_BASE", "INSIDE_BASE"]).optional(),
});

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const settings = await prisma.systemSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const settings = await prisma.systemSetting.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_SYSTEM_SETTINGS",
      entityType: "SystemSetting",
      entityId: "default",
      details: parsed.data,
    });

    return NextResponse.json({ settings });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
