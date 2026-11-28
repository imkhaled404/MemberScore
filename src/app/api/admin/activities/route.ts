import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRoles, writeAuditLog } from "@/lib/authz";
import { RoleCode } from "@prisma/client";

const subItemSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  maxPoints: z.number().min(0),
});

const createActivitySchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(160),
  nameBn: z.string().max(160).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  measurementType: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).default("MONTHLY"),
  scoringMethod: z.enum(["FIXED", "PER_UNIT", "SUB_ITEMS"]).default("FIXED"),
  maxPoints: z.number().min(0).max(500),
  pointsPerUnit: z.number().min(0).optional().nullable(),
  unitLabel: z.string().max(60).optional().nullable(),
  maxCap: z.number().min(0).max(500),
  isBonus: z.boolean().default(false),
  documentPolicy: z.enum(["REQUIRED", "OPTIONAL", "DISABLED"]).default("OPTIONAL"),
  allowedFileTypes: z.string().default("image/jpeg,image/png,image/webp,application/pdf"),
  maxFileSizeMb: z.number().int().min(1).max(50).default(5),
  approvalRequired: z.boolean().default(true),
  approverRoleCodes: z.array(z.nativeEnum(RoleCode)).default([]),
  subItemsConfig: z.array(subItemSchema).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const includeInactive = req.nextUrl.searchParams.get("all") === "true";

  const activities = await prisma.activity.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    include: {
      category: true,
      rules: {
        where: { isCurrent: true },
        take: 1,
      },
      approverRoles: {
        include: { role: true },
      },
    },
  });

  return NextResponse.json({ activities });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = createActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const roles = d.approverRoleCodes.length
      ? await prisma.role.findMany({ where: { code: { in: d.approverRoleCodes } } })
      : [];

    const activity = await prisma.$transaction(async (tx) => {
      const act = await tx.activity.create({
        data: {
          categoryId: d.categoryId,
          name: d.name,
          nameBn: d.nameBn,
          description: d.description,
          sortOrder: d.sortOrder,
          isActive: d.isActive,
        },
      });

      await tx.activityRule.create({
        data: {
          activityId: act.id,
          version: 1,
          isCurrent: true,
          measurementType: d.measurementType,
          scoringMethod: d.scoringMethod,
          maxPoints: d.maxPoints,
          pointsPerUnit: d.pointsPerUnit ?? null,
          unitLabel: d.unitLabel ?? null,
          maxCap: d.maxCap,
          isBonus: d.isBonus,
          documentPolicy: d.documentPolicy,
          allowedFileTypes: d.allowedFileTypes,
          maxFileSizeMb: d.maxFileSizeMb,
          approvalRequired: d.approvalRequired,
          subItemsConfig: d.subItemsConfig ?? undefined,
        },
      });

      for (const r of roles) {
        await tx.activityApproverRole.create({
          data: { activityId: act.id, roleId: r.id },
        });
      }

      return act;
    });

    await writeAuditLog({
      actorId: user.id,
      action: "CREATE_ACTIVITY",
      entityType: "Activity",
      entityId: activity.id,
      details: { name: d.name, maxPoints: d.maxPoints, isBonus: d.isBonus },
    });

    const full = await prisma.activity.findUnique({
      where: { id: activity.id },
      include: {
        category: true,
        rules: { where: { isCurrent: true } },
        approverRoles: { include: { role: true } },
      },
    });

    return NextResponse.json({ activity: full }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/activities error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
