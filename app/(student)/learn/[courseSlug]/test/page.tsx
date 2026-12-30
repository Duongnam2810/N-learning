import { Card, CardContent, EmptyState } from "@/components/ui";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Course, CourseFinalTest, TestAttempt } from "@/types/database";
import { ClipboardCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FinalTestRunner } from "./test-runner";

export const metadata: Metadata = {
  title: "Bài Test cuối khóa",
};

export default async function CourseFinalTestPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const [{ courseSlug }, profile, supabase] = await Promise.all([
    params,
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const { data: courseData } = await supabase
    .from("courses")
    .select("*, category:course_categories(*)")
    .eq("slug", courseSlug)
    .maybeSingle();

  if (!courseData) notFound();
  const course = courseData as Course;

  const [
    { data: finalTestData },
    { count: totalLessons },
    { count: completedLessons },
    { data: attemptsData },
  ] = await Promise.all([
    supabase
      .from("course_final_tests")
      .select("*")
      .eq("course_id", course.id)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("course_id", course.id)
      .eq("is_published", true),
    supabase
      .from("lesson_progress")
      .select("lesson_id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("course_id", course.id)
      .eq("is_completed", true),
    supabase
      .from("test_attempts")
      .select("*")
      .eq("course_id", course.id)
      .eq("student_id", profile.id)
      .order("attempt_number", { ascending: false }),
  ]);

  if (!finalTestData) {
    return (
      <Card>
        <CardContent className="space-y-4 py-10 text-center">
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="Khóa học chưa mở Bài Test cuối khóa"
            description="Giáo viên đang chuẩn bị bộ câu hỏi tổng hợp cho khóa học này. Em hãy tiếp tục học các bài giảng trong khóa nhé!"
          />
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex h-9 items-center rounded-lg gradient-primary px-4 text-xs font-semibold text-white"
          >
            Quay lại khóa học
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <FinalTestRunner
      course={course}
      finalTest={finalTestData as CourseFinalTest}
      completedLessons={completedLessons ?? 0}
      totalLessons={totalLessons ?? 0}
      attemptsHistory={(attemptsData as TestAttempt[] | null) ?? []}
    />
  );
}
