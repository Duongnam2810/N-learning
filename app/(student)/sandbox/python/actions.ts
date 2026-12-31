"use server";

import { renderRichContentWithMath } from "@/lib/sanitize";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PythonExercisePayload, PythonSandboxMode } from "@/types/database";
import { revalidatePath } from "next/cache";

export async function getPythonExerciseAction(questionId: string) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("get_python_exercise", {
    p_question_id: questionId,
  });

  if (error) {
    return { error: error.message || "Không thể tải bài tập Python" };
  }

  const raw = data as PythonExercisePayload;
  return {
    data: {
      ...raw,
      prompt_html: renderRichContentWithMath(raw.prompt_html),
      explanation_html: raw.explanation_html
        ? renderRichContentWithMath(raw.explanation_html)
        : null,
    },
  };
}

export async function recordPythonSubmissionAction(payload: {
  questionId: string;
  sourceCode: string;
  passedTests: number;
  totalTests: number;
  executionTimeMs: number;
  blockId?: string | null;
  courseSlug?: string;
}) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("record_python_submission", {
    p_question_id: payload.questionId,
    p_source_code: payload.sourceCode,
    p_passed_tests: payload.passedTests,
    p_total_tests: payload.totalTests,
    p_execution_time_ms: payload.executionTimeMs,
    p_block_id: payload.blockId || null,
  });

  if (error) {
    return { error: error.message || "Không thể lưu kết quả chấm bài Python" };
  }

  if (payload.courseSlug) {
    revalidatePath(`/learn/${payload.courseSlug}`);
  }
  revalidatePath("/dashboard");

  const result = data as {
    is_all_passed: boolean;
    ever_passed: boolean;
    passed_tests: number;
    total_tests: number;
    attempts_count: number;
    lesson_auto_completed: boolean;
    reference_solution: string | null;
    explanation_html: string | null;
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

export async function savePythonSnippetAction(payload: {
  id?: string;
  title: string;
  mode: PythonSandboxMode;
  source_code: string;
  stdin_text: string;
}) {
  const profile = await requireLearnerOrStaff();
  const title = payload.title.trim();
  if (!title) return { error: "Vui lòng nhập tên chương trình" };

  const supabase = await createSupabaseServerClient();
  if (payload.id) {
    const { data, error } = await supabase
      .from("python_saved_snippets")
      .update({
        title,
        mode: payload.mode,
        source_code: payload.source_code,
        stdin_text: payload.stdin_text,
      })
      .eq("id", payload.id)
      .eq("user_id", profile.id)
      .select("*")
      .single();
    if (error) return { error: error.message };
    revalidatePath("/sandbox/python");
    return { data };
  }

  const { data, error } = await supabase
    .from("python_saved_snippets")
    .insert({
      school_id: profile.school_id,
      user_id: profile.id,
      title,
      mode: payload.mode,
      source_code: payload.source_code,
      stdin_text: payload.stdin_text,
    })
    .select("*")
    .single();

  if (error) return { error: error.message };
  revalidatePath("/sandbox/python");
  return { data };
}

export async function deletePythonSnippetAction(snippetId: string) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("python_saved_snippets")
    .delete()
    .eq("id", snippetId)
    .eq("user_id", profile.id);

  if (error) return { error: error.message };
  revalidatePath("/sandbox/python");
  return { ok: true };
}
