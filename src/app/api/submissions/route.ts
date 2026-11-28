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

const createSubmissionSchema = z.object({
  activityId: z.string().min(1),
  periodId: z.string().min(1),
  quantity: z.number().min(0).default(1),
  subItemValues: z.record(z.string(), z.number().min(0)).optional(),
  notes: z.string().max(1000).optional().nullable(),
  files: z.array(fileMetaSchema).default([]),
});

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  const periodId = req.nextUrl.searchParams.get("periodId");
  const allUsers = req.nextUrl.searchParams.get("all") === "true" && user.roles.includes("ADMIN");

  const submissions = await prisma.submission.findMany({
    where: {
      userId: allUsers ? undefined : user.id,
      periodId: periodId || undefined,
    },
    orderBy: { submittedAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, memberCode: true, area: true } },
      activity: { include: { category: true } },
      rule: true,
      period: true,
      files: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } },
      approvals: {
        orderBy: { decidedAt: "desc" },
        take: 1,
        include: { approver: { select: { name: true } } },
      },
    },
  });

  return NextResponse.json({ submissions });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = createSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;

    const [period, activity] = await Promise.all([
      prisma.scoringPeriod.findUnique({ where: { id: d.periodId } }),
      prisma.activity.findUnique({
        where: { id: d.activityId },
        include: {
          category: true,
          rules: { where: { isCurrent: true }, take: 1 },
        },
      }),
    ]);

    if (!period || period.status !== "OPEN") {
      return NextResponse.json({ error: "Selected scoring period is closed or invalid" }, { status: 400 });
    }

    if (!activity || !activity.isActive || activity.rules.length === 0) {
      return NextResponse.json({ error: "Activity is inactive or has no active rule" }, { status: 400 });
    }

    const rule = activity.rules[0];

    if (rule.documentPolicy === "REQUIRED" && d.files.length === 0) {
      return NextResponse.json({ error: "Proof document is required for this activity" }, { status: 400 });
    }

    // Server-side point calculation
    const claimedPoints = calculateClaimedPoints(rule, {
      quantity: d.quantity,
      subItemValues: d.subItemValues,
    });

    const autoApprove = !rule.approvalRequired;

    const submission = await prisma.$transaction(async (tx) => {
      const sub = await tx.submission.create({
        data: {
          userId: user.id,
          activityId: activity.id,
          ruleId: rule.id,
          periodId: period.id,
          quantity: d.quantity,
          subItemValues: d.subItemValues ?? undefined,
          notes: d.notes || null,
          claimedPoints,
          approvedPoints: autoApprove ? claimedPoints : null,
          status: autoApprove ? "APPROVED" : "PENDING",
        },
      });

      if (d.files.length > 0) {
        await tx.submissionFile.createMany({
          data: d.files.map((f) => ({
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
            categoryId: activity.categoryId,
            submissionId: sub.id,
            points: claimedPoints,
            isBonus: rule.isBonus,
          },
        });
      }

      return sub;
    });

    await writeAuditLog({
      actorId: user.id,
      action: autoApprove ? "SUBMIT_AUTO_APPROVED" : "SUBMIT_ACTIVITY",
      entityType: "Submission",
      entityId: submission.id,
      details: { activityId: activity.id, claimedPoints, ruleVersion: rule.version },
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch (err) {
    console.error("POST /api/submissions error:", err);
    return NextResponse.json({ error: "Failed to submit activity" }, { status: 500 });
  }
}
