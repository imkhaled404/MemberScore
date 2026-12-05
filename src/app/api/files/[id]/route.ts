import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import { requireAuth, canUserApproveActivity } from "@/lib/authz";

const UPLOAD_DIR = path.resolve(
  process.env.UPLOAD_DIR || (process.env.VERCEL ? "/tmp/uploads" : "./uploads")
);

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  const fileRecord = await prisma.submissionFile.findUnique({
    where: { id: params.id },
    include: { submission: true },
  });

  if (!fileRecord) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const isOwner = fileRecord.submission.userId === user.id;
  const isApprover = await canUserApproveActivity(user.roles, fileRecord.submission.activityId);

  if (!isOwner && !isApprover) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const safeName = path.basename(fileRecord.storedName);

  const blob = await prisma.fileBlob.findUnique({
    where: { storedName: safeName },
  });

  if (blob) {
    return new NextResponse(new Uint8Array(blob.content), {
      status: 200,
      headers: {
        "Content-Type": fileRecord.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(fileRecord.originalName)}"`,
      },
    });
  }

  const fullPath = path.join(UPLOAD_DIR, safeName);

  try {
    const data = await fs.readFile(fullPath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": fileRecord.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(fileRecord.originalName)}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "File missing on disk" }, { status: 404 });
  }
}
