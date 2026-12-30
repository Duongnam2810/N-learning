import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { ProfileClient } from "./profile-client";

export const metadata: Metadata = {
  title: "Hồ sơ học tập",
};

export default async function ProfilePage() {
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const [{ count: completedCount }, { data: attemptsData }] = await Promise.all([
    supabase
      .from("lesson_progress")
      .select("lesson_id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("is_completed", true),
    supabase
      .from("test_attempts")
      .select("id, attempt_number, score_percent, is_passed, submitted_at, course:courses(title, slug)")
      .eq("student_id", profile.id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(20),
  ]);

  const attempts = (attemptsData || []).map((a) => {
    const courseObj = Array.isArray(a.course) ? a.course[0] : a.course;
    return {
      id: a.id,
      attempt_number: a.attempt_number,
      score_percent: Number(a.score_percent ?? 0),
      is_passed: Boolean(a.is_passed),
      submitted_at: a.submitted_at as string | null,
      course_title: (courseObj as { title?: string } | null)?.title || "Khóa học",
      course_slug: (courseObj as { slug?: string } | null)?.slug || "",
    };
  });

  return (
    <ProfileClient
      profile={profile}
      completedCount={completedCount ?? 0}
      attempts={attempts}
    />
  );
}
