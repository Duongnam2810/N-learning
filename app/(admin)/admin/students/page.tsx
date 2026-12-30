import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile, SchoolClass } from "@/types/database";
import type { Metadata } from "next";
import { StudentsManager } from "./students-manager";

export const metadata: Metadata = {
  title: "Quản lý Học sinh & Import Excel",
};

export default async function AdminStudentsPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [{ data: students }, { data: classes }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*, class:classes!profiles_class_id_fkey(id, name, grade_level, join_code)")
      .eq("school_id", staff.school_id)
      .eq("role", "student")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("classes")
      .select("*")
      .eq("school_id", staff.school_id)
      .eq("is_active", true)
      .order("grade_level", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Học sinh & Import Excel"
        description="Quản lý cả học sinh trong trường (theo lớp / import Excel) và học sinh tự do bên ngoài, cấp lại mật khẩu hoặc chuyển lớp nhanh."
      />
      <StudentsManager
        students={(students as Profile[] | null) ?? []}
        classes={(classes as SchoolClass[] | null) ?? []}
      />
    </div>
  );
}
