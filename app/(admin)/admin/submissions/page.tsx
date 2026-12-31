import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SchoolClass } from "@/types/database";
import type { Metadata } from "next";
import { SubmissionsQueue, type AdminSubmissionRow } from "./submissions-queue";

export const metadata: Metadata = {
  title: "Chấm bài thực hành",
};

export default async function AdminSubmissionsPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [{ data: submissionsData }, { data: classesData }] = await Promise.all([
    supabase
      .from("practice_submissions")
      .select(
        `
        id, version_number, file_url, file_name, file_size_bytes, student_note,
        status, teacher_score, teacher_feedback, is_showcased, showcase_note, created_at, graded_at,
        class_id_snapshot,
        student:profiles!practice_submissions_student_id_fkey(full_name, username, student_code),
        class:classes(id, name, grade_level),
        assignment:practice_assignments(id, title, xp_reward, lesson:lessons(title, course:courses(title)))
      `,
      )
      .eq("school_id", staff.school_id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("classes")
      .select("*")
      .eq("school_id", staff.school_id)
      .eq("is_active", true)
      .order("grade_level", { ascending: true }),
  ]);

  const rows: AdminSubmissionRow[] = (submissionsData || []).map((r) => {
    const st = (Array.isArray(r.student) ? r.student[0] : r.student) as {
      full_name?: string;
      username?: string;
      student_code?: string | null;
    } | null;
    const cls = (Array.isArray(r.class) ? r.class[0] : r.class) as {
      id?: string;
      name?: string;
    } | null;
    const pa = (Array.isArray(r.assignment) ? r.assignment[0] : r.assignment) as {
      id?: string;
      title?: string;
      lesson?: { title?: string; course?: { title?: string } | Array<{ title?: string }> } | Array<{ title?: string; course?: { title?: string } }>;
    } | null;
    const lessonObj = pa?.lesson ? (Array.isArray(pa.lesson) ? pa.lesson[0] : pa.lesson) : null;
    const courseObj = lessonObj?.course
      ? Array.isArray(lessonObj.course)
        ? lessonObj.course[0]
        : lessonObj.course
      : null;

    return {
      id: r.id,
      version_number: r.version_number,
      file_url: r.file_url,
      file_name: r.file_name,
      file_size_bytes: Number(r.file_size_bytes || 0),
      student_note: r.student_note,
      status: r.status as AdminSubmissionRow["status"],
      teacher_score: r.teacher_score !== null ? Number(r.teacher_score) : null,
      teacher_feedback: r.teacher_feedback,
      is_showcased: Boolean(r.is_showcased),
      showcase_note: r.showcase_note,
      created_at: r.created_at,
      class_id: r.class_id_snapshot || cls?.id || null,
      class_name: cls?.name || "—",
      student_name: st?.full_name || "Học sinh",
      student_username: st?.username || "",
      assignment_title: pa?.title || "Bài thực hành",
      course_title: (courseObj as { title?: string } | null)?.title || "",
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hàng đợi Chấm bài thực hành"
        description="Tải sản phẩm Word, Excel, PowerPoint, Python của học sinh lớp phụ trách, ghi điểm, góp ý yêu cầu nộp lại hoặc ghim lên Góc Sản phẩm tiêu biểu."
      />
      <SubmissionsQueue
        rows={rows}
        classes={(classesData as SchoolClass[] | null) ?? []}
      />
    </div>
  );
}
