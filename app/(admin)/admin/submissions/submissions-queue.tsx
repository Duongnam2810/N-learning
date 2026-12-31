"use client";

import { gradePracticeSubmissionAction } from "@/app/(student)/phase3-actions";
import { Badge, Button, Card, CardContent, Checkbox, EmptyState, Input, Select, Textarea } from "@/components/ui";
import { formatDate, formatFileSize } from "@/lib/utils";
import type { SchoolClass, SubmissionStatus } from "@/types/database";
import { CheckCircle2, Download, FileCheck2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

export interface AdminSubmissionRow {
  id: string;
  version_number: number;
  file_url: string;
  file_name: string;
  file_size_bytes: number;
  student_note: string | null;
  status: SubmissionStatus;
  teacher_score: number | null;
  teacher_feedback: string | null;
  is_showcased: boolean;
  showcase_note: string | null;
  created_at: string;
  class_id: string | null;
  class_name: string;
  student_name: string;
  student_username: string;
  assignment_title: string;
  course_title: string;
}

const STATUS_BADGE: Record<
  SubmissionStatus,
  { label: string; variant: "warning" | "destructive" | "success" }
> = {
  submitted: { label: "Chờ chấm", variant: "warning" },
  needs_revision: { label: "Yêu cầu sửa", variant: "destructive" },
  approved: { label: "Đã duyệt đạt", variant: "success" },
};

export function SubmissionsQueue({
  rows,
  classes,
}: {
  rows: AdminSubmissionRow[];
  classes: SchoolClass[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [activeId, setActiveId] = useState<string | null>(rows[0]?.id || null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (classFilter !== "all" && r.class_id !== classFilter) return false;
      return true;
    });
  }, [rows, statusFilter, classFilter]);

  const active = filtered.find((r) => r.id === activeId) || filtered[0] || null;

  const [score, setScore] = useState(
    active?.teacher_score !== null && active?.teacher_score !== undefined
      ? String(active.teacher_score)
      : "9",
  );
  const [status, setStatus] = useState<SubmissionStatus>(active?.status || "approved");
  const [feedback, setFeedback] = useState(active?.teacher_feedback || "");
  const [isShowcased, setIsShowcased] = useState(Boolean(active?.is_showcased));
  const [showcaseNote, setShowcaseNote] = useState(active?.showcase_note || "");

  function selectRow(row: AdminSubmissionRow) {
    setActiveId(row.id);
    setScore(row.teacher_score !== null ? String(row.teacher_score) : "9");
    setStatus(row.status === "submitted" ? "approved" : row.status);
    setFeedback(row.teacher_feedback || "");
    setIsShowcased(row.is_showcased);
    setShowcaseNote(row.showcase_note || "");
  }

  function handleSaveGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!active) return;
    const numericScore = score.trim() === "" ? null : Number(score);
    if (numericScore !== null && (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 10)) {
      toast.error("Điểm phải nằm trong khoảng 0 đến 10");
      return;
    }

    startTransition(async () => {
      const res = await gradePracticeSubmissionAction({
        submissionId: active.id,
        status,
        score: numericScore,
        feedback,
        isShowcased: status === "approved" && isShowcased,
        showcaseNote,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Đã lưu kết quả chấm bài & gửi thông báo cho học sinh!");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
        <Select
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          containerClassName="w-full sm:w-48"
          options={[
            { value: "all", label: `Tất cả (${rows.length})` },
            { value: "submitted", label: "Chờ chấm" },
            { value: "needs_revision", label: "Cần sửa & nộp lại" },
            { value: "approved", label: "Đã duyệt đạt" },
          ]}
        />
        <Select
          label="Lớp học"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          containerClassName="w-full sm:w-48"
        >
          <option value="all">Tất cả lớp</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Lớp {c.name}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<FileCheck2 className="h-6 w-6" />}
              title="Chưa có bài nộp nào trong bộ lọc này"
              description="Khi học sinh trong lớp nộp sản phẩm Word/Excel/PowerPoint/Python, bài sẽ xuất hiện ở đây."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Queue list */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => selectRow(row)}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                  active?.id === row.id
                    ? "border-primary bg-primary/5 shadow-card"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    {row.student_name}{" "}
                    <span className="font-normal text-xs text-muted-foreground">
                      (Lớp {row.class_name})
                    </span>
                  </span>
                  <Badge variant={STATUS_BADGE[row.status].variant} className="text-2xs">
                    {STATUS_BADGE[row.status].label}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-xs font-medium text-primary">
                  {row.assignment_title}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-2xs text-muted-foreground">
                  <span className="min-w-0 truncate">
                    v{row.version_number} · {row.file_name}
                  </span>
                  <span className="shrink-0 tabular-nums">{formatDate(row.created_at, true)}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Grading Form */}
          <div className="lg:col-span-7">
            {active && (
              <Card>
                <CardContent className="space-y-4 pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <p className="text-2xs font-semibold uppercase tracking-wider text-primary">
                        {active.course_title}
                      </p>
                      <h2 className="text-lg font-bold">{active.assignment_title}</h2>
                      <p className="text-xs text-muted-foreground">
                        Học sinh: <strong>{active.student_name}</strong> (@{active.student_username})
                        · Lớp {active.class_name} · Phiên bản #{active.version_number}
                      </p>
                    </div>
                    <a
                      href={active.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg gradient-primary px-3.5 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <Download className="h-4 w-4" />
                      Tải file ({formatFileSize(active.file_size_bytes)})
                    </a>
                  </div>

                  {active.student_note && (
                    <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                      <p className="font-semibold text-muted-foreground">Ghi chú của học sinh:</p>
                      <p className="mt-1 text-foreground">{active.student_note}</p>
                    </div>
                  )}

                  <form onSubmit={handleSaveGrade} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Select
                        label="Kết quả duyệt"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as SubmissionStatus)}
                        options={[
                          { value: "approved", label: "Duyệt đạt (tự cộng XP cho học sinh)" },
                          { value: "needs_revision", label: "Yêu cầu chỉnh sửa & nộp lại" },
                          { value: "submitted", label: "Giữ trạng thái Chờ chấm" },
                        ]}
                      />
                      <Input
                        label="Điểm đánh giá (thang 10)"
                        type="number"
                        step="0.25"
                        min="0"
                        max="10"
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                      />
                    </div>

                    <Textarea
                      label="Nhận xét chi tiết gửi học sinh"
                      rows={3}
                      placeholder="Khen ngợi điểm tốt và góp ý cụ thể chỗ cần cải thiện..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />

                    {status === "approved" && (
                      <div className="space-y-3 rounded-xl border border-warning/30 bg-warning/5 p-3.5">
                        <Checkbox
                          label={
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <Sparkles className="h-4 w-4 text-warning" />
                              Ghim lên Góc Sản phẩm tiêu biểu (/showcase)
                            </span>
                          }
                          checked={isShowcased}
                          onChange={(e) => setIsShowcased(e.target.checked)}
                        />
                        {isShowcased && (
                          <Input
                            label="Lời khen hiển thị trên Showcase"
                            placeholder="Ví dụ: Bố cục bảng tính rõ ràng, trình bày biểu đồ đẹp mắt!"
                            value={showcaseNote}
                            onChange={(e) => setShowcaseNote(e.target.value)}
                          />
                        )}
                      </div>
                    )}

                    <Button type="submit" isLoading={isPending}>
                      <CheckCircle2 className="h-4 w-4" />
                      Lưu điểm & Gửi thông báo
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
