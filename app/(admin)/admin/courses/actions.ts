"use server";

import { courseCreateSchema } from "@/lib/schemas/lms";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function saveCourseAction(payload: {
  id?: string;
  category_id: string;
  title: string;
  slug?: string;
  subtitle?: string;
  description_html?: string;
  grade_level?: number | null;
  level: "basic" | "intermediate" | "advanced";
  track_tag?: string;
  estimated_hours: number;
  cert_min_lesson_percent: number;
  cert_min_test_percent: number;
  is_published: boolean;
}) {
  const staff = await requireStaff();
  const parsed = courseCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Dữ liệu khóa học không hợp lệ" };
  }

  const supabase = await createSupabaseServerClient();
  const slug = slugify(payload.slug?.trim() || parsed.data.title) || `course-${Date.now()}`;

  if (payload.id) {
    const { error } = await supabase
      .from("courses")
      .update({
        category_id: parsed.data.category_id,
        title: parsed.data.title,
        slug,
        subtitle: parsed.data.subtitle || null,
        description_html: parsed.data.description_html || null,
        grade_level: parsed.data.grade_level ?? null,
        level: parsed.data.level,
        track_tag: parsed.data.track_tag || null,
        estimated_hours: parsed.data.estimated_hours,
        cert_min_lesson_percent: parsed.data.cert_min_lesson_percent,
        cert_min_test_percent: parsed.data.cert_min_test_percent,
        is_published: parsed.data.is_published,
      })
      .eq("id", payload.id)
      .eq("school_id", staff.school_id);

    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("courses").insert({
      school_id: staff.school_id,
      category_id: parsed.data.category_id,
      title: parsed.data.title,
      slug,
      subtitle: parsed.data.subtitle || null,
      description_html: parsed.data.description_html || null,
      grade_level: parsed.data.grade_level ?? null,
      level: parsed.data.level,
      track_tag: parsed.data.track_tag || null,
      estimated_hours: parsed.data.estimated_hours,
      cert_min_lesson_percent: parsed.data.cert_min_lesson_percent,
      cert_min_test_percent: parsed.data.cert_min_test_percent,
      is_published: parsed.data.is_published,
      created_by: staff.id,
    });

    if (error) return { error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");
  return { ok: true };
}

export async function toggleCoursePublishAction(courseId: string, isPublished: boolean) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("courses")
    .update({ is_published: isPublished })
    .eq("id", courseId)
    .eq("school_id", staff.school_id);

  if (error) return { error: error.message };
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true };
}

export async function deleteCourseAction(courseId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("courses")
    .delete()
    .eq("id", courseId)
    .eq("school_id", staff.school_id);

  if (error) return { error: error.message };
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true };
}
