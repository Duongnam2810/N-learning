"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export interface LoginState {
  error?: string;
}

function resolveSafeNext(rawNext: string, role: string): string {
  const next = rawNext.trim();
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return role === "student" ? "/dashboard" : "/admin";
  }
  if (role === "student" && next.startsWith("/admin")) {
    return "/dashboard";
  }
  return next;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawIdentifier = String(formData.get("identifier") || "").trim();
  const password = String(formData.get("password") || "");
  const nextPath = String(formData.get("next") || "").trim();

  if (!rawIdentifier || !password) {
    return { error: "Vui lòng nhập tên đăng nhập (hoặc mã học sinh / email) và mật khẩu." };
  }

  if (!/^[a-zA-Z0-9._@+-]+$/.test(rawIdentifier)) {
    return { error: "Tên đăng nhập chứa ký tự không hợp lệ." };
  }

  const admin = createSupabaseAdminClient();
  const lowerId = rawIdentifier.toLowerCase();

  const { data: profile, error: lookupError } = await admin
    .from("profiles")
    .select("id, school_id, role, status, auth_email, must_change_password")
    .or(
      `username.eq.${lowerId},student_code.ilike.${rawIdentifier},contact_email.ilike.${lowerId},auth_email.eq.${lowerId}`,
    )
    .limit(1)
    .maybeSingle();

  if (lookupError || !profile) {
    return { error: "Tài khoản không tồn tại. Vui lòng kiểm tra lại tên đăng nhập hoặc mã học sinh." };
  }

  if (profile.status === "locked") {
    return { error: "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên." };
  }
  if (profile.status === "pending") {
    return { error: "Tài khoản đang chờ kích hoạt." };
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: profile.auth_email,
    password,
  });

  if (signInError) {
    return { error: "Mật khẩu chưa chính xác. Vui lòng thử lại." };
  }

  await admin
    .from("profiles")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", profile.id);

  await admin.from("audit_logs").insert({
    school_id: profile.school_id,
    actor_id: profile.id,
    actor_role: profile.role,
    action: "auth.login",
    entity_type: "profile",
    entity_id: profile.id,
  });

  if (profile.must_change_password) {
    redirect("/change-password");
  }

  redirect(resolveSafeNext(nextPath, profile.role));
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
