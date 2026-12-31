import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CertificateRecord,
  GamificationBadge,
  GamificationTitle,
  SubmissionStatus,
} from "@/types/database";
import type { Metadata } from "next";
import { ProfileClient, type ProfileSubmissionRow } from "./profile-client";

export const metadata: Metadata = {
  title: "Hồ sơ học tập & Chứng chỉ",
};

export default async function ProfilePage() {
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const [
    { count: completedCount },
    { data: attemptsData },
    { data: gamData },
    { data: allTitles },
    { data: unlockedTitles },
    { data: allBadges },
    { data: unlockedBadges },
    { data: certsData },
    { data: subsData },
  ] = await Promise.all([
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
    supabase
      .from("student_gamification")
      .select("total_xp, current_level, current_streak, longest_streak, equipped_title_id")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase
      .from("titles")
      .select("*")
      .eq("school_id", profile.school_id)
      .eq("is_active", true)
      .order("rule_threshold", { ascending: true }),
    supabase.from("user_titles").select("title_id").eq("user_id", profile.id),
    supabase
      .from("badges")
      .select("*")
      .eq("school_id", profile.school_id)
      .eq("is_active", true)
      .order("rule_threshold", { ascending: true }),
    supabase.from("user_badges").select("badge_id, awarded_at").eq("user_id", profile.id),
    supabase
      .from("certificates")
      .select("*")
      .eq("user_id", profile.id)
      .order("issued_at", { ascending: false }),
    supabase
      .from("practice_submissions")
      .select("id, version_number, file_url, file_name, status, teacher_score, teacher_feedback, is_showcased, created_at, assignment:practice_assignments(title)")
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false })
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

  const submissions: ProfileSubmissionRow[] = (subsData || []).map((s) => {
    const pa = Array.isArray(s.assignment) ? s.assignment[0] : s.assignment;
    return {
      id: s.id,
      assignment_title: (pa as { title?: string } | null)?.title || "Bài thực hành",
      version_number: s.version_number,
      file_url: s.file_url,
      file_name: s.file_name,
      status: s.status as SubmissionStatus,
      teacher_score: s.teacher_score !== null ? Number(s.teacher_score) : null,
      teacher_feedback: s.teacher_feedback,
      is_showcased: Boolean(s.is_showcased),
      created_at: s.created_at,
    };
  });

  return (
    <ProfileClient
      profile={profile}
      completedCount={completedCount ?? 0}
      totalXp={gamData?.total_xp ?? 0}
      currentLevel={gamData?.current_level ?? 1}
      currentStreak={gamData?.current_streak ?? 0}
      equippedTitleId={gamData?.equipped_title_id ?? null}
      titles={(allTitles as GamificationTitle[] | null) ?? []}
      unlockedTitleIds={(unlockedTitles || []).map((t) => t.title_id)}
      badges={(allBadges as GamificationBadge[] | null) ?? []}
      unlockedBadgeIds={(unlockedBadges || []).map((b) => b.badge_id)}
      certificates={(certsData as CertificateRecord[] | null) ?? []}
      submissions={submissions}
      attempts={attempts}
    />
  );
}
