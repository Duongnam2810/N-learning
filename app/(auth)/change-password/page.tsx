import { requireAuth } from "@/lib/supabase/auth";
import type { Metadata } from "next";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = {
  title: "Đổi mật khẩu",
};

export default async function ChangePasswordPage() {
  const profile = await requireAuth();
  return <ChangePasswordForm mustChange={profile.must_change_password} fullName={profile.full_name} />;
}
