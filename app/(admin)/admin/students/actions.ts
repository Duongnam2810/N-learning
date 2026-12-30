"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireStaff } from "@/lib/supabase/auth";
import { generateRandomPassword, removeVietnameseTones } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function createStudentAction(formData: FormData) {
  const staff = await requireStaff();
  const fullName = String(formData.get("full_name") || "").trim();
  const classId = String(formData.get("class_id") || "").trim();
  const rawCode = String(formData.get("student_code") || "").trim();
  const dob = String(formData.get("date_of_birth") || "").trim() || null;

  if (!fullName || !classId) {
    return { ok: false, error: "Vui lòng nhập Họ tên và chọn Lớp học." };
  }

  const admin = createSupabaseAdminClient();
  const { data: cls } = await admin
    .from("classes")
    .select("id, name, grade_level")
    .eq("id", classId)
    .eq("school_id", staff.school_id)
    .single();

  if (!cls) return { ok: false, error: "Lớp học không hợp lệ." };

  const { count } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("school_id", staff.school_id)
    .eq("role", "student");

  const year2 = String(new Date().getFullYear()).slice(-2);
  const studentCode = (
    rawCode || `HS${year2}${String((count || 0) + 1).padStart(4, "0")}`
  ).toUpperCase();
  const username =
    removeVietnameseTones(studentCode)
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "") || `hs${Date.now().toString().slice(-6)}`;
  const authEmail = `${username}.${staff.school_id.slice(0, 6)}@internal.n-learning.local`;
  const password = generateRandomPassword(8);

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    app_metadata: { role: "student", school_id: staff.school_id, student_type: "school" },
    user_metadata: { full_name: fullName, username },
  });

  if (authErr || !created.user) {
    return { ok: false, error: authErr?.message || "Không thể tạo tài khoản học sinh." };
  }

  const { error: profErr } = await admin.from("profiles").insert({
    id: created.user.id,
    school_id: staff.school_id,
    role: "student",
    student_type: "school",
    status: "active",
    username,
    auth_email: authEmail,
    student_code: studentCode,
    full_name: fullName,
    date_of_birth: dob,
    class_id: cls.id,
    grade_level: cls.grade_level,
    must_change_password: true,
  });

  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: profErr.message };
  }

  revalidatePath("/admin/students");
  return { ok: true, data: { username, password, student_code: studentCode } };
}

export async function resetStudentPasswordAction(studentId: string) {
  const staff = await requireStaff();
  const admin = createSupabaseAdminClient();
  const { data: student } = await admin
    .from("profiles")
    .select("id")
    .eq("id", studentId)
    .eq("school_id", staff.school_id)
    .eq("role", "student")
    .single();

  if (!student) return { ok: false, error: "Không tìm thấy học sinh." };

  const newPassword = generateRandomPassword(8);
  const { error } = await admin.auth.admin.updateUserById(studentId, { password: newPassword });
  if (error) return { ok: false, error: error.message };

  await admin.from("profiles").update({ must_change_password: true }).eq("id", studentId);
  revalidatePath("/admin/students");
  return { ok: true, data: { newPassword } };
}

export async function updateStudentClassAction(studentId: string, newClassId: string) {
  const staff = await requireStaff();
  const admin = createSupabaseAdminClient();

  if (!newClassId) {
    const { error } = await admin
      .from("profiles")
      .update({ class_id: null, student_type: "external" })
      .eq("id", studentId)
      .eq("school_id", staff.school_id)
      .eq("role", "student");
    if (error) return { ok: false, error: error.message };
  } else {
    const { data: cls } = await admin
      .from("classes")
      .select("id, grade_level")
      .eq("id", newClassId)
      .eq("school_id", staff.school_id)
      .single();
    if (!cls) return { ok: false, error: "Lớp không tồn tại" };

    const { error } = await admin
      .from("profiles")
      .update({ class_id: cls.id, grade_level: cls.grade_level, student_type: "school" })
      .eq("id", studentId)
      .eq("school_id", staff.school_id)
      .eq("role", "student");
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath("/admin/students");
  return { ok: true };
}

export async function toggleStudentLockAction(studentId: string, unlock: boolean) {
  const staff = await requireStaff();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ status: unlock ? "active" : "locked" })
    .eq("id", studentId)
    .eq("school_id", staff.school_id)
    .eq("role", "student");

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/students");
  return { ok: true };
}
