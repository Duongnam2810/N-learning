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
  LessonCommentItem,
  PracticeAssignment,
  PracticeSubmission,
  SanitizedQuickExercise,
  TitleColorToken,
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
    { data: practiceData },
    { data: commentsData },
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
    supabase
      .from("practice_assignments")
      .select("*")
      .eq("lesson_id", currentLesson.id),
    supabase
      .from("lesson_comments")
      .select(
        `
        id, lesson_id, user_id, parent_id, content, is_pinned, is_hidden, created_at,
        author:profiles!lesson_comments_user_id_fkey(
          full_name, role,
          gam:student_gamification(equipped_title:titles(name, color_token))
        )
      `,
      )
      .eq("lesson_id", currentLesson.id)
      .order("created_at", { ascending: true })
      .limit(100),
  ]);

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

  const practiceAssignments = (practiceData as PracticeAssignment[] | null) ?? [];
  const paIds = practiceAssignments.map((pa) => pa.id);
  const practiceAssignmentsById: Record<
    string,
    { assignment: PracticeAssignment; renderedInstructionsHtml: string }
  > = {};
  for (const pa of practiceAssignments) {
    practiceAssignmentsById[pa.id] = {
      assignment: pa,
      renderedInstructionsHtml: renderRichContentWithMath(pa.instructions_html),
    };
  }

  const submissionsByAssignmentId: Record<string, PracticeSubmission[]> = {};
  const selfChecksByAssignmentId: Record<string, string[]> = {};
  if (paIds.length > 0) {
    const [{ data: mySubs }, { data: myChecks }] = await Promise.all([
      supabase
        .from("practice_submissions")
        .select("*")
        .eq("student_id", profile.id)
        .in("practice_assignment_id", paIds)
        .order("version_number", { ascending: false }),
      supabase
        .from("practice_self_checks")
        .select("practice_assignment_id, checked_criteria_ids")
        .eq("user_id", profile.id)
        .in("practice_assignment_id", paIds),
    ]);
    for (const sub of (mySubs as PracticeSubmission[] | null) ?? []) {
      submissionsByAssignmentId[sub.practice_assignment_id] = [
        ...(submissionsByAssignmentId[sub.practice_assignment_id] || []),
        sub,
      ];
    }
    for (const chk of myChecks || []) {
      selfChecksByAssignmentId[chk.practice_assignment_id] =
        (chk.checked_criteria_ids as string[]) || [];
    }
  }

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

  const comments: LessonCommentItem[] = (commentsData || []).map((c) => {
    const authorRaw = (Array.isArray(c.author) ? c.author[0] : c.author) as {
      full_name?: string;
      role?: "student" | "teacher" | "admin";
      gam?:
        | { equipped_title?: { name?: string; color_token?: TitleColorToken } | Array<{ name?: string; color_token?: TitleColorToken }> }
        | Array<{ equipped_title?: { name?: string; color_token?: TitleColorToken } | Array<{ name?: string; color_token?: TitleColorToken }> }>;
    } | null;
    const gamObj = authorRaw?.gam
      ? Array.isArray(authorRaw.gam)
        ? authorRaw.gam[0]
        : authorRaw.gam
      : null;
    const titleObj = gamObj?.equipped_title
      ? Array.isArray(gamObj.equipped_title)
        ? gamObj.equipped_title[0]
        : gamObj.equipped_title
      : null;

    return {
      id: c.id,
      lesson_id: c.lesson_id,
      user_id: c.user_id,
      parent_id: c.parent_id,
      content: c.content,
      is_pinned: Boolean(c.is_pinned),
      is_hidden: Boolean(c.is_hidden),
      created_at: c.created_at,
      author_name: authorRaw?.full_name || "Thành viên",
      author_role: authorRaw?.role || "student",
      author_title_name: titleObj?.name ?? null,
      author_title_color: titleObj?.color_token ?? null,
    };
  });

  const completedLessonIds = (progressData || [])
    .filter((p) => p.is_completed)
    .map((p) => p.lesson_id);
  const currentProgress = (progressData || []).find((p) => p.lesson_id === currentLesson.id);

  return (
    <LessonViewer
      profile={profile}
      course={course}
      modules={modules}
      lessons={lessons}
      currentLesson={currentLesson}
      blocks={preparedBlocks}
      attachments={(attachmentsData as LessonAttachment[] | null) ?? []}
      exercisesByBlockId={exercisesByBlockId}
      practiceAssignmentsById={practiceAssignmentsById}
      submissionsByAssignmentId={submissionsByAssignmentId}
      selfChecksByAssignmentId={selfChecksByAssignmentId}
      comments={comments}
      completedLessonIds={completedLessonIds}
      initialBookmarked={Boolean(currentProgress?.is_bookmarked)}
      hasPublishedFinalTest={Boolean(finalTestData)}
    />
  );
}
