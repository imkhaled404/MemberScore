import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRoles, canUserApproveActivity, writeAuditLog } from "@/lib/authz";

const decisionSchema = z.object({
  submissionId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  awardedPoints: z.number().min(0).optional(),
  comment: z.string().max(500).optional().nullable(),
});

export async function GET() {
  const { user, errorResponse } = await requireRoles([
    "ADMIN",
    "DIRECTOR",
    "MODERATOR",
    "TREASURER",
    "ORGANIZER",
  ]);
  if (errorResponse || !user) return errorResponse;

  const isAdmin = user.roles.includes("ADMIN");

  const pending = await prisma.submission.findMany({
    where: {
      status: "PENDING",
      ...(isAdmin
        ? {}
        : {
            activity: {
              approverRoles: {
                some: {
                  role: { code: { in: user.roles } },
                },
              },
            },
          }),
    },
    orderBy: { submittedAt: "asc" },
    include: {
      user: { select: { id: true, name: true, email: true, memberCode: true, area: true } },
      activity: {
        include: {
          category: true,
          approverRoles: { include: { role: true } },
        },
      },
      rule: true,
      period: true,
      files: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } },
    },
  });

  return NextResponse.json({ pending });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRoles([
    "ADMIN",
    "DIRECTOR",
    "MODERATOR",
    "TREASURER",
    "ORGANIZER",
  ]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;

    const submission = await prisma.submission.findUnique({
      where: { id: d.submissionId },
      include: {
        activity: true,
        rule: true,
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    if (submission.status !== "PENDING") {
      return NextResponse.json({ error: "Submission has already been processed" }, { status: 400 });
    }

    const allowed = await canUserApproveActivity(user.roles, submission.activityId);
    if (!allowed) {
      return NextResponse.json({ error: "You are not authorized to approve this activity" }, { status: 403 });
    }

    if (d.decision === "REJECTED" && (!d.comment || d.comment.trim().length < 2)) {
      return NextResponse.json({ error: "A rejection reason is required" }, { status: 400 });
    }

    const maxAllowed = Math.min(submission.rule.maxCap, submission.rule.maxPoints);
    const awardedPoints =
      d.decision === "APPROVED"
        ? Math.min(Math.max(0, d.awardedPoints ?? submission.claimedPoints), maxAllowed)
        : 0;

    await prisma.$transaction(async (tx) => {
      await tx.submission.update({
        where: { id: submission.id },
        data: {
          status: d.decision,
          approvedPoints: awardedPoints,
        },
      });

      await tx.approval.create({
        data: {
          submissionId: submission.id,
          approverId: user.id,
          decision: d.decision,
          awardedPoints,
          comment: d.comment || null,
        },
      });

      if (d.decision === "APPROVED") {
        await tx.scoreRecord.upsert({
          where: { submissionId: submission.id },
          update: { points: awardedPoints, isBonus: submission.rule.isBonus },
          create: {
            userId: submission.userId,
            periodId: submission.periodId,
            categoryId: submission.activity.categoryId,
            submissionId: submission.id,
            points: awardedPoints,
            isBonus: submission.rule.isBonus,
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: submission.userId,
          title: d.decision === "APPROVED" ? "Activity Approved" : "Activity Rejected",
          message:
            d.decision === "APPROVED"
              ? `${submission.activity.name} approved (+${awardedPoints} pts).`
              : `${submission.activity.name} rejected: ${d.comment}`,
          link: "/dashboard",
        },
      });
    });

    await writeAuditLog({
      actorId: user.id,
      action: d.decision === "APPROVED" ? "APPROVE_SUBMISSION" : "REJECT_SUBMISSION",
      entityType: "Submission",
      entityId: submission.id,
      details: { awardedPoints, comment: d.comment },
    });

    return NextResponse.json({ processed: true, decision: d.decision, awardedPoints });
  } catch (err) {
    console.error("POST /api/approvals error:", err);
    return NextResponse.json({ error: "Failed to process approval" }, { status: 500 });
  }
}
