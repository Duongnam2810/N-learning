"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/auth";
import { generateRandomPassword } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function createStaffAction(formData: FormData) {
  const adminUser = await requireAdmin();
  const fullName = String(formData.get("full_name") || "").trim();
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const role = String(formData.get("role") || "teacher") === "admin" ? "admin" : "teacher";
  const contactEmail = String(formData.get("contact_email") || "").trim() || null;

  if (!fullName || !/^[a-z0-9._-]{3,32}$/.test(username)) {
    return { ok: false, error: "Họ tên hoặc tên đăng nhập không hợp lệ." };
  }

  const admin = createSupabaseAdminClient();
  const authEmail = `${username}.${adminUser.school_id.slice(0, 6)}@internal.n-learning.local`;
  const password = generateRandomPassword(10);

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    app_metadata: { role, school_id: adminUser.school_id },
    user_metadata: { full_name: fullName, username },
  });

  if (authErr || !created.user) {
    return { ok: false, error: authErr?.message || "Không thể tạo tài khoản." };
  }

  const { error: profErr } = await admin.from("profiles").insert({
    id: created.user.id,
    school_id: adminUser.school_id,
    role,
    student_type: null,
    status: "active",
    username,
    auth_email: authEmail,
    full_name: fullName,
    contact_email: contactEmail,
    must_change_password: true,
  });

  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: profErr.message };
  }

  revalidatePath("/admin/users");
  return { ok: true, data: { username, password } };
}
