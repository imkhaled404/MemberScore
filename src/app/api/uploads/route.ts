import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authz";

const DEFAULT_MAX_MB = Number(process.env.MAX_UPLOAD_MB || "10") || 10;
const DEFAULT_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const activityId = formData.get("activityId");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No valid file provided" }, { status: 400 });
    }

    let allowedTypes = DEFAULT_ALLOWED_TYPES;
    let maxSizeMb = DEFAULT_MAX_MB;

    if (typeof activityId === "string" && activityId.trim()) {
      const rule = await prisma.activityRule.findFirst({
        where: { activityId: activityId.trim(), isCurrent: true },
      });

      if (rule) {
        if (rule.documentPolicy === "DISABLED") {
          return NextResponse.json(
            { error: "Document upload is disabled for this activity" },
            { status: 400 }
          );
        }
        if (rule.allowedFileTypes) {
          allowedTypes = rule.allowedFileTypes
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
        }
        if (rule.maxFileSizeMb > 0) {
          maxSizeMb = Math.min(rule.maxFileSizeMb, DEFAULT_MAX_MB);
        }
      }
    }

    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type (${file.type || "unknown"}). Allowed: ${allowedTypes.join(", ")}` },
        { status: 400 }
      );
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File exceeds maximum allowed size of ${maxSizeMb} MB` },
        { status: 400 }
      );
    }

    const rawExt = path.extname(file.name).toLowerCase();
    const safeExt = /^[.a-z0-9]{1,10}$/.test(rawExt) ? rawExt : "";
    const storedName = `${crypto.randomUUID()}${safeExt}`;
    const mimeType = file.type || "application/octet-stream";
    const buffer = Buffer.from(await file.arrayBuffer());

    await prisma.fileBlob.create({
      data: {
        storedName,
        mimeType,
        content: buffer,
      },
    });

    return NextResponse.json(
      {
        file: {
          originalName: path.basename(file.name),
          storedName,
          mimeType,
          sizeBytes: file.size,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/uploads error:", err);
    return NextResponse.json({ error: "File upload failed" }, { status: 500 });
  }
}
