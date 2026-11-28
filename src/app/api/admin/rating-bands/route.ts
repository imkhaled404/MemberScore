import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRoles, writeAuditLog } from "@/lib/authz";

const bandSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1).max(60),
  labelBn: z.string().max(60).optional().nullable(),
  minScore: z.number(),
  maxScore: z.number(),
  color: z.string().default("#1b68f5"),
  sortOrder: z.number().int().default(0),
});

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const bands = await prisma.ratingBand.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ bands });
}

export async function PUT(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = z.object({ bands: z.array(bandSchema).min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.ratingBand.deleteMany({});
      await tx.ratingBand.createMany({
        data: parsed.data.bands.map((b, idx) => ({
          label: b.label,
          labelBn: b.labelBn ?? null,
          minScore: b.minScore,
          maxScore: b.maxScore,
          color: b.color,
          sortOrder: b.sortOrder ?? idx + 1,
        })),
      });
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_RATING_BANDS",
      entityType: "RatingBand",
      entityId: "all",
      details: { count: parsed.data.bands.length },
    });

    const bands = await prisma.ratingBand.findMany({ orderBy: { sortOrder: "asc" } });
    return NextResponse.json({ bands });
  } catch (err) {
    console.error("PUT /api/admin/rating-bands error:", err);
    return NextResponse.json({ error: "Failed to update rating bands" }, { status: 500 });
  }
}
