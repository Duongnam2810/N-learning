"use client";

import {
  getTestReviewAction,
  saveFinalTestDraftAction,
  startFinalTestAction,
  submitFinalTestAction,
} from "@/app/(student)/learn/actions";
import { QuestionInput } from "@/components/exercises/question-input";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import {
  QUESTION_TYPE_LABELS,
  type Course,
  type CourseFinalTest,
  type FinalTestSnapshotQuestion,
  type TestAttempt,
  type TestReviewResponse,
} from "@/types/database";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Play,
  Send,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

interface ActiveSession {
  attempt_id: string;
  attempt_number: number;
  test_title: string;
  pass_percent: number;
  time_limit_minutes: number | null;
  questions: FinalTestSnapshotQuestion[];
}

export function FinalTestRunner({
  course,
  finalTest,
  completedLessons,
  totalLessons,
  attemptsHistory,
}: {
  course: Course;
  finalTest: CourseFinalTest;
  completedLessons: number;
  totalLessons: number;
  attemptsHistory: TestAttempt[];
}) {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, Record<string, unknown>>>({});
  const [review, setReview] = useState<TestReviewResponse | null>(null);
  const [isPending, startTransition] = useTransition();

  const lessonPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const submittedAttempts = attemptsHistory.filter((a) => a.status === "submitted");
  const bestScore = submittedAttempts.reduce(
    (max, a) => Math.max(max, Number(a.score_percent ?? 0)),
    0,
  );
  const lessonsEligible = lessonPct >= course.cert_min_lesson_percent;
  const testEligible = bestScore >= course.cert_min_test_percent;

  function handleStart() {
    startTransition(async () => {
      const res = await startFinalTestAction(course.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        setReview(null);
        setSession({
          attempt_id: res.data.attempt_id,
          attempt_number: res.data.attempt_number,
          test_title: res.data.test_title,
          pass_percent: res.data.pass_percent,
          time_limit_minutes: res.data.time_limit_minutes,
          questions: res.data.questions,
        });
        setAnswers(res.data.answers || {});
      }
    });
  }

  function handleAnswerChange(questionId: string, val: Record<string, unknown>) {
    const next = { ...answers, [questionId]: val };
    setAnswers(next);
    if (session) {
      void saveFinalTestDraftAction(session.attempt_id, next);
    }
  }

  function handleSubmit() {
    if (!session) return;
    startTransition(async () => {
      const res = await submitFinalTestAction(session.attempt_id, answers, course.slug);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        setSession(null);
        setReview(res.data);
        if (res.data.is_passed) {
          toast.success(`Chúc mừng! Em đạt ${res.data.score_percent}% — Đạt chuẩn Test cuối khóa!`);
        } else {
          toast.info(`Em đạt ${res.data.score_percent}%. Có thể ôn tập và làm lại để nâng điểm!`);
        }
      }
    });
  }

  function handleViewPastReview(attemptId: string) {
    startTransition(async () => {
      const res = await getTestReviewAction(attemptId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        setSession(null);
        setReview(res.data);
      }
    });
  }

  // Active test taking view
  if (session) {
    const answeredCount = session.questions.filter(
      (q) => answers[q.question_id] && Object.keys(answers[q.question_id]).length > 0,
    ).length;

    return (
      <div className="space-y-6">
        <Card className="sticky top-16 z-20 border-primary/30 bg-card/95 backdrop-blur">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <h1 className="text-base font-bold sm:text-lg">{session.test_title}</h1>
              <p className="text-xs text-muted-foreground">
                Lần làm #{session.attempt_number} · Đã trả lời {answeredCount}/
                {session.questions.length} câu · Cần đạt ≥ {session.pass_percent}%
              </p>
            </div>
            <div className="flex items-center gap-2">
              {session.time_limit_minutes && (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Clock className="h-3.5 w-3.5" />
                  Gợi ý {session.time_limit_minutes} phút
                </Badge>
              )}
              <Button type="button" onClick={handleSubmit} isLoading={isPending}>
                <Send className="h-4 w-4" />
                Nộp bài & Chấm điểm
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          {session.questions.map((q, idx) => (
            <Card key={q.question_id}>
              <CardContent className="space-y-4 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-primary">
                    Câu {idx + 1} ({q.points} điểm)
                  </span>
                  <Badge variant="outline" className="text-2xs">
                    {QUESTION_TYPE_LABELS[q.question_type]}
                  </Badge>
                </div>
                <div
                  className="prose prose-sm max-w-none dark:prose-invert"
                  dangerouslySetInnerHTML={{ __html: q.prompt_html }}
                />
                <QuestionInput
                  questionId={q.question_id}
                  questionType={q.question_type}
                  optionsJson={q.options_json}
                  value={answers[q.question_id] || {}}
                  onChange={(val) => handleAnswerChange(q.question_id, val)}
                  disabled={isPending}
                />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-end">
          <Button type="button" size="lg" onClick={handleSubmit} isLoading={isPending}>
            <Send className="h-4 w-4" />
            Hoàn tất & Nộp Bài Test cuối khóa
          </Button>
        </div>
      </div>
    );
  }

  // Review view
  if (review) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" size="sm" onClick={() => setReview(null)}>
            <ArrowLeft className="h-4 w-4" />
            Quay lại tổng quan Test
          </Button>
          <Button type="button" size="sm" onClick={handleStart} isLoading={isPending}>
            <Play className="h-4 w-4" />
            Làm lại để cải thiện điểm
          </Button>
        </div>

        <Card className={review.is_passed ? "border-success/40 bg-success/5" : "border-warning/40 bg-warning/5"}>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div className="space-y-1">
              <Badge variant={review.is_passed ? "success" : "warning"}>
                {review.is_passed ? "ĐẠT CHUẨN TEST CUỐI KHÓA" : "CHƯA ĐẠT MỐC 80%"}
              </Badge>
              <h1 className="text-2xl font-bold">{review.test_title}</h1>
              <p className="text-sm text-muted-foreground">
                Lần làm #{review.attempt_number} · Nộp lúc {formatDate(review.submitted_at, true)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-primary">{review.score_percent}%</p>
              <p className="text-xs text-muted-foreground">
                {review.earned_points} / {review.max_points} điểm
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {review.items.map((item, idx) => (
            <Card
              key={item.question_id}
              className={item.is_correct ? "border-success/30" : "border-destructive/30"}
            >
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    {item.is_correct ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                    <span>Câu {idx + 1}</span>
                  </div>
                  <Badge variant={item.is_correct ? "success" : "destructive"} className="text-2xs">
                    {item.earned_points} / {item.points} điểm
                  </Badge>
                </div>
                <div
                  className="prose prose-sm max-w-none dark:prose-invert"
                  dangerouslySetInnerHTML={{ __html: item.prompt_html }}
                />
                {item.explanation_html && (
                  <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                    <p className="mb-1 text-xs font-semibold text-primary">Giải thích:</p>
                    <div
                      className="prose prose-sm max-w-none text-muted-foreground dark:prose-invert"
                      dangerouslySetInnerHTML={{ __html: item.explanation_html }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Lobby view
  return (
    <div className="space-y-6">
      <Link
        href={`/courses/${course.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại khóa học {course.title}
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center gap-2 text-primary">
              <ClipboardCheck className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Bài Test cuối khóa</span>
            </div>
            <h1 className="text-2xl font-bold">{finalTest.title}</h1>
            {finalTest.description && (
              <p className="text-sm text-muted-foreground">{finalTest.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-2xs text-muted-foreground">Điểm đạt chuẩn</p>
                <p className="mt-0.5 text-lg font-bold text-primary">≥ {finalTest.pass_percent}%</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-2xs text-muted-foreground">Điểm cao nhất của em</p>
                <p className="mt-0.5 text-lg font-bold text-success">{bestScore}%</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-2xs text-muted-foreground">Số lần đã làm</p>
                <p className="mt-0.5 text-lg font-bold">{submittedAttempts.length}</p>
              </div>
            </div>

            <div className="pt-2">
              <Button type="button" size="lg" onClick={handleStart} isLoading={isPending}>
                <Play className="h-4 w-4" />
                {attemptsHistory.some((a) => a.status === "in_progress")
                  ? "Tiếp tục bài làm đang dở"
                  : submittedAttempts.length > 0
                    ? "Làm lại Bài Test cuối khóa"
                    : "Bắt đầu làm Bài Test"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Award className="h-5 w-5 text-warning" />
              Điều kiện Chứng chỉ khóa học
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                {lessonsEligible ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">
                    Hoàn thành ≥ {course.cert_min_lesson_percent}% bài học
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Hiện tại: {completedLessons}/{totalLessons} bài ({lessonPct}%)
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                {testEligible ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">
                    Đạt ≥ {course.cert_min_test_percent}% Bài Test cuối khóa
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Điểm cao nhất: {bestScore}%
                  </p>
                </div>
              </div>
            </div>
            {lessonsEligible && testEligible && (
              <div className="rounded-lg border border-success/40 bg-success/12 p-3 text-xs font-medium text-success-text">
                Tuyệt vời! Em đã đủ 100% điều kiện nhận Chứng chỉ điện tử.{" "}
                <Link href="/profile" className="font-bold underline">
                  Xem &amp; tải Chứng chỉ PDF/QR trong Hồ sơ cá nhân →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attempt history */}
      {submittedAttempts.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="text-base font-bold">Lịch sử các lần làm bài</h2>
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Lần</th>
                    <th>Thời gian nộp</th>
                    <th>Điểm số</th>
                    <th>Kết quả</th>
                    <th className="text-right">Xem lại</th>
                  </tr>
                </thead>
                <tbody>
                  {submittedAttempts.map((att) => (
                    <tr key={att.id}>
                      <td>#{att.attempt_number}</td>
                      <td>{formatDate(att.submitted_at, true)}</td>
                      <td className="font-semibold">
                        {att.score_percent}% ({att.earned_points}/{att.max_points})
                      </td>
                      <td>
                        <Badge variant={att.is_passed ? "success" : "warning"}>
                          {att.is_passed ? "Đạt" : "Chưa đạt"}
                        </Badge>
                      </td>
                      <td className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewPastReview(att.id)}
                          disabled={isPending}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Chi tiết
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
