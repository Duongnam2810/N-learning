"use server";

import type { UploadedAttachment } from "@/components/lessons/file-uploader";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type { LessonBlockType, LessonCompletionRule, TfScoringMode } from "@/types/database";
import { revalidatePath } from "next/cache";

export async function saveModuleAction(payload: {
  id?: string;
  course_id: string;
  title: string;
  description?: string;
  sort_order: number;
  is_published: boolean;
}) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  if (payload.id) {
    const { error } = await supabase
      .from("course_modules")
      .update({
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        sort_order: payload.sort_order,
        is_published: payload.is_published,
      })
      .eq("id", payload.id)
      .eq("school_id", staff.school_id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("course_modules").insert({
      school_id: staff.school_id,
      course_id: payload.course_id,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      sort_order: payload.sort_order,
      is_published: payload.is_published,
    });
    if (error) return { error: error.message };
  }

  revalidatePath(`/admin/courses/${payload.course_id}`);
  revalidatePath("/courses");
  return { ok: true };
}

export async function deleteModuleAction(moduleId: string, courseId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("course_modules")
    .delete()
    .eq("id", moduleId)
    .eq("school_id", staff.school_id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export async function saveLessonAction(payload: {
  id?: string;
  course_id: string;
  module_id: string;
  title: string;
  slug?: string;
  summary?: string;
  estimated_minutes: number;
  has_enrichment: boolean;
  completion_rule: LessonCompletionRule;
  xp_reward: number;
  sort_order: number;
  is_published: boolean;
  attachments?: UploadedAttachment[];
}) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const slug = slugify(payload.slug?.trim() || payload.title) || `lesson-${Date.now()}`;

  let lessonId = payload.id;

  if (lessonId) {
    const { error } = await supabase
      .from("lessons")
      .update({
        module_id: payload.module_id,
        title: payload.title.trim(),
        slug,
        summary: payload.summary?.trim() || null,
        estimated_minutes: payload.estimated_minutes,
        has_enrichment: payload.has_enrichment,
        completion_rule: payload.completion_rule,
        xp_reward: payload.xp_reward,
        sort_order: payload.sort_order,
        is_published: payload.is_published,
      })
      .eq("id", lessonId)
      .eq("school_id", staff.school_id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase
      .from("lessons")
      .insert({
        school_id: staff.school_id,
        course_id: payload.course_id,
        module_id: payload.module_id,
        title: payload.title.trim(),
        slug,
        summary: payload.summary?.trim() || null,
        estimated_minutes: payload.estimated_minutes,
        has_enrichment: payload.has_enrichment,
        completion_rule: payload.completion_rule,
        xp_reward: payload.xp_reward,
        sort_order: payload.sort_order,
        is_published: payload.is_published,
        created_by: staff.id,
      })
      .select("id")
      .single();

    if (error || !data) return { error: error?.message || "Không thể tạo bài học" };
    lessonId = data.id;
  }

  if (payload.attachments && lessonId) {
    await supabase
      .from("lesson_attachments")
      .delete()
      .eq("lesson_id", lessonId)
      .eq("school_id", staff.school_id);

    if (payload.attachments.length > 0) {
      const { error: attErr } = await supabase.from("lesson_attachments").insert(
        payload.attachments.map((att, idx) => ({
          school_id: staff.school_id,
          lesson_id: lessonId,
          attachment_role: att.attachment_role || "reference",
          title: att.title,
          file_url: att.file_url,
          storage_key: att.storage_key,
          mime_type: att.mime_type || "application/octet-stream",
          file_size_bytes: att.file_size_bytes || 0,
          sort_order: idx + 1,
        })),
      );
      if (attErr) return { error: attErr.message };
    }
  }

  revalidatePath(`/admin/courses/${payload.course_id}`);
  revalidatePath("/courses");
  return { ok: true, lessonId };
}

export async function deleteLessonAction(lessonId: string, courseId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("lessons")
    .delete()
    .eq("id", lessonId)
    .eq("school_id", staff.school_id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export async function saveLessonBlockAction(payload: {
  id?: string;
  course_id: string;
  lesson_id: string;
  block_type: LessonBlockType;
  title?: string;
  payload_json: Record<string, unknown>;
  question_id?: string | null;
  sort_order: number;
}) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  let finalPayload = payload.payload_json;

  // Auto-create / update practice_assignments record when authoring a practice_assignment block
  if (payload.block_type === "practice_assignment") {
    const existingPaId =
      typeof payload.payload_json.practice_assignment_id === "string" &&
      payload.payload_json.practice_assignment_id
        ? payload.payload_json.practice_assignment_id
        : undefined;
    const instructionsHtml = String(
      payload.payload_json.instructions_html || payload.payload_json.note || "",
    );
    const rubric = Array.isArray(payload.payload_json.rubric_json)
      ? payload.payload_json.rubric_json
      : [];
    const starterUrl =
      typeof payload.payload_json.starter_file_url === "string"
        ? payload.payload_json.starter_file_url || null
        : null;
    const solutionUrl =
      typeof payload.payload_json.solution_file_url === "string"
        ? payload.payload_json.solution_file_url || null
        : null;

    if (existingPaId) {
      await supabase
        .from("practice_assignments")
        .update({
          title: payload.title?.trim() || "Bài tập thực hành",
          instructions_html: instructionsHtml,
          starter_file_url: starterUrl,
          solution_file_url: solutionUrl,
          rubric_json: rubric,
        })
        .eq("id", existingPaId)
        .eq("school_id", staff.school_id);
      finalPayload = { practice_assignment_id: existingPaId };
    } else {
      const { data: paRow, error: paErr } = await supabase
        .from("practice_assignments")
        .insert({
          school_id: staff.school_id,
          lesson_id: payload.lesson_id,
          title: payload.title?.trim() || "Bài tập thực hành",
          instructions_html: instructionsHtml,
          starter_file_url: starterUrl,
          solution_file_url: solutionUrl,
          rubric_json: rubric,
          created_by: staff.id,
        })
        .select("id")
        .single();
      if (paErr || !paRow) {
        return { error: paErr?.message || "Không thể tạo bài thực hành" };
      }
      finalPayload = { practice_assignment_id: paRow.id };
    }
  }

  if (payload.id) {
    const { error } = await supabase
      .from("lesson_blocks")
      .update({
        block_type: payload.block_type,
        title: payload.title?.trim() || null,
        payload_json: finalPayload,
        question_id: payload.question_id || null,
        sort_order: payload.sort_order,
      })
      .eq("id", payload.id)
      .eq("school_id", staff.school_id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("lesson_blocks").insert({
      school_id: staff.school_id,
      lesson_id: payload.lesson_id,
      block_type: payload.block_type,
      title: payload.title?.trim() || null,
      payload_json: finalPayload,
      question_id: payload.question_id || null,
      sort_order: payload.sort_order,
    });
    if (error) return { error: error.message };
  }

  revalidatePath(`/admin/courses/${payload.course_id}`);
  return { ok: true };
}

export async function reorderLessonBlocksAction(
  courseId: string,
  orderedIds: string[],
) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("lesson_blocks")
        .update({ sort_order: index + 1 })
        .eq("id", id)
        .eq("school_id", staff.school_id),
    ),
  );

  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export async function deleteLessonBlockAction(blockId: string, courseId: string) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("lesson_blocks")
    .delete()
    .eq("id", blockId)
    .eq("school_id", staff.school_id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export async function saveFinalTestAction(payload: {
  course_id: string;
  title: string;
  description?: string;
  pass_percent: number;
  time_limit_minutes: number | null;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  tf_scoring_mode: TfScoringMode;
  xp_reward: number;
  is_published: boolean;
  questions: Array<{ question_id: string; points: number }>;
}) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  const { data: testRow, error: testErr } = await supabase
    .from("course_final_tests")
    .upsert(
      {
        school_id: staff.school_id,
        course_id: payload.course_id,
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        pass_percent: payload.pass_percent,
        time_limit_minutes: payload.time_limit_minutes,
        shuffle_questions: payload.shuffle_questions,
        shuffle_options: payload.shuffle_options,
        tf_scoring_mode: payload.tf_scoring_mode,
        xp_reward: payload.xp_reward,
        is_published: payload.is_published,
      },
      { onConflict: "course_id" },
    )
    .select("id")
    .single();

  if (testErr || !testRow) {
    return { error: testErr?.message || "Không thể lưu Bài Test cuối khóa" };
  }

  await supabase.from("final_test_questions").delete().eq("test_id", testRow.id);

  if (payload.questions.length > 0) {
    const { error: qErr } = await supabase.from("final_test_questions").insert(
      payload.questions.map((q, idx) => ({
        test_id: testRow.id,
        question_id: q.question_id,
        points: q.points,
        sort_order: idx + 1,
      })),
    );
    if (qErr) return { error: qErr.message };
  }

  revalidatePath(`/admin/courses/${payload.course_id}`);
  return { ok: true };
}
