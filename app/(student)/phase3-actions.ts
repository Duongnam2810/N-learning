"use server";

import { requireLearnerOrStaff, requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SubmissionStatus } from "@/types/database";
import { revalidatePath } from "next/cache";

export async function submitPracticeProductAction(payload: {
  practiceAssignmentId: string;
  fileUrl: string;
  storageKey: string;
  fileName: string;
  fileSizeBytes: number;
  studentNote?: string;
  courseSlug?: string;
}) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("submit_practice_product", {
    p_practice_assignment_id: payload.practiceAssignmentId,
    p_file_url: payload.fileUrl,
    p_storage_key: payload.storageKey,
    p_file_name: payload.fileName,
    p_file_size_bytes: payload.fileSizeBytes,
    p_student_note: payload.studentNote || null,
  });

  if (error) {
    return { error: error.message || "Không thể nộp bài thực hành." };
  }

  if (payload.courseSlug) revalidatePath(`/learn/${payload.courseSlug}`);
  revalidatePath("/profile");
  revalidatePath("/admin/submissions");
  return { data };
}

export async function savePracticeSelfCheckAction(payload: {
  practiceAssignmentId: string;
  checkedCriteriaIds: string[];
  isCompleted: boolean;
}) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("practice_self_checks").upsert(
    {
      user_id: profile.id,
      practice_assignment_id: payload.practiceAssignmentId,
      school_id: profile.school_id,
      checked_criteria_ids: payload.checkedCriteriaIds,
      is_completed: payload.isCompleted,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,practice_assignment_id" },
  );

  if (error) return { error: error.message };
  return { ok: true };
}

export async function gradePracticeSubmissionAction(payload: {
  submissionId: string;
  status: SubmissionStatus;
  score: number | null;
  feedback: string;
  isShowcased: boolean;
  showcaseNote?: string;
}) {
  await requireStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("grade_practice_submission", {
    p_submission_id: payload.submissionId,
    p_status: payload.status,
    p_score: payload.score,
    p_feedback: payload.feedback,
    p_is_showcased: payload.isShowcased,
    p_showcase_note: payload.showcaseNote || null,
  });

  if (error) return { error: error.message || "Không thể lưu điểm chấm bài." };
  revalidatePath("/admin/submissions");
  revalidatePath("/showcase");
  revalidatePath("/profile");
  return { data };
}

export async function equipTitleAction(titleId: string | null) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("equip_title", {
    p_title_id: titleId,
  });

  if (error) return { error: error.message || "Không thể đổi danh hiệu." };
  revalidatePath("/profile");
  revalidatePath("/leaderboard");
  revalidatePath("/dashboard");
  return { data };
}

export async function postLessonCommentAction(payload: {
  lessonId: string;
  courseSlug: string;
  lessonSlug: string;
  content: string;
  parentId?: string | null;
}) {
  const profile = await requireLearnerOrStaff();
  const trimmed = payload.content.trim();
  if (trimmed.length < 2 || trimmed.length > 2000) {
    return { error: "Nội dung bình luận từ 2 đến 2000 ký tự." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("lesson_comments").insert({
    school_id: profile.school_id,
    lesson_id: payload.lessonId,
    user_id: profile.id,
    parent_id: payload.parentId || null,
    content: trimmed,
  });

  if (error) return { error: error.message };
  revalidatePath(`/learn/${payload.courseSlug}/${payload.lessonSlug}`);
  return { ok: true };
}

export async function moderateLessonCommentAction(payload: {
  commentId: string;
  courseSlug: string;
  lessonSlug: string;
  isPinned?: boolean;
  isHidden?: boolean;
}) {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();

  const updates: Record<string, unknown> = { moderated_by: staff.id };
  if (payload.isPinned !== undefined) updates.is_pinned = payload.isPinned;
  if (payload.isHidden !== undefined) updates.is_hidden = payload.isHidden;

  const { error } = await supabase
    .from("lesson_comments")
    .update(updates)
    .eq("id", payload.commentId)
    .eq("school_id", staff.school_id);

  if (error) return { error: error.message };
  revalidatePath(`/learn/${payload.courseSlug}/${payload.lessonSlug}`);
  return { ok: true };
}

export async function deleteOwnLessonCommentAction(payload: {
  commentId: string;
  courseSlug: string;
  lessonSlug: string;
}) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const query = supabase.from("lesson_comments").delete().eq("id", payload.commentId);
  if (profile.role === "student") {
    query.eq("user_id", profile.id);
  }
  const { error } = await query;

  if (error) return { error: error.message };
  revalidatePath(`/learn/${payload.courseSlug}/${payload.lessonSlug}`);
  return { ok: true };
}
