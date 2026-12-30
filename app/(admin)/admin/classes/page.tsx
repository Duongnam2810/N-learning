import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile, SchoolClass } from "@/types/database";
import type { Metadata } from "next";
import { ClassesManager } from "./classes-manager";

export const metadata: Metadata = {
  title: "Quản lý Lớp học",
};

export default async function AdminClassesPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [{ data: classes }, { data: teachers }, { data: assignments }] = await Promise.all([
    supabase
      .from("classes")
      .select("*")
      .eq("school_id", staff.school_id)
      .order("grade_level", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("profiles")
      .select("id, full_name, username, role")
      .eq("school_id", staff.school_id)
      .in("role", ["teacher", "admin"]),
    supabase.from("teacher_classes").select("teacher_id, class_id"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý Lớp học & Mã tham gia"
        description="Tạo lớp khối 6–9, chia sẻ Mã lớp (join code) cho học sinh tham gia và phân công giáo viên phụ trách."
      />
      <ClassesManager
        classes={(classes as SchoolClass[] | null) ?? []}
        teachers={(teachers as Array<Pick<Profile, "id" | "full_name" | "username" | "role">> | null) ?? []}
        teacherAssignments={assignments ?? []}
        isAdmin={staff.role === "admin"}
      />
    </div>
  );
}
