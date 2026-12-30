import { LessonViewer, type PreparedLessonBlock } from "@/components/learn/lesson-viewer";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChoiceItem,
  Course,
  CourseModule,
  Lesson,
  LessonAttachment,
  LessonBlock,
  SanitizedQuickExercise,
} from "@/types/database";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}): Promise<Metadata> {
  const { courseSlug, lessonSlug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, title")
    .eq("slug", courseSlug)
    .maybeSingle();

  if (!course) return { title: "Bài học" };
  const { data: lesson } = await supabase
    .from("lessons")
    .select("title")
    .eq("course_id", course.id)
    .eq("slug", lessonSlug)
    .maybeSingle();

  return {
    title: lesson?.title ? `${lesson.title} — ${course.title}` : course.title,
  };
}

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}) {
  const [{ courseSlug, lessonSlug }, profile, supabase] = await Promise.all([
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

  const isStaff = profile.role === "teacher" || profile.role === "admin";

  const modulesQuery = supabase
    .from("course_modules")
    .select("*")
    .eq("course_id", course.id)
    .order("sort_order", { ascending: true });
  if (!isStaff) modulesQuery.eq("is_published", true);

  const lessonsQuery = supabase
    .from("lessons")
    .select("*")
    .eq("course_id", course.id)
    .order("sort_order", { ascending: true });
  if (!isStaff) lessonsQuery.eq("is_published", true);

  const [{ data: modulesData }, { data: lessonsData }] = await Promise.all([
    modulesQuery,
    lessonsQuery,
  ]);

  const modules = (modulesData as CourseModule[] | null) ?? [];
  const lessons = (lessonsData as Lesson[] | null) ?? [];
  const currentLesson = lessons.find((l) => l.slug === lessonSlug);
  if (!currentLesson) notFound();

  const [
    { data: blocksData },
    { data: attachmentsData },
    { data: progressData },
    { data: exercisesRpc },
    { data: finalTestData },
  ] = await Promise.all([
    supabase
      .from("lesson_blocks")
      .select("*")
      .eq("lesson_id", currentLesson.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lesson_attachments")
      .select("*")
      .eq("lesson_id", currentLesson.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lesson_progress")
      .select("lesson_id, is_completed, is_bookmarked")
      .eq("user_id", profile.id)
      .eq("course_id", course.id),
    supabase.rpc("get_lesson_quick_exercises", { p_lesson_id: currentLesson.id }),
    supabase
      .from("course_final_tests")
      .select("id")
      .eq("course_id", course.id)
      .eq("is_published", true)
      .maybeSingle(),
  ]);

  // Record last_viewed_at quietly
  await supabase.from("lesson_progress").upsert(
    {
      user_id: profile.id,
      lesson_id: currentLesson.id,
      course_id: course.id,
      school_id: profile.school_id,
      last_viewed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );

  // Pre-render & sanitize all HTML + KaTeX on the server
  const preparedBlocks: PreparedLessonBlock[] = ((blocksData as LessonBlock[] | null) ?? []).map(
    (b) => {
      const p = b.payload_json || {};
      let rendered_html: string | undefined;
      if (b.block_type === "rich_text" || b.block_type === "callout_enrichment") {
        rendered_html = renderRichContentWithMath(String(p.html || ""));
      } else if (b.block_type === "python_playground" || b.block_type === "nocode_ai_lab") {
        if (typeof p.instructions_html === "string") {
          rendered_html = renderRichContentWithMath(p.instructions_html);
        }
      } else if (b.block_type === "prompt_lab") {
        if (typeof p.scenario_html === "string") {
          rendered_html = renderRichContentWithMath(p.scenario_html);
        }
      }
      return { ...b, rendered_html };
    },
  );

  const exercisesByBlockId: Record<string, SanitizedQuickExercise> = {};
  for (const ex of (exercisesRpc as SanitizedQuickExercise[] | null) ?? []) {
    const cleanOptions = { ...(ex.options_json || {}) };
    if (Array.isArray(cleanOptions.choices)) {
      cleanOptions.choices = (cleanOptions.choices as ChoiceItem[]).map((c) => ({
        ...c,
        html: renderRichContentWithMath(c.html),
      }));
    }
    if (Array.isArray(cleanOptions.statements)) {
      cleanOptions.statements = (cleanOptions.statements as ChoiceItem[]).map((s) => ({
        ...s,
        html: renderRichContentWithMath(s.html),
      }));
    }
    exercisesByBlockId[ex.block_id] = {
      ...ex,
      prompt_html: renderRichContentWithMath(ex.prompt_html),
      options_json: cleanOptions,
    };
  }

  const completedLessonIds = (progressData || [])
    .filter((p) => p.is_completed)
    .map((p) => p.lesson_id);
  const currentProgress = (progressData || []).find((p) => p.lesson_id === currentLesson.id);

  return (
    <LessonViewer
      course={course}
      modules={modules}
      lessons={lessons}
      currentLesson={currentLesson}
      blocks={preparedBlocks}
      attachments={(attachmentsData as LessonAttachment[] | null) ?? []}
      exercisesByBlockId={exercisesByBlockId}
      completedLessonIds={completedLessonIds}
      initialBookmarked={Boolean(currentProgress?.is_bookmarked)}
      hasPublishedFinalTest={Boolean(finalTestData)}
    />
  );
}
