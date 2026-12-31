import { createPresignedPutUrl, isAllowedExtension, sanitizeRelativePath } from "@/lib/r2";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const singleFileSchema = z.object({
  kind: z.enum(["image", "attachment", "video"]),
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(150),
  folder: z.string().optional(),
});

const studentSubmissionSchema = z.object({
  kind: z.literal("student_submission"),
  practiceAssignmentId: z.string().uuid(),
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(150),
  fileSizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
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
  if (!profile || profile.status !== "active") {
    return NextResponse.json({ error: "Vui lòng đăng nhập để tải lên tập tin" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  const kind =
    typeof body === "object" && body !== null ? (body as { kind?: string }).kind : undefined;

  try {
    // Student practice product upload (strictly school students with class_id, max 25MB)
    if (kind === "student_submission") {
      if (profile.role === "student" && (profile.student_type !== "school" || !profile.class_id)) {
        return NextResponse.json(
          {
            error:
              "Chỉ học sinh thuộc lớp của trường mới được tải file nộp bài thực hành. Em có thể nhập Mã lớp ở trang Hồ sơ.",
          },
          { status: 403 },
        );
      }

      const parsed = studentSubmissionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "File nộp bài không hợp lệ hoặc vượt quá giới hạn 25MB" },
          { status: 400 },
        );
      }

      const safeName = sanitizeRelativePath(parsed.data.filename)?.replace(/[^a-zA-Z0-9._-]/g, "_");
      if (!safeName || !isAllowedExtension(safeName, "student_submission")) {
        return NextResponse.json(
          {
            error:
              "Định dạng không hỗ trợ. Chỉ chấp nhận: .docx, .xlsx, .pptx, .pdf, .py, .png, .jpg, .webp, .zip",
          },
          { status: 400 },
        );
      }

      // Anti-spam rate limit: max 20 uploads in the past hour
      const supabase = await createSupabaseServerClient();
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("practice_submissions")
        .select("id", { count: "exact", head: true })
        .eq("student_id", profile.id)
        .gte("created_at", oneHourAgo);

      if ((count ?? 0) >= 20) {
        return NextResponse.json(
          { error: "Em đã tải lên quá nhiều bài trong 1 giờ qua. Vui lòng thử lại sau." },
          { status: 429 },
        );
      }

      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
      const key = `schools/${profile.school_id}/submissions/${profile.id}/${parsed.data.practiceAssignmentId}/${uniqueName}`;
      const signed = await createPresignedPutUrl({
        key,
        contentType: parsed.data.contentType,
      });
      return NextResponse.json(signed);
    }

    // All other uploads remain strictly staff-only
    if (profile.role !== "teacher" && profile.role !== "admin") {
      return NextResponse.json({ error: "Không có quyền tải lên tập tin" }, { status: 403 });
    }

    if (kind === "ispring_batch") {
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
