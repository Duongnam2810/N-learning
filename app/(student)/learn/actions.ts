"use server";

import { renderRichContentWithMath } from "@/lib/sanitize";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChoiceItem,
  FinalTestSnapshotQuestion,
  TestReviewResponse,
} from "@/types/database";
import { revalidatePath } from "next/cache";

function sanitizeQuestionOptions(optionsJson: Record<string, unknown>): Record<string, unknown> {
  const next = { ...optionsJson };
  if (Array.isArray(next.choices)) {
    next.choices = (next.choices as ChoiceItem[]).map((c) => ({
      ...c,
      html: renderRichContentWithMath(c.html),
    }));
  }
  if (Array.isArray(next.statements)) {
    next.statements = (next.statements as ChoiceItem[]).map((s) => ({
      ...s,
      html: renderRichContentWithMath(s.html),
    }));
  }
  return next;
}

export async function checkQuickExerciseAction(
  blockId: string,
  answer: Record<string, unknown>,
) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("check_quick_exercise", {
    p_block_id: blockId,
    p_answer: answer,
  });

  if (error) {
    return { error: error.message || "Không thể chấm bài tập. Vui lòng thử lại." };
  }

  const result = data as {
    is_correct: boolean;
    score_ratio: number;
    explanation_html: string | null;
    attempts: number;
    lesson_auto_completed?: boolean;
  };

  return {
    data: {
      ...result,
      explanation_html: result.explanation_html
        ? renderRichContentWithMath(result.explanation_html)
        : null,
    },
  };
}

export async function completeLessonAction(lessonId: string, courseSlug: string) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson_id: lessonId,
  });

  if (error) {
    return { error: error.message || "Không thể đánh dấu hoàn thành bài học." };
  }

  revalidatePath(`/learn/${courseSlug}`);
  revalidatePath(`/courses/${courseSlug}`);
  revalidatePath("/dashboard");

  return {
    data: data as { completed: boolean; message?: string; xp_awarded?: number },
  };
}

export async function toggleBookmarkAction(
  lessonId: string,
  courseId: string,
  nextBookmarked: boolean,
) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: profile.id,
      lesson_id: lessonId,
      course_id: courseId,
      school_id: profile.school_id,
      is_bookmarked: nextBookmarked,
      last_viewed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function startFinalTestAction(courseId: string) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("start_final_test", {
    p_course_id: courseId,
  });

  if (error) {
    return { error: error.message || "Không thể bắt đầu Bài Test cuối khóa." };
  }

  const raw = data as {
    attempt_id: string;
    attempt_number: number;
    test_title: string;
    pass_percent: number;
    time_limit_minutes: number | null;
    started_at: string;
    questions: FinalTestSnapshotQuestion[];
    answers: Record<string, Record<string, unknown>>;
  };

  return {
    data: {
      ...raw,
      questions: (raw.questions || []).map((q) => ({
        ...q,
        prompt_html: renderRichContentWithMath(q.prompt_html),
        options_json: sanitizeQuestionOptions(q.options_json || {}),
      })),
    },
  };
}

export async function saveFinalTestDraftAction(
  attemptId: string,
  answers: Record<string, Record<string, unknown>>,
) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("test_attempts")
    .update({ answers_json: answers })
    .eq("id", attemptId)
    .eq("student_id", profile.id)
    .eq("status", "in_progress");

  if (error) return { error: error.message };
  return { ok: true };
}

export async function submitFinalTestAction(
  attemptId: string,
  answers: Record<string, Record<string, unknown>>,
  courseSlug: string,
) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("submit_final_test", {
    p_attempt_id: attemptId,
    p_answers: answers,
  });

  if (error) {
    return { error: error.message || "Không thể nộp Bài Test cuối khóa." };
  }

  const review = sanitizeReview(data as TestReviewResponse);
  revalidatePath(`/learn/${courseSlug}/test`);
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { data: review };
}

export async function getTestReviewAction(attemptId: string) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("get_test_review", {
    p_attempt_id: attemptId,
  });

  if (error) return { error: error.message };
  return { data: sanitizeReview(data as TestReviewResponse) };
}

function sanitizeReview(raw: TestReviewResponse): TestReviewResponse {
  return {
    ...raw,
    items: (raw.items || []).map((it) => ({
      ...it,
      prompt_html: renderRichContentWithMath(it.prompt_html),
      options_json: sanitizeQuestionOptions(it.options_json || {}),
      explanation_html: it.explanation_html
        ? renderRichContentWithMath(it.explanation_html)
        : null,
    })),
  };
}

export async function joinClassByCodeAction(joinCode: string) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("join_class_by_code", {
    p_join_code: joinCode,
  });

  if (error) {
    return { error: error.message || "Mã lớp không hợp lệ." };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return {
    data: data as { joined: boolean; class_id: string; class_name: string; grade_level: number },
  };
}

export async function markNotificationReadAction(notificationId: string) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  await supabase
    .from("user_notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", profile.id);

  revalidatePath("/notifications");
  return { ok: true };
}

export async function markAllNotificationsReadAction() {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  await supabase
    .from("user_notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .eq("is_read", false);

  revalidatePath("/notifications");
  return { ok: true };
}
