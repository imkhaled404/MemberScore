import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/authz";

export async function GET() {
  const { errorResponse } = await requireRoles(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actor: {
        select: { name: true, email: true },
      },
    },
  });

  return NextResponse.json({ logs });
}
