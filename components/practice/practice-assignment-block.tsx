"use client";

import {
  savePracticeSelfCheckAction,
  submitPracticeProductAction,
} from "@/app/(student)/phase3-actions";
import { Badge, Button, Card, CardContent, Checkbox, Textarea } from "@/components/ui";
import { formatDate, formatFileSize } from "@/lib/utils";
import type {
  PracticeAssignment,
  PracticeSubmission,
  Profile,
  SubmissionStatus,
} from "@/types/database";
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  RefreshCw,
  School,
  Sparkles,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

const STATUS_META: Record<
  SubmissionStatus,
  { label: string; variant: "warning" | "destructive" | "success" }
> = {
  submitted: { label: "Chờ giáo viên chấm", variant: "warning" },
  needs_revision: { label: "Cần chỉnh sửa & nộp lại", variant: "destructive" },
  approved: { label: "Đã duyệt đạt", variant: "success" },
};

export function PracticeAssignmentBlock({
  assignment,
  renderedInstructionsHtml,
  profile,
  courseSlug,
  submissions,
  initialCheckedIds,
}: {
  assignment: PracticeAssignment;
  renderedInstructionsHtml: string;
  profile: Profile;
  courseSlug: string;
  submissions: PracticeSubmission[];
  initialCheckedIds: string[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [checkedIds, setCheckedIds] = useState<string[]>(initialCheckedIds);
  const [isPending, startTransition] = useTransition();

  const canSubmitToTeacher =
    profile.role !== "student" || (profile.student_type === "school" && Boolean(profile.class_id));
  const latestSubmission = submissions[0] || null;
  const rubric = assignment.rubric_json || [];

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = (assignment.max_file_size_mb || 25) * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`File vượt quá giới hạn tối đa ${assignment.max_file_size_mb}MB`);
      return;
    }

    setUploading(true);
    try {
      const presignRes = await fetch("/api/r2/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "student_submission",
          practiceAssignmentId: assignment.id,
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          fileSizeBytes: file.size,
        }),
      });
      const signed = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(signed.error || "Không tạo được đường dẫn tải bài lên R2");
      }

      const putRes = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Tải file sản phẩm lên Cloudflare R2 thất bại");
      }

      const submitRes = await submitPracticeProductAction({
        practiceAssignmentId: assignment.id,
        fileUrl: signed.publicUrl,
        storageKey: signed.key,
        fileName: file.name,
        fileSizeBytes: file.size,
        studentNote: note,
        courseSlug,
      });

      if (submitRes.error) {
        throw new Error(submitRes.error);
      }

      toast.success(`Đã nộp sản phẩm "${file.name}" thành công! Thầy/cô sẽ nhận xét sớm.`);
      setNote("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi nộp bài thực hành");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function toggleCriterion(id: string) {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((c) => c !== id)
      : [...checkedIds, id];
    setCheckedIds(next);
    const allChecked = rubric.length > 0 && rubric.every((r) => next.includes(r.id));
    startTransition(async () => {
      const res = await savePracticeSelfCheckAction({
        practiceAssignmentId: assignment.id,
        checkedCriteriaIds: next,
        isCompleted: allChecked,
      });
      if (res.error) toast.error(res.error);
      else if (allChecked) toast.success("Tuyệt vời! Em đã tự đối chiếu đủ 100% tiêu chí bài thực hành!");
    });
  }

  return (
    <Card className="border-info/40 bg-info/5">
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-info/15 text-info">
              <FileUp className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">{assignment.title}</h2>
              <p className="text-2xs text-muted-foreground">
                Sản phẩm thực hành · Thưởng +{assignment.xp_reward} XP khi đạt
              </p>
            </div>
          </div>
          {latestSubmission && (
            <Badge variant={STATUS_META[latestSubmission.status].variant}>
              {STATUS_META[latestSubmission.status].label}
            </Badge>
          )}
        </div>

        {renderedInstructionsHtml && (
          <div
            className="prose prose-sm max-w-none text-foreground dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: renderedInstructionsHtml }}
          />
        )}

        {/* Starter / Solution downloads */}
        {(assignment.starter_file_url || (!canSubmitToTeacher && assignment.solution_file_url)) && (
          <div className="flex flex-wrap gap-2">
            {assignment.starter_file_url && (
              <a
                href={assignment.starter_file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
              >
                <Download className="h-3.5 w-3.5 text-primary" />
                Tải file mẫu: {assignment.starter_file_name || "File khởi đầu"}
              </a>
            )}
            {!canSubmitToTeacher && assignment.solution_file_url && (
              <a
                href={assignment.solution_file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-success/40 bg-success/12 px-3 text-xs font-semibold text-success-text hover:bg-success/18 sm:h-9"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Tải bài giải đối chiếu: {assignment.solution_file_name || "Bài giải mẫu"}
              </a>
            )}
          </div>
        )}

        {/* Rubric criteria */}
        {rubric.length > 0 && (
          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-bold text-foreground">
              {canSubmitToTeacher
                ? "Tiêu chí đánh giá của giáo viên"
                : "Checklist tự kiểm tra & đối chiếu sản phẩm (dành cho học sinh tự do)"}
            </p>
            <div className="space-y-2">
              {rubric.map((crit) => (
                <div
                  key={crit.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-background p-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    {!canSubmitToTeacher ? (
                      <Checkbox
                        checked={checkedIds.includes(crit.id)}
                        disabled={isPending}
                        onChange={() => toggleCriterion(crit.id)}
                        label={
                          <span>
                            <span className="block font-semibold text-foreground">{crit.title}</span>
                            {crit.description && (
                              <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                {crit.description}
                              </span>
                            )}
                          </span>
                        }
                      />
                    ) : (
                      <>
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">{crit.title}</p>
                          {crit.description && (
                            <p className="mt-0.5 text-muted-foreground">{crit.description}</p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  <Badge variant="outline" className="shrink-0 text-2xs">
                    {crit.points} điểm
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Branch: School Student Upload vs External Student Guidance */}
        {canSubmitToTeacher ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            {latestSubmission && (
              <div className="space-y-2 rounded-lg border border-border bg-background p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Bài nộp gần nhất (Phiên bản #{latestSubmission.version_number}):{" "}
                    <a
                      href={latestSubmission.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {latestSubmission.file_name}
                    </a>
                  </span>
                  <span className="text-2xs text-muted-foreground">
                    {formatFileSize(latestSubmission.file_size_bytes)} ·{" "}
                    {formatDate(latestSubmission.created_at, true)}
                  </span>
                </div>

                {latestSubmission.teacher_score !== null && (
                  <p className="flex items-center gap-1.5 font-semibold tabular-nums text-success-text">
                    <Award className="h-4 w-4" aria-hidden="true" />
                    Điểm giáo viên chấm: {latestSubmission.teacher_score}/10
                  </p>
                )}

                {latestSubmission.teacher_feedback && (
                  <div className="rounded-md border border-primary/20 bg-primary/5 p-2.5 text-foreground">
                    <p className="text-2xs font-semibold text-primary">Nhận xét của thầy/cô:</p>
                    <p className="mt-0.5 whitespace-pre-wrap">{latestSubmission.teacher_feedback}</p>
                  </div>
                )}

                {latestSubmission.is_showcased && (
                  <p className="flex items-center gap-1.5 font-semibold text-warning-text">
                    <Sparkles className="h-4 w-4 text-warning" aria-hidden="true" />
                    Sản phẩm của em đã được giáo viên chọn trưng bày tại Góc Sản phẩm tiêu biểu!
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <Textarea
                label={
                  latestSubmission
                    ? "Ghi chú khi nộp phiên bản mới (tùy chọn)"
                    : "Ghi chú gửi thầy/cô (tùy chọn)"
                }
                rows={2}
                placeholder="Ví dụ: Em đã hoàn thiện bảng điểm và chèn biểu đồ theo yêu cầu..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-2xs text-muted-foreground">
                  Chấp nhận: {assignment.allowed_extensions.join(", ")} (tối đa{" "}
                  {assignment.max_file_size_mb}MB)
                </span>
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={assignment.allowed_extensions.join(",")}
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <Button
                    type="button"
                    size="sm"
                    isLoading={uploading}
                    onClick={() => fileRef.current?.click()}
                  >
                    {latestSubmission ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        Nộp lại phiên bản mới
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        Chọn file & Nộp bài
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {submissions.length > 1 && (
              <div className="border-t border-border pt-2.5">
                <p className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Lịch sử các phiên bản đã nộp ({submissions.length})
                </p>
                <div className="space-y-1">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 text-2xs text-muted-foreground"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          v{sub.version_number}: {sub.file_name}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {STATUS_META[sub.status].label}
                        {sub.teacher_score !== null ? ` (${sub.teacher_score}/10)` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <School className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">
                  Em đang ở chế độ Học sinh tự do (tự đối chiếu theo checklist & bài giải mẫu)
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Nếu em là học sinh lớp thầy/cô phụ trách, hãy nhập Mã lớp ở trang Hồ sơ để mở
                  quyền nộp file chấm điểm.
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 font-semibold text-primary hover:bg-primary/10"
            >
              Nhập Mã lớp →
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
