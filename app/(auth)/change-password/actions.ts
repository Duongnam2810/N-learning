"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export interface ChangePasswordState {
  error?: string;
}

export async function changePasswordAction(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const profile = await requireAuth();
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (newPassword.length < 6) {
    return { error: "Mật khẩu mới phải có ít nhất 6 ký tự." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Mật khẩu xác nhận không khớp." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { error: error.message || "Không thể đổi mật khẩu. Vui lòng thử lại." };
  }

  const admin = createSupabaseAdminClient();
  await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", profile.id);

  await admin.from("audit_logs").insert({
    school_id: profile.school_id,
    actor_id: profile.id,
    actor_role: profile.role,
    action: "auth.password_changed",
    entity_type: "profile",
    entity_id: profile.id,
  });

  redirect(profile.role === "student" ? "/dashboard" : "/admin");
}
