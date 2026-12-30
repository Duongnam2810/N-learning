import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Course,
  CourseFinalTest,
  CourseModule,
  Lesson,
  LessonAttachment,
  LessonBlock,
  Question,
} from "@/types/database";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseBuilder } from "./course-builder";

export const metadata: Metadata = {
  title: "Soạn nội dung khóa học",
};

export default async function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const [{ courseId }, staff, supabase] = await Promise.all([
    params,
    requireStaff(),
    createSupabaseServerClient(),
  ]);

  const { data: courseData } = await supabase
    .from("courses")
    .select("*, category:course_categories(*)")
    .eq("id", courseId)
    .eq("school_id", staff.school_id)
    .maybeSingle();

  if (!courseData) notFound();
  const course = courseData as Course;

  const [
    { data: modules },
    { data: lessons },
    { data: questions },
    { data: finalTest },
  ] = await Promise.all([
    supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("questions")
      .select("*")
      .eq("school_id", staff.school_id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase
      .from("course_final_tests")
      .select("*")
      .eq("course_id", course.id)
      .maybeSingle(),
  ]);

  const lessonIds = (lessons || []).map((l) => l.id);
  let blocks: LessonBlock[] = [];
  let attachments: LessonAttachment[] = [];

  if (lessonIds.length > 0) {
    const [{ data: bData }, { data: aData }] = await Promise.all([
      supabase
        .from("lesson_blocks")
        .select("*")
        .in("lesson_id", lessonIds)
        .order("sort_order", { ascending: true }),
      supabase
        .from("lesson_attachments")
        .select("*")
        .in("lesson_id", lessonIds)
        .order("sort_order", { ascending: true }),
    ]);
    blocks = (bData as LessonBlock[] | null) ?? [];
    attachments = (aData as LessonAttachment[] | null) ?? [];
  }

  let finalTestQuestions: Array<{ question_id: string; points: number; sort_order: number }> = [];
  if (finalTest?.id) {
    const { data: ftq } = await supabase
      .from("final_test_questions")
      .select("question_id, points, sort_order")
      .eq("test_id", finalTest.id)
      .order("sort_order", { ascending: true });
    finalTestQuestions = (ftq || []).map((r) => ({
      question_id: r.question_id,
      points: Number(r.points),
      sort_order: r.sort_order,
    }));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={course.title}
        description="Xây dựng Chương mục, soạn Bài giảng theo khối (TipTap, Video, iSpring HTML5, Bài tập xen kẽ, File mẫu) và Bài Test cuối khóa."
      />
      <CourseBuilder
        course={course}
        modules={(modules as CourseModule[] | null) ?? []}
        lessons={(lessons as Lesson[] | null) ?? []}
        blocks={blocks}
        attachments={attachments}
        questionBank={(questions as Question[] | null) ?? []}
        finalTest={(finalTest as CourseFinalTest | null) ?? null}
        finalTestQuestions={finalTestQuestions}
      />
    </div>
  );
}
