import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRoles, writeAuditLog } from "@/lib/authz";

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  nameBn: z.string().max(120).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  maxPoints: z.number().min(0).max(1000).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const category = await prisma.scoringCategory.update({
      where: { id: params.id },
      data: parsed.data,
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_CATEGORY",
      entityType: "ScoringCategory",
      entityId: category.id,
      details: parsed.data,
    });

    return NextResponse.json({ category });
  } catch (err) {
    console.error("PATCH /api/admin/categories/[id] error:", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const submissionCount = await prisma.submission.count({
      where: { activity: { categoryId: params.id } },
    });

    if (submissionCount > 0) {
      // Soft-disable instead of deleting if submissions exist
      const category = await prisma.scoringCategory.update({
        where: { id: params.id },
        data: { isActive: false },
      });
      await writeAuditLog({
        actorId: user.id,
        action: "DISABLE_CATEGORY",
        entityType: "ScoringCategory",
        entityId: category.id,
      });
      return NextResponse.json({ category, softDeleted: true });
    }

    await prisma.scoringCategory.delete({ where: { id: params.id } });
    await writeAuditLog({
      actorId: user.id,
      action: "DELETE_CATEGORY",
      entityType: "ScoringCategory",
      entityId: params.id,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/categories/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
