import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRoles, writeAuditLog } from "@/lib/authz";
import { RoleCode } from "@prisma/client";

const createMemberSchema = z.object({
  memberCode: z.string().max(40).optional().nullable(),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  area: z.string().max(100).optional().nullable(),
  password: z.string().min(6).max(100),
  roles: z.array(z.nativeEnum(RoleCode)).min(1),
});

export async function GET() {
  const { errorResponse } = await requireRoles(["ADMIN", "DIRECTOR", "MODERATOR", "TREASURER", "ORGANIZER"]);
  if (errorResponse) return errorResponse;

  const members = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      area: true,
      isActive: true,
      createdAt: true,
      roles: {
        include: { role: true },
      },
    },
  });

  return NextResponse.json({
    members: members.map((m) => ({
      ...m,
      roles: m.roles.map((r) => r.role.code),
    })),
  });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse || !user) return errorResponse;

  try {
    const body = await req.json();
    const parsed = createMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const email = d.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(d.password, 12);
    const dbRoles = await prisma.role.findMany({ where: { code: { in: d.roles } } });

    const created = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          memberCode: d.memberCode || null,
          name: d.name,
          email,
          phone: d.phone || null,
          area: d.area || null,
          passwordHash,
          isActive: true,
        },
      });
      for (const r of dbRoles) {
        await tx.userRole.create({ data: { userId: u.id, roleId: r.id } });
      }
      return u;
    });

    await writeAuditLog({
      actorId: user.id,
      action: "CREATE_MEMBER",
      entityType: "User",
      entityId: created.id,
      details: { email, roles: d.roles },
    });

    return NextResponse.json({ member: { id: created.id, email: created.email, name: created.name } }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/members error:", err);
    return NextResponse.json({ error: "Failed to create member" }, { status: 500 });
  }
}
