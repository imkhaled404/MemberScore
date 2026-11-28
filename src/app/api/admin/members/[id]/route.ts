import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRoles, writeAuditLog } from "@/lib/authz";
import { RoleCode } from "@prisma/client";

const updateMemberSchema = z.object({
  memberCode: z.string().max(40).optional().nullable(),
  name: z.string().min(2).max(120).optional(),
  phone: z.string().max(30).optional().nullable(),
  area: z.string().max(100).optional().nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
  roles: z.array(z.nativeEnum(RoleCode)).min(1).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const passwordHash = d.password ? await bcrypt.hash(d.password, 12) : undefined;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: params.id },
        data: {
          memberCode: d.memberCode !== undefined ? d.memberCode : undefined,
          name: d.name,
          phone: d.phone !== undefined ? d.phone : undefined,
          area: d.area !== undefined ? d.area : undefined,
          isActive: d.isActive,
          passwordHash,
        },
      });

      if (d.roles) {
        await tx.userRole.deleteMany({ where: { userId: params.id } });
        const dbRoles = await tx.role.findMany({ where: { code: { in: d.roles } } });
        for (const r of dbRoles) {
          await tx.userRole.create({ data: { userId: params.id, roleId: r.id } });
        }
      }
    });

    await writeAuditLog({
      actorId: user.id,
      action: "UPDATE_MEMBER",
      entityType: "User",
      entityId: params.id,
      details: { isActive: d.isActive, roles: d.roles },
    });

    return NextResponse.json({ updated: true });
  } catch (err) {
    console.error("PATCH /api/admin/members/[id] error:", err);
    return NextResponse.json({ error: "Failed to update member" }, { status: 500 });
  }
}
