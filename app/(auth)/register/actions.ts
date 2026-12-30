"use server";

import { registerSchema } from "@/lib/schemas/lms";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export interface RegisterState {
  error?: string;
}

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    full_name: formData.get("full_name"),
    grade_level: formData.get("grade_level"),
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
    contact_email: formData.get("contact_email") || "",
    join_code: formData.get("join_code") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Thông tin đăng ký chưa hợp lệ." };
  }

  const nextPath = String(formData.get("next") || "").trim();
  const data = parsed.data;
  const username = data.username.toLowerCase();
  const joinCode = (data.join_code || "").trim().toUpperCase();
  const contactEmail = data.contact_email?.trim() ? data.contact_email.trim().toLowerCase() : null;

  const admin = createSupabaseAdminClient();

  let schoolId: string;
  let classId: string | null = null;
  let gradeLevel = data.grade_level;
  let studentType: "school" | "external" = "external";

  if (joinCode) {
    const { data: cls } = await admin
      .from("classes")
      .select("id, school_id, grade_level, is_active")
      .ilike("join_code", joinCode)
      .eq("is_active", true)
      .maybeSingle();

    if (!cls) {
      return { error: "Mã lớp không tồn tại hoặc lớp đã ngưng hoạt động. Hãy kiểm tra lại hoặc để trống." };
    }

    schoolId = cls.school_id;
    classId = cls.id;
    gradeLevel = cls.grade_level;
    studentType = "school";
  } else {
    const { data: school } = await admin
      .from("schools")
      .select("id, allow_external_register")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!school) {
      return { error: "Hệ thống chưa khởi tạo cấu hình trường học." };
    }
    if (!school.allow_external_register) {
      return { error: "Hiện hệ thống đang yêu cầu Mã lớp từ giáo viên để đăng ký." };
    }
    schoolId = school.id;
  }

  const { data: existingUser } = await admin
    .from("profiles")
    .select("id")
    .eq("school_id", schoolId)
    .eq("username", username)
    .maybeSingle();

  if (existingUser) {
    return { error: `Tên đăng nhập "${username}" đã có người sử dụng. Em hãy chọn tên khác nhé.` };
  }

  const emailSuffix = studentType === "school" ? schoolId.slice(0, 6) : "ext";
  const authEmail = `${username}.${emailSuffix}@internal.n-learning.local`;

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: authEmail,
    password: data.password,
    email_confirm: true,
    app_metadata: { role: "student", school_id: schoolId, student_type: studentType },
    user_metadata: { full_name: data.full_name, username },
  });

  if (authErr || !created.user) {
    return { error: authErr?.message || "Không thể tạo tài khoản. Vui lòng thử tên đăng nhập khác." };
  }

  const { error: profErr } = await admin.from("profiles").insert({
    id: created.user.id,
    school_id: schoolId,
    role: "student",
    student_type: studentType,
    status: "active",
    username,
    auth_email: authEmail,
    full_name: data.full_name,
    contact_email: contactEmail,
    class_id: classId,
    grade_level: gradeLevel,
    must_change_password: false,
  });

  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: `Lỗi tạo hồ sơ học sinh: ${profErr.message}` };
  }

  await admin.from("audit_logs").insert({
    school_id: schoolId,
    actor_id: created.user.id,
    actor_role: "student",
    action: "auth.register",
    entity_type: "profile",
    entity_id: created.user.id,
    metadata_json: { student_type: studentType, has_class: Boolean(classId) },
  });

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signInWithPassword({ email: authEmail, password: data.password });

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.startsWith("/admin")
      ? nextPath
      : "/dashboard";
  redirect(safeNext);
}
