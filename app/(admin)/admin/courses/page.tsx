import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Course, CourseCategory } from "@/types/database";
import type { Metadata } from "next";
import { CoursesManager } from "./courses-manager";

export const metadata: Metadata = {
  title: "Quản lý Khóa học & Bài giảng",
};

export default async function AdminCoursesPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [{ data: categories }, { data: courses }, { data: modules }, { data: lessons }] =
    await Promise.all([
      supabase
        .from("course_categories")
        .select("*")
        .eq("school_id", staff.school_id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("courses")
        .select("*, category:course_categories(*)")
        .eq("school_id", staff.school_id)
        .order("sort_order", { ascending: true }),
      supabase.from("course_modules").select("id, course_id").eq("school_id", staff.school_id),
      supabase.from("lessons").select("id, course_id").eq("school_id", staff.school_id),
    ]);

  const moduleCounts: Record<string, number> = {};
  for (const m of modules || []) moduleCounts[m.course_id] = (moduleCounts[m.course_id] || 0) + 1;

  const lessonCounts: Record<string, number> = {};
  for (const l of lessons || []) lessonCounts[l.course_id] = (lessonCounts[l.course_id] || 0) + 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Khóa học & Bài giảng"
        description="Quản lý 4 trụ cột khóa học (SGK KNTT 6–9, Python, AI, Tin học văn phòng), soạn bài theo khối và Bài Test cuối khóa."
      />
      <CoursesManager
        categories={(categories as CourseCategory[] | null) ?? []}
        courses={(courses as Course[] | null) ?? []}
        moduleCounts={moduleCounts}
        lessonCounts={lessonCounts}
      />
    </div>
  );
}
