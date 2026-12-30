"use server";

import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnnouncementScope } from "@/types/database";
import { revalidatePath } from "next/cache";

export async function createAnnouncementAction(formData: FormData) {
  const staff = await requireStaff();
  const title = String(formData.get("title") || "").trim();
  const contentHtml = String(formData.get("content_html") || "").trim();
  const scope = String(formData.get("target_scope") || "school") as AnnouncementScope;
  const targetGrade = formData.get("target_grade") ? Number(formData.get("target_grade")) : null;
  const targetClassId = String(formData.get("target_class_id") || "").trim() || null;
  const isPinned = formData.get("is_pinned") === "on";

  if (!title || !contentHtml) {
    return { error: "Vui lòng nhập tiêu đề và nội dung thông báo." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("announcements").insert({
    school_id: staff.school_id,
    title,
    content_html: contentHtml,
    target_scope: staff.role === "admin" ? scope : "class",
    target_grade: scope === "grade" ? targetGrade : null,
    target_class_id: scope === "class" || staff.role !== "admin" ? targetClassId : null,
    is_pinned: isPinned,
    is_published: true,
    created_by: staff.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/announcements");
  revalidatePath("/");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteAnnouncementAction(id: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .eq("school_id", staff.school_id);
  if (error) return { error: error.message };
  revalidatePath("/admin/announcements");
  revalidatePath("/");
  return { ok: true };
}
