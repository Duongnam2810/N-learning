"use client";

import { Badge, Button, Card, CardContent } from "@/components/ui";
import { pyodideRunner, type RuntimeStatus } from "@/lib/python/runner";
import type { PythonRunResult } from "@/lib/python/types";
import type { PythonSandboxMode } from "@/types/database";
import { AlertCircle, Code2, Loader2, Play, Sparkles, Terminal } from "lucide-react";
import { useEffect, useState } from "react";
import { PythonCodeEditor } from "./python-code-editor";
import { TurtleCanvas } from "./turtle-canvas";

interface PythonPlaygroundBlockProps {
  blockId: string;
  title?: string | null;
  mode?: PythonSandboxMode;
  starterCode: string;
  defaultStdin?: string;
  readonly?: boolean;
  instructionsHtml?: string;
}

export function PythonPlaygroundBlock({
  blockId,
  title,
  mode = "standard",
  starterCode,
  defaultStdin = "",
  readonly = false,
  instructionsHtml,
}: PythonPlaygroundBlockProps) {
  const storageKey = `nl_py_block_${blockId}`;
  const [code, setCode] = useState<string>(() => {
    if (typeof window === "undefined") return starterCode;
    return localStorage.getItem(storageKey) ?? starterCode;
  });
  const [stdin, setStdin] = useState(defaultStdin);
  const [running, setRunning] = useState(false);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>("idle");
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [outputTab, setOutputTab] = useState<"console" | "turtle" | "stdin">(
    mode === "turtle" ? "turtle" : "console",
  );

  useEffect(() => {
    return pyodideRunner.subscribeStatus(setRuntimeStatus);
  }, []);

  function handleCodeChange(next: string) {
    setCode(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // ignore quota errors
      }
    }
  }

  async function handleRun() {
    setRunning(true);
    const res = await pyodideRunner.run(code, stdin, 5000);
    setResult(res);
    setRunning(false);
    if (res.turtleOps.length > 0 || mode === "turtle") {
      setOutputTab(res.ok ? "turtle" : "console");
    } else {
      setOutputTab("console");
    }
  }

  return (
    <Card className="border-success/35">
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/10 text-success">
              <Code2 className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-foreground">
              {title || "Thực hành Python trực tiếp"}
            </h2>
            <Badge variant={mode === "turtle" ? "primary" : "success"} className="text-2xs">
              {mode === "turtle" ? "Đồ họa Turtle" : "Python 3 (Pyodide)"}
            </Badge>
          </div>

          <Button type="button" size="sm" onClick={handleRun} isLoading={running}>
            <Play className="h-3.5 w-3.5" />
            {running && runtimeStatus === "loading" ? "Đang tải Python..." : "Chạy code"}
          </Button>
        </div>

        {instructionsHtml && (
          <div
            className="prose prose-sm max-w-none text-muted-foreground dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: instructionsHtml }}
          />
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Code Editor */}
          <div className="lg:col-span-7">
            <PythonCodeEditor
              value={code}
              onChange={handleCodeChange}
              starterCode={starterCode}
              readOnly={readonly}
              onRunShortcut={handleRun}
              minHeight={210}
            />
          </div>

          {/* Output / Turtle / Stdin Panel */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-card lg:col-span-5">
            <div className="flex items-center gap-1 border-b border-border bg-muted/40 px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setOutputTab("console")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors ${
                  outputTab === "console"
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Terminal className="h-3 w-3" />
                Kết quả
              </button>
              <button
                type="button"
                onClick={() => setOutputTab("turtle")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors ${
                  outputTab === "turtle"
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Đồ họa Turtle
              </button>
              <button
                type="button"
                onClick={() => setOutputTab("stdin")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors ${
                  outputTab === "stdin"
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Dữ liệu nhập (Input)
              </button>
            </div>

            <div className="flex-1 p-3">
              {running && runtimeStatus === "loading" && (
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang nạp môi trường Python WebAssembly lần đầu (chỉ mất vài giây)...
                </div>
              )}

              {outputTab === "stdin" && (
                <div className="space-y-1.5">
                  <p className="text-2xs text-muted-foreground">
                    Nếu code có lệnh <code>input()</code>, nhập mỗi giá trị trên 1 dòng:
                  </p>
                  <textarea
                    rows={6}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder={"Ví dụ:\n5\n10"}
                    className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              {outputTab === "turtle" && (
                <TurtleCanvas ops={result?.turtleOps || []} />
              )}

              {outputTab === "console" && (
                <div className="space-y-2.5">
                  {!result ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Bấm <strong>Chạy code</strong> (hoặc Ctrl+Enter) để xem kết quả chạy ngay trên
                      trình duyệt.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-2xs text-muted-foreground">
                        <span>{result.ok ? "Chạy thành công" : "Có lỗi khi chạy"}</span>
                        <span>{result.durationMs} ms</span>
                      </div>

                      {result.stdout && (
                        <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-background p-3 font-mono text-xs text-foreground">
                          {result.stdout}
                        </pre>
                      )}

                      {result.ok && !result.stdout && result.turtleOps.length === 0 && (
                        <p className="rounded-lg bg-muted/40 p-2.5 text-xs italic text-muted-foreground">
                          (Chương trình chạy xong, không in nội dung ra màn hình)
                        </p>
                      )}

                      {result.errorHint && (
                        <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-xs text-foreground">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                          <span>{result.errorHint}</span>
                        </div>
                      )}

                      {result.stderr && (
                        <pre className="max-h-44 overflow-auto whitespace-pre-wrap rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 font-mono text-2xs text-destructive">
                          {result.stderr}
                        </pre>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
