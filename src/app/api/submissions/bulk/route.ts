import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { requireAuth, writeAuditLog } from "@/lib/authz";
import { calculateClaimedPoints } from "@/lib/scoring";

const fileMetaSchema = z.object({
  originalName: z.string().min(1),
  storedName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
});

const bulkItemSchema = z.object({
  activityId: z.string().min(1),
  quantity: z.number().min(0).default(0),
  subItemValues: z.record(z.string(), z.number().min(0)).optional(),
  notes: z.string().max(1000).optional().nullable(),
  files: z.array(fileMetaSchema).default([]),
});

const bulkSchema = z.object({
  periodId: z.string().min(1),
  items: z.array(bulkItemSchema).min(1),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid submission data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { periodId, items } = parsed.data;
    const period = await prisma.scoringPeriod.findUnique({ where: { id: periodId } });
    if (!period || period.status !== "OPEN") {
      return NextResponse.json(
        { error: "Selected scoring period is closed or invalid" },
        { status: 400 }
      );
    }

    const activityIds = items.map((i) => i.activityId);
    const activities = await prisma.activity.findMany({
      where: { id: { in: activityIds }, isActive: true },
      include: {
        rules: { where: { isCurrent: true }, take: 1 },
      },
    });
    const activityMap = new Map(activities.map((a) => [a.id, a]));

    const prepared: {
      activity: (typeof activities)[number];
      rule: (typeof activities)[number]["rules"][number];
      item: (typeof items)[number];
      claimedPoints: number;
    }[] = [];

    for (const item of items) {
      const activity = activityMap.get(item.activityId);
      if (!activity || activity.rules.length === 0) {
        return NextResponse.json(
          { error: `Activity ${item.activityId} is inactive or missing a rule` },
          { status: 400 }
        );
      }
      const rule = activity.rules[0];
      const claimedPoints = calculateClaimedPoints(rule, {
        quantity: item.quantity,
        subItemValues: item.subItemValues,
      });

      if (claimedPoints <= 0) continue;

      if (rule.documentPolicy === "REQUIRED" && item.files.length === 0) {
        return NextResponse.json(
          { error: `Proof document is required for "${activity.name}"` },
          { status: 400 }
        );
      }

      prepared.push({ activity, rule, item, claimedPoints });
    }

    if (prepared.length === 0) {
      return NextResponse.json(
        { error: "Please enter at least one activity with points > 0" },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const p of prepared) {
        const autoApprove = !p.rule.approvalRequired;
        const sub = await tx.submission.create({
          data: {
            userId: user.id,
            activityId: p.activity.id,
            ruleId: p.rule.id,
            periodId: period.id,
            quantity: p.item.quantity,
            subItemValues: p.item.subItemValues ?? undefined,
            notes: p.item.notes || null,
            claimedPoints: p.claimedPoints,
            approvedPoints: autoApprove ? p.claimedPoints : null,
            status: autoApprove ? "APPROVED" : "PENDING",
          },
        });

        if (p.item.files.length > 0) {
          await tx.submissionFile.createMany({
            data: p.item.files.map((f) => ({
              submissionId: sub.id,
              originalName: f.originalName,
              storedName: path.basename(f.storedName),
              mimeType: f.mimeType,
              sizeBytes: f.sizeBytes,
              storagePath: path.basename(f.storedName),
            })),
          });
        }

        if (autoApprove) {
          await tx.scoreRecord.create({
            data: {
              userId: user.id,
              periodId: period.id,
              categoryId: p.activity.categoryId,
              submissionId: sub.id,
              points: p.claimedPoints,
              isBonus: p.rule.isBonus,
            },
          });
        }

        results.push(sub);
      }
      return results;
    });

    await writeAuditLog({
      actorId: user.id,
      action: "BULK_SUBMIT_ACTIVITIES",
      entityType: "Submission",
      entityId: period.id,
      details: { count: created.length },
    });

    return NextResponse.json({ count: created.length, submissions: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/submissions/bulk error:", err);
    return NextResponse.json({ error: "Bulk submission failed" }, { status: 500 });
  }
}
