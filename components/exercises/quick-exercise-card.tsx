"use client";

import { checkQuickExerciseAction } from "@/app/(student)/learn/actions";
import { PythonPracticeQuestion } from "@/components/python/python-practice-question";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  type SanitizedQuickExercise,
} from "@/types/database";
import { CheckCircle2, HelpCircle, Lightbulb, RotateCcw, Send, XCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { QuestionInput } from "./question-input";

interface CheckFeedback {
  is_correct: boolean;
  score_ratio: number;
  explanation_html: string | null;
  attempts: number;
  lesson_auto_completed?: boolean;
}

export function QuickExerciseCard({
  exercise,
  title,
  courseSlug,
  onPassed,
}: {
  exercise: SanitizedQuickExercise;
  title?: string | null;
  courseSlug?: string;
  onPassed?: (autoCompleted: boolean) => void;
}) {
  const [answer, setAnswer] = useState<Record<string, unknown>>({});
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<CheckFeedback | null>(null);
  const [passed, setPassed] = useState(Boolean(exercise.progress?.passed));
  const [isPending, startTransition] = useTransition();

  if (exercise.question_type === "python_practice") {
    return (
      <PythonPracticeQuestion
        exercise={exercise}
        title={title}
        courseSlug={courseSlug}
        onPassed={onPassed}
      />
    );
  }

  function handleCheck() {
    startTransition(async () => {
      const res = await checkQuickExerciseAction(exercise.block_id, answer);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        setFeedback(res.data);
        if (res.data.is_correct) {
          setPassed(true);
          toast.success("Chính xác! Làm tốt lắm!");
          onPassed?.(Boolean(res.data.lesson_auto_completed));
        } else {
          const pct = Math.round((res.data.score_ratio || 0) * 100);
          toast.error(
            pct > 0
              ? `Đạt ${pct}% — em kiểm tra lại các ý chưa đúng nhé!`
              : "Chưa chính xác, em xem gợi ý và thử lại nhé!",
          );
        }
      }
    });
  }

  return (
    <Card className={passed ? "border-success/40 bg-success/5" : "border-primary/25"}>
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                {title || "Bài tập kiểm tra nhanh"}
              </h2>
              <p className="text-2xs text-muted-foreground">
                {QUESTION_TYPE_LABELS[exercise.question_type]} ·{" "}
                {DIFFICULTY_LABELS[exercise.difficulty]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {exercise.required_for_completion && !passed && (
              <Badge variant="warning" className="text-2xs">
                Cần hoàn thành
              </Badge>
            )}
            {passed && (
              <Badge variant="success" className="gap-1 text-2xs">
                <CheckCircle2 className="h-3 w-3" />
                Đã vượt qua
              </Badge>
            )}
          </div>
        </div>

        <div
          className="prose prose-sm max-w-none text-foreground dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: exercise.prompt_html }}
        />

        <QuestionInput
          questionId={exercise.question_id}
          questionType={exercise.question_type}
          optionsJson={exercise.options_json}
          value={answer}
          onChange={setAnswer}
          disabled={isPending}
        />

        {exercise.hint && (
          <div>
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-warning-text hover:underline"
            >
              <Lightbulb className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              {showHint ? "Ẩn gợi ý" : "Xem gợi ý"}
            </button>
            {showHint && (
              <p className="mt-1.5 rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-xs text-foreground">
                {exercise.hint}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button type="button" size="sm" onClick={handleCheck} isLoading={isPending}>
            <Send className="h-3.5 w-3.5" />
            Kiểm tra đáp án
          </Button>
          {feedback && !feedback.is_correct && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setAnswer({});
                setFeedback(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Làm lại
            </Button>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-lg border p-3.5 text-sm ${
              feedback.is_correct
                ? "border-success/40 bg-success/10 text-foreground"
                : "border-destructive/30 bg-destructive/10 text-foreground"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {feedback.is_correct ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden="true" />
                  <span className="text-success-text">Chính xác tuyệt đối!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-destructive-text" aria-hidden="true" />
                  <span className="text-destructive-text">
                    Chưa chính xác (Đạt {Math.round(feedback.score_ratio * 100)}%) — Lần thử #
                    {feedback.attempts}
                  </span>
                </>
              )}
            </div>
            {feedback.explanation_html && (
              <div
                className="prose prose-sm mt-2 max-w-none border-t border-border/60 pt-2 text-muted-foreground dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: feedback.explanation_html }}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
