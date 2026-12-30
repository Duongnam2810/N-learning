import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Announcement, SchoolClass } from "@/types/database";
import type { Metadata } from "next";
import { AnnouncementsManager } from "./announcements-manager";

export const metadata: Metadata = {
  title: "Quản lý Thông báo",
};

export default async function AdminAnnouncementsPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [{ data: announcements }, { data: classes }] = await Promise.all([
    supabase
      .from("announcements")
      .select("*")
      .eq("school_id", staff.school_id)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(50),
    supabase
      .from("classes")
      .select("*")
      .eq("school_id", staff.school_id)
      .eq("is_active", true)
      .order("grade_level", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thông báo học tập"
        description="Gửi thông báo tới trang chủ công khai, toàn trường, khối lớp hoặc từng lớp cụ thể."
      />
      <AnnouncementsManager
        announcements={(announcements as Announcement[] | null) ?? []}
        classes={(classes as SchoolClass[] | null) ?? []}
        isAdmin={staff.role === "admin"}
      />
    </div>
  );
}
