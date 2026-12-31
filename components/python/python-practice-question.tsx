"use client";

import {
  getPythonExerciseAction,
  recordPythonSubmissionAction,
} from "@/app/(student)/sandbox/python/actions";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { pyodideRunner, type RuntimeStatus } from "@/lib/python/runner";
import type { PythonRunResult, PythonTestSuiteResult } from "@/lib/python/types";
import {
  DIFFICULTY_LABELS,
  type PythonExercisePayload,
  type SanitizedQuickExercise,
} from "@/types/database";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  Send,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PythonCodeEditor } from "./python-code-editor";

export function PythonPracticeQuestion({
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
  const draftKey = `nl_py_q_${exercise.question_id}`;
  const [spec, setSpec] = useState<PythonExercisePayload | null>(null);
  const [loadingSpec, setLoadingSpec] = useState(true);
  const [code, setCode] = useState("");
  const [customStdin, setCustomStdin] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>("idle");
  const [busy, setBusy] = useState<"trial" | "grade" | null>(null);
  const [trialResult, setTrialResult] = useState<PythonRunResult | null>(null);
  const [suiteResult, setSuiteResult] = useState<PythonTestSuiteResult | null>(null);
  const [passed, setPassed] = useState(Boolean(exercise.progress?.passed));
  const [unlockedSolution, setUnlockedSolution] = useState<string | null>(null);
  const [unlockedExplanation, setUnlockedExplanation] = useState<string | null>(null);

  useEffect(() => {
    return pyodideRunner.subscribeStatus(setRuntimeStatus);
  }, []);

  useEffect(() => {
    let active = true;
    getPythonExerciseAction(exercise.question_id).then((res) => {
      if (!active) return;
      if (res.error || !res.data) {
        toast.error(res.error || "Không thể tải đề lập trình Python");
        setLoadingSpec(false);
        return;
      }
      const d = res.data;
      setSpec(d);
      const localDraft = typeof window !== "undefined" ? localStorage.getItem(draftKey) : null;
      setCode(d.last_run?.source_code || localDraft || d.starter_code || "");
      setCustomStdin(d.visible_tests[0]?.stdin || "");
      if (d.last_run?.is_all_passed) setPassed(true);
      if (d.reference_solution) setUnlockedSolution(d.reference_solution);
      if (d.explanation_html) setUnlockedExplanation(d.explanation_html);
      setLoadingSpec(false);
    });
    return () => {
      active = false;
    };
  }, [exercise.question_id, draftKey]);

  function handleCodeChange(next: string) {
    setCode(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(draftKey, next);
      } catch {
        // ignore
      }
    }
  }

  async function handleTrialRun() {
    if (!spec) return;
    setBusy("trial");
    const res = await pyodideRunner.run(code, customStdin, spec.time_limit_ms || 3000);
    setTrialResult(res);
    setBusy(null);
  }

  async function handleGradeAll() {
    if (!spec) return;
    setBusy("grade");
    setTrialResult(null);
    try {
      const suite = await pyodideRunner.runTestSuite(
        code,
        spec.visible_tests,
        spec.hidden_tests,
        {
          timeLimitMs: spec.time_limit_ms || 3000,
          checkerMode: spec.checker_mode || "trimmed_lines",
        },
      );
      setSuiteResult(suite);

      const saved = await recordPythonSubmissionAction({
        questionId: spec.question_id,
        sourceCode: code,
        passedTests: suite.passedTests,
        totalTests: suite.totalTests,
        executionTimeMs: suite.totalDurationMs,
        blockId: exercise.block_id,
        courseSlug,
      });

      if (saved.error) {
        toast.error(saved.error);
      } else if (saved.data) {
        if (saved.data.reference_solution) setUnlockedSolution(saved.data.reference_solution);
        if (saved.data.explanation_html) setUnlockedExplanation(saved.data.explanation_html);
        if (suite.isAllPassed) {
          setPassed(true);
          toast.success(`Xuất sắc! Đạt trọn vẹn ${suite.passedTests}/${suite.totalTests} test case!`);
          onPassed?.(Boolean(saved.data.lesson_auto_completed));
        } else {
          toast.warning(
            `Đạt ${suite.passedTests}/${suite.totalTests} test case — kiểm tra kỹ trường hợp chưa khớp nhé!`,
          );
        }
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className={passed ? "border-success/40 bg-success/5" : "border-primary/30"}>
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Code2 className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {title || "Bài tập lập trình Python tự chấm"}
              </h3>
              <p className="text-2xs text-muted-foreground">
                Chấm tự động trên trình duyệt · {DIFFICULTY_LABELS[exercise.difficulty]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {spec && (
              <Badge variant="outline" className="text-2xs">
                {spec.visible_tests.length} mẫu + {spec.hidden_tests.length} ẩn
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
          dangerouslySetInnerHTML={{ __html: spec?.prompt_html || exercise.prompt_html }}
        />

        {loadingSpec ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang tải bộ test case...
          </div>
        ) : spec ? (
          <>
            {/* Visible Sample Test Cases preview */}
            {spec.visible_tests.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {spec.visible_tests.map((vt, idx) => (
                  <div
                    key={vt.id}
                    className="rounded-lg border border-border bg-background p-2.5 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between font-semibold text-muted-foreground">
                      <span>Ví dụ #{idx + 1}</span>
                      {vt.note && <span className="font-normal text-2xs">{vt.note}</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-2xs">
                      <div>
                        <span className="text-muted-foreground">Input:</span>
                        <pre className="mt-0.5 rounded bg-muted/50 p-1.5 whitespace-pre-wrap">
                          {vt.stdin || "(trống)"}
                        </pre>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Output:</span>
                        <pre className="mt-0.5 rounded bg-muted/50 p-1.5 whitespace-pre-wrap">
                          {vt.expected_output}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <PythonCodeEditor
              value={code}
              onChange={handleCodeChange}
              starterCode={spec.starter_code}
              onRunShortcut={handleTrialRun}
              minHeight={220}
            />

            {/* Custom Trial Input */}
            <div className="space-y-1">
              <label className="text-2xs font-medium text-muted-foreground">
                Dữ liệu đầu vào khi bấm &quot;Chạy thử&quot; (stdin):
              </label>
              <textarea
                rows={2}
                value={customStdin}
                onChange={(e) => setCustomStdin(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-1.5 font-mono text-xs focus:border-primary focus:outline-none"
              />
            </div>

            {exercise.hint && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowHint(!showHint)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-warning hover:underline"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {showHint ? "Ẩn gợi ý" : "Xem gợi ý"}
                </button>
                {showHint && (
                  <p className="mt-1.5 rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-xs">
                    {exercise.hint}
                  </p>
                )}
              </div>
            )}

            {busy && runtimeStatus === "loading" && (
              <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang nạp trình thông dịch Python WebAssembly lần đầu...
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleTrialRun}
                isLoading={busy === "trial"}
                disabled={busy !== null}
              >
                <Play className="h-3.5 w-3.5" />
                Chạy thử (Input trên)
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleGradeAll}
                isLoading={busy === "grade"}
                disabled={busy !== null}
              >
                <Send className="h-3.5 w-3.5" />
                Nộp & Chấm tất cả Test ({spec.visible_tests.length + spec.hidden_tests.length})
              </Button>
              {unlockedSolution && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowSolution((s) => !s)}
                >
                  {showSolution ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showSolution ? "Ẩn lời giải mẫu" : "Xem lời giải mẫu"}
                </Button>
              )}
            </div>

            {/* Trial Run Output */}
            {trialResult && (
              <div className="space-y-2 rounded-xl border border-border bg-background p-3.5 text-xs">
                <div className="flex items-center justify-between text-2xs text-muted-foreground">
                  <span className="font-semibold">Kết quả chạy thử</span>
                  <span>{trialResult.durationMs} ms</span>
                </div>
                {trialResult.stdout && (
                  <pre className="overflow-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-2.5 font-mono">
                    {trialResult.stdout}
                  </pre>
                )}
                {trialResult.errorHint && (
                  <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-foreground">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <span>{trialResult.errorHint}</span>
                  </div>
                )}
                {trialResult.stderr && (
                  <pre className="overflow-auto whitespace-pre-wrap rounded-lg bg-destructive/10 p-2.5 font-mono text-2xs text-destructive">
                    {trialResult.stderr}
                  </pre>
                )}
              </div>
            )}

            {/* Full Test Suite Results */}
            {suiteResult && (
              <div className="space-y-2.5 rounded-xl border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {suiteResult.isAllPassed ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-success" />
                        <span className="text-success">
                          Đạt 100% ({suiteResult.passedTests}/{suiteResult.totalTests} test)
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-destructive" />
                        <span className="text-destructive">
                          Đạt {suiteResult.passedTests}/{suiteResult.totalTests} test
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-2xs text-muted-foreground">
                    Tổng thời gian: {suiteResult.totalDurationMs} ms
                  </span>
                </div>

                <div className="space-y-2">
                  {suiteResult.results.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-lg border p-2.5 text-xs ${
                        r.passed
                          ? "border-success/30 bg-success/5"
                          : "border-destructive/30 bg-destructive/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span className="flex items-center gap-1.5">
                          {r.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-destructive" />
                          )}
                          {r.isHidden ? (
                            <span className="inline-flex items-center gap-1">
                              <Lock className="h-3 w-3 opacity-70" />
                              Test ẩn #{r.index}
                            </span>
                          ) : (
                            `Test mẫu #${r.index}`
                          )}
                        </span>
                        <span className="text-2xs font-normal text-muted-foreground">
                          {r.timedOut ? "Quá thời gian (TLE)" : `${r.durationMs} ms`}
                        </span>
                      </div>

                      {!r.isHidden && !r.passed && (
                        <div className="mt-2 grid grid-cols-1 gap-2 font-mono text-2xs sm:grid-cols-2">
                          <div>
                            <span className="text-muted-foreground">Mong đợi:</span>
                            <pre className="mt-0.5 rounded bg-card p-1.5 whitespace-pre-wrap">
                              {r.expectedOutput}
                            </pre>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Code em in ra:</span>
                            <pre className="mt-0.5 rounded bg-card p-1.5 whitespace-pre-wrap text-destructive">
                              {r.stderr || r.actualOutput || "(trống)"}
                            </pre>
                          </div>
                        </div>
                      )}

                      {r.isHidden && !r.passed && (
                        <p className="mt-1 text-2xs text-muted-foreground">
                          {r.timedOut
                            ? "Vượt quá thời gian cho phép (kiểm tra độ phức tạp hoặc vòng lặp vô hạn)."
                            : r.stderr
                              ? "Phát sinh lỗi khi chạy với dữ liệu test ẩn."
                              : "Kết quả đầu ra chưa khớp với bộ dữ liệu kiểm thử ẩn."}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reference solution after passing */}
            {showSolution && unlockedSolution && (
              <div className="space-y-2 rounded-xl border border-success/30 bg-success/5 p-3.5 text-xs">
                <p className="font-semibold text-success">Lời giải mẫu tham khảo:</p>
                <pre className="overflow-x-auto rounded-lg border border-border bg-card p-3 font-mono text-xs">
                  <code>{unlockedSolution}</code>
                </pre>
                {unlockedExplanation && (
                  <div
                    className="prose prose-sm max-w-none text-muted-foreground dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: unlockedExplanation }}
                  />
                )}
              </div>
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
