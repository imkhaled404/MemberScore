import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRoles, writeAuditLog } from "@/lib/authz";

const categorySchema = z.object({
  name: z.string().min(2).max(120),
  nameBn: z.string().max(120).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  maxPoints: z.number().min(0).max(1000),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const includeInactive = req.nextUrl.searchParams.get("all") === "true";

  const categories = await prisma.scoringCategory.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      activities: {
        where: includeInactive ? undefined : { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          rules: {
            where: { isCurrent: true },
            take: 1,
          },
          approverRoles: {
            include: { role: true },
          },
        },
      },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const category = await prisma.scoringCategory.create({
      data: parsed.data,
    });

    await writeAuditLog({
      actorId: user.id,
      action: "CREATE_CATEGORY",
      entityType: "ScoringCategory",
      entityId: category.id,
      details: parsed.data,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/categories error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
