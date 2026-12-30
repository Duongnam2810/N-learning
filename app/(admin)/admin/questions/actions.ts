"use server";

import { questionPayloadSchema } from "@/lib/schemas/lms";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CoursePillar, QuestionDifficulty, QuestionType } from "@/types/database";
import { revalidatePath } from "next/cache";

export async function saveQuestionAction(payload: {
  id?: string;
  pillar: CoursePillar;
  grade_level: number | null;
  question_type: QuestionType;
  difficulty: QuestionDifficulty;
  prompt_html: string;
  options_json: Record<string, unknown>;
  answer_key_json: Record<string, unknown>;
  explanation_html?: string;
  tags: string[];
}) {
  const staff = await requireStaff();

  if (payload.question_type === "python_practice") {
    return { error: "Dạng lập trình Python tự chấm sẽ mở đầy đủ ở Giai đoạn 2." };
  }

  const parsed = questionPayloadSchema.safeParse({
    question_type: payload.question_type,
    options_json: payload.options_json,
    answer_key_json: payload.answer_key_json,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Cấu trúc đáp án/lựa chọn chưa hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const row = {
    pillar: payload.pillar,
    grade_level: payload.grade_level,
    question_type: payload.question_type,
    difficulty: payload.difficulty,
    prompt_html: payload.prompt_html,
    options_json: parsed.data.options_json,
    answer_key_json: parsed.data.answer_key_json,
    explanation_html: payload.explanation_html?.trim() || null,
    tags: payload.tags,
  };

  if (payload.id) {
    const { error } = await supabase
      .from("questions")
      .update(row)
      .eq("id", payload.id)
      .eq("school_id", staff.school_id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("questions").insert({
      ...row,
      school_id: staff.school_id,
      created_by: staff.id,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/questions");
  return { ok: true };
}

export async function archiveQuestionAction(questionId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("questions")
    .update({ is_archived: true })
    .eq("id", questionId)
    .eq("school_id", staff.school_id);

  if (error) return { error: error.message };
  revalidatePath("/admin/questions");
  return { ok: true };
}
