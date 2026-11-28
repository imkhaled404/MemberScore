import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRoles, writeAuditLog } from "@/lib/authz";
import { RoleCode } from "@prisma/client";

const subItemSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  maxPoints: z.number().min(0),
});

const updateActivitySchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(2).max(160).optional(),
  nameBn: z.string().max(160).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  // Rule fields -> creates a new RuleVersion when provided
  measurementType: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).optional(),
  scoringMethod: z.enum(["FIXED", "PER_UNIT", "SUB_ITEMS"]).optional(),
  maxPoints: z.number().min(0).max(500).optional(),
  pointsPerUnit: z.number().min(0).optional().nullable(),
  unitLabel: z.string().max(60).optional().nullable(),
  maxCap: z.number().min(0).max(500).optional(),
  isBonus: z.boolean().optional(),
  documentPolicy: z.enum(["REQUIRED", "OPTIONAL", "DISABLED"]).optional(),
  allowedFileTypes: z.string().optional(),
  maxFileSizeMb: z.number().int().min(1).max(50).optional(),
  approvalRequired: z.boolean().optional(),
  approverRoleCodes: z.array(z.nativeEnum(RoleCode)).optional(),
  subItemsConfig: z.array(subItemSchema).optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = updateActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const existing = await prisma.activity.findUnique({
      where: { id: params.id },
      include: { rules: { where: { isCurrent: true }, take: 1 } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    const currentRule = existing.rules[0];
    const hasRuleUpdate =
      d.measurementType !== undefined ||
      d.scoringMethod !== undefined ||
      d.maxPoints !== undefined ||
      d.pointsPerUnit !== undefined ||
      d.unitLabel !== undefined ||
      d.maxCap !== undefined ||
      d.isBonus !== undefined ||
      d.documentPolicy !== undefined ||
      d.allowedFileTypes !== undefined ||
      d.maxFileSizeMb !== undefined ||
      d.approvalRequired !== undefined ||
      d.subItemsConfig !== undefined;

    await prisma.$transaction(async (tx) => {
      await tx.activity.update({
        where: { id: params.id },
        data: {
          categoryId: d.categoryId ?? existing.categoryId,
          name: d.name ?? existing.name,
          nameBn: d.nameBn !== undefined ? d.nameBn : existing.nameBn,
          description: d.description !== undefined ? d.description : existing.description,
          sortOrder: d.sortOrder ?? existing.sortOrder,
          isActive: d.isActive ?? existing.isActive,
        },
      });

      if (hasRuleUpdate && currentRule) {
        await tx.activityRule.updateMany({
          where: { activityId: params.id, isCurrent: true },
          data: { isCurrent: false },
        });

        await tx.activityRule.create({
          data: {
            activityId: params.id,
            version: currentRule.version + 1,
            isCurrent: true,
            measurementType: d.measurementType ?? currentRule.measurementType,
            scoringMethod: d.scoringMethod ?? currentRule.scoringMethod,
            maxPoints: d.maxPoints ?? currentRule.maxPoints,
            pointsPerUnit: d.pointsPerUnit !== undefined ? d.pointsPerUnit : currentRule.pointsPerUnit,
            unitLabel: d.unitLabel !== undefined ? d.unitLabel : currentRule.unitLabel,
            maxCap: d.maxCap ?? currentRule.maxCap,
            isBonus: d.isBonus ?? currentRule.isBonus,
            documentPolicy: d.documentPolicy ?? currentRule.documentPolicy,
            allowedFileTypes: d.allowedFileTypes ?? currentRule.allowedFileTypes,
            maxFileSizeMb: d.maxFileSizeMb ?? currentRule.maxFileSizeMb,
            approvalRequired: d.approvalRequired ?? currentRule.approvalRequired,
            subItemsConfig:
              d.subItemsConfig !== undefined
                ? d.subItemsConfig ?? undefined
                : currentRule.subItemsConfig ?? undefined,
          },
        });
      }

      if (d.approverRoleCodes !== undefined) {
        await tx.activityApproverRole.deleteMany({ where: { activityId: params.id } });
        if (d.approverRoleCodes.length > 0) {
          const roles = await tx.role.findMany({ where: { code: { in: d.approverRoleCodes } } });
          for (const r of roles) {
            await tx.activityApproverRole.create({
              data: { activityId: params.id, roleId: r.id },
            });
          }
        }
      }
    });

    await writeAuditLog({
      actorId: user.id,
      action: hasRuleUpdate ? "UPDATE_ACTIVITY_NEW_RULE_VERSION" : "UPDATE_ACTIVITY",
      entityType: "Activity",
      entityId: params.id,
      details: { newVersion: hasRuleUpdate && currentRule ? currentRule.version + 1 : undefined },
    });

    const updated = await prisma.activity.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        rules: { where: { isCurrent: true } },
        approverRoles: { include: { role: true } },
      },
    });

    return NextResponse.json({ activity: updated });
  } catch (err) {
    console.error("PATCH /api/admin/activities/[id] error:", err);
    return NextResponse.json({ error: "Failed to update activity" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const subCount = await prisma.submission.count({ where: { activityId: params.id } });
    if (subCount > 0) {
      const activity = await prisma.activity.update({
        where: { id: params.id },
        data: { isActive: false },
      });
      return NextResponse.json({ activity, softDeleted: true });
    }

    await prisma.activity.delete({ where: { id: params.id } });
    await writeAuditLog({
      actorId: user.id,
      action: "DELETE_ACTIVITY",
      entityType: "Activity",
      entityId: params.id,
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/activities/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete activity" }, { status: 500 });
  }
}
