import { createPresignedPutUrl, isAllowedExtension, sanitizeRelativePath } from "@/lib/r2";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { NextResponse } from "next/server";
import { z } from "zod";

const singleFileSchema = z.object({
  kind: z.enum(["image", "attachment", "video"]),
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(150),
  folder: z.string().optional(),
});

const ispringBatchSchema = z.object({
  kind: z.literal("ispring_batch"),
  packageId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/),
  files: z
    .array(
      z.object({
        relativePath: z.string().min(1).max(300),
        contentType: z.string().min(1).max(150),
      }),
    )
    .min(1)
    .max(100),
});

export async function POST(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) {
    return NextResponse.json({ error: "Không có quyền tải lên tập tin" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  try {
    if (typeof body === "object" && body !== null && (body as { kind?: string }).kind === "ispring_batch") {
      const parsed = ispringBatchSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Danh sách file iSpring không hợp lệ" }, { status: 400 });
      }

      const prefix = `schools/${profile.school_id}/ispring/${parsed.data.packageId}`;
      const results = await Promise.all(
        parsed.data.files.map(async (f) => {
          const safePath = sanitizeRelativePath(f.relativePath);
          if (!safePath || !isAllowedExtension(safePath, "ispring")) {
            throw new Error(`Tập tin không được phép trong gói iSpring: ${f.relativePath}`);
          }
          const key = `${prefix}/${safePath}`;
          const signed = await createPresignedPutUrl({
            key,
            contentType: f.contentType,
          });
          return {
            relativePath: safePath,
            ...signed,
          };
        }),
      );

      return NextResponse.json({ prefix, files: results });
    }

    const parsed = singleFileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Thông tin tập tin không hợp lệ" }, { status: 400 });
    }

    const safeName = sanitizeRelativePath(parsed.data.filename)?.replace(/[^a-zA-Z0-9._-]/g, "_");
    const extKind = parsed.data.kind === "image" ? "image" : "attachment";
    if (!safeName || !isAllowedExtension(safeName, extKind)) {
      return NextResponse.json({ error: "Định dạng tập tin không được hỗ trợ" }, { status: 400 });
    }

    const folder = (parsed.data.folder || parsed.data.kind).replace(/[^a-z0-9_-]/gi, "");
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
    const key = `schools/${profile.school_id}/${folder}/${uniqueName}`;
    const signed = await createPresignedPutUrl({
      key,
      contentType: parsed.data.contentType,
    });

    return NextResponse.json(signed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi tạo đường dẫn tải lên R2";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
