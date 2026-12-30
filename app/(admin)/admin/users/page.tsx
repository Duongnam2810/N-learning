import { PageHeader } from "@/components/layout/page-header";
import { requireAdmin } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import type { Metadata } from "next";
import { StaffManager } from "./staff-manager";

export const metadata: Metadata = {
  title: "Tài khoản Giáo viên & Admin",
};

export default async function AdminUsersPage() {
  const [adminUser, supabase] = await Promise.all([requireAdmin(), createSupabaseServerClient()]);

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("school_id", adminUser.school_id)
    .in("role", ["teacher", "admin"])
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tài khoản Giáo viên & Quản trị viên"
        description="Cấp tài khoản cho đồng nghiệp cùng biên soạn học liệu, ngân hàng câu hỏi và chấm bài lớp phụ trách."
      />
      <StaffManager staffList={(data as Profile[] | null) ?? []} />
    </div>
  );
}
