import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma, RoleCode } from "@prisma/client";

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.roles.length === 0) {
    return null;
  }
  return session.user;
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { user, errorResponse: null };
}

export async function requireRoles(allowedRoles: RoleCode[]) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) {
    return { user: null, errorResponse };
  }

  const hasRole = user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Forbidden: insufficient role" }, { status: 403 }),
    };
  }

  return { user, errorResponse: null };
}

export async function canUserApproveActivity(userRoles: RoleCode[], activityId: string): Promise<boolean> {
  if (userRoles.includes("ADMIN")) {
    return true;
  }
  const approverRoles = await prisma.activityApproverRole.findMany({
    where: { activityId },
    include: { role: true },
  });
  if (approverRoles.length === 0) {
    return userRoles.includes("ADMIN");
  }
  const allowedCodes = approverRoles.map((ar) => ar.role.code);
  return userRoles.some((r) => allowedCodes.includes(r));
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
    },
  });
}
