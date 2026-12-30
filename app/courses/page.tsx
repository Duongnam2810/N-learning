import { CourseCatalog } from "@/components/courses/course-catalog";
import { BrandCredit } from "@/components/layout/footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Course, CourseCategory } from "@/types/database";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Danh mục khóa học",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ pillar?: string; grade?: string; level?: string; q?: string }>;
}) {
  const [sp, profile, school, supabase] = await Promise.all([
    searchParams,
    getCurrentProfile(),
    getDefaultSchool(),
    createSupabaseServerClient(),
  ]);

  const [{ data: categories }, { data: courses }, { data: lessons }] = await Promise.all([
    supabase.from("course_categories").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("courses")
      .select("*, category:course_categories(*)")
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    supabase.from("lessons").select("id, course_id").eq("is_published", true),
  ]);

  const lessonCounts: Record<string, number> = {};
  for (const l of lessons || []) {
    lessonCounts[l.course_id] = (lessonCounts[l.course_id] || 0) + 1;
  }

  const completedCounts: Record<string, number> = {};
  if (profile) {
    const { data: prog } = await supabase
      .from("lesson_progress")
      .select("course_id")
      .eq("user_id", profile.id)
      .eq("is_completed", true);
    for (const p of prog || []) {
      completedCounts[p.course_id] = (completedCounts[p.course_id] || 0) + 1;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar schoolName={school?.name} profile={profile} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <CourseCatalog
          categories={(categories as CourseCategory[] | null) ?? []}
          courses={(courses as Course[] | null) ?? []}
          lessonCounts={lessonCounts}
          completedCounts={completedCounts}
          isLoggedIn={Boolean(profile)}
          initialPillar={sp.pillar || "all"}
          initialGrade={sp.grade || "all"}
          initialLevel={sp.level || "all"}
          initialQuery={sp.q || ""}
        />
      </main>
      <footer className="border-t border-border/80 bg-card py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <span>N-learning — Kho học liệu tự học Tin học THCS</span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
