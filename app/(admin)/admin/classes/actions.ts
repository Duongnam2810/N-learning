"use server";

import { requireAdmin, requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createClassAction(formData: FormData) {
  const staff = await requireStaff();
  const name = String(formData.get("name") || "").trim();
  const gradeLevel = Number(formData.get("grade_level") || 6);
  const homeroom = String(formData.get("homeroom_teacher_name") || "").trim() || null;

  if (!name || gradeLevel < 6 || gradeLevel > 9) {
    return { error: "Vui lòng nhập tên lớp và khối lớp hợp lệ (6–9)." };
  }

  const prefix = name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4) || `K${gradeLevel}`;
  const joinCode = `${prefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("classes").insert({
    school_id: staff.school_id,
    name,
    grade_level: gradeLevel,
    join_code: joinCode,
    homeroom_teacher_name: homeroom,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/classes");
  return { ok: true };
}

export async function deleteClassAction(classId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("classes")
    .delete()
    .eq("id", classId)
    .eq("school_id", staff.school_id);
  if (error) return { error: error.message };
  revalidatePath("/admin/classes");
  return { ok: true };
}

export async function toggleTeacherClassAction(
  teacherId: string,
  classId: string,
  assign: boolean,
) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (assign) {
    const { error } = await supabase
      .from("teacher_classes")
      .upsert({ teacher_id: teacherId, class_id: classId }, { onConflict: "teacher_id,class_id" });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("teacher_classes")
      .delete()
      .eq("teacher_id", teacherId)
      .eq("class_id", classId);
    if (error) return { error: error.message };
  }
  revalidatePath("/admin/classes");
  return { ok: true };
}
