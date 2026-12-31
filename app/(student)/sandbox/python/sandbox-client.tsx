"use client";

import { PythonCodeEditor } from "@/components/python/python-code-editor";
import { TurtleCanvas } from "@/components/python/turtle-canvas";
import { Badge, Button, Card, CardContent, Input } from "@/components/ui";
import { pyodideRunner, type RuntimeStatus } from "@/lib/python/runner";
import type { PythonRunResult } from "@/lib/python/types";
import { formatDate } from "@/lib/utils";
import type { PythonSandboxMode, PythonSavedSnippet } from "@/types/database";
import {
  AlertCircle,
  Code2,
  FolderOpen,
  Loader2,
  Play,
  Plus,
  Save,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { deletePythonSnippetAction, savePythonSnippetAction } from "./actions";

const STARTER_TEMPLATES: Array<{
  title: string;
  mode: PythonSandboxMode;
  code: string;
  stdin: string;
}> = [
  {
    title: "Xin chào & Tính tổng",
    mode: "standard",
    stdin: "An\n10\n",
    code: `ten = input("Nhập tên: ")
n = int(input("Nhập số n: "))
tong = sum(range(1, n + 1))
print(f"Xin chào {ten}! Tổng từ 1 đến {n} là {tong}")`,
  },
  {
    title: "Ngôi sao 5 cánh (Turtle)",
    mode: "turtle",
    stdin: "",
    code: `import turtle

t = turtle.Turtle()
t.pensize(3)
t.color("#2563eb", "#facc15")
t.begin_fill()
for _ in range(5):
    t.forward(140)
    t.right(144)
t.end_fill()`,
  },
  {
    title: "Xoắn ốc Cầu vồng (Turtle)",
    mode: "turtle",
    stdin: "",
    code: `import turtle

s = turtle.Screen()
s.bgcolor("#0f172a")
t = turtle.Turtle()
t.pensize(2)
colors = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"]

for i in range(60):
    t.pencolor(colors[i % len(colors)])
    t.forward(i * 3)
    t.left(59)`,
  },
  {
    title: "Liệt kê Số nguyên tố",
    mode: "standard",
    stdin: "50\n",
    code: `import math

n = int(input())
primes = []
for x in range(2, n + 1):
    if all(x % d != 0 for d in range(2, math.isqrt(x) + 1)):
        primes.append(x)
print(f"Các số nguyên tố <= {n}:", primes)`,
  },
];

export function PythonSandboxClient({
  initialSnippets,
}: {
  initialSnippets: PythonSavedSnippet[];
}) {
  const [snippets, setSnippets] = useState<PythonSavedSnippet[]>(initialSnippets);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState("Chương trình Python mới");
  const [mode, setMode] = useState<PythonSandboxMode>("standard");
  const [code, setCode] = useState(STARTER_TEMPLATES[0].code);
  const [stdin, setStdin] = useState(STARTER_TEMPLATES[0].stdin);

  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>("idle");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [outputTab, setOutputTab] = useState<"console" | "turtle" | "stdin">("console");
  const [isSaving, startTransition] = useTransition();
  const outputPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return pyodideRunner.subscribeStatus(setRuntimeStatus);
  }, []);

  function loadTemplate(tpl: (typeof STARTER_TEMPLATES)[number]) {
    setActiveId(null);
    setTitle(tpl.title);
    setMode(tpl.mode);
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setResult(null);
    setOutputTab(tpl.mode === "turtle" ? "turtle" : "console");
  }

  function loadSnippet(s: PythonSavedSnippet) {
    setActiveId(s.id);
    setTitle(s.title);
    setMode(s.mode);
    setCode(s.source_code);
    setStdin(s.stdin_text || "");
    setResult(null);
    setOutputTab(s.mode === "turtle" ? "turtle" : "console");
  }

  function handleNew() {
    setActiveId(null);
    setTitle("Chương trình Python mới");
    setMode("standard");
    setCode("# Viết chương trình Python của em ở đây\nprint('Xin chào N-learning!')\n");
    setStdin("");
    setResult(null);
    setOutputTab("console");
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
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      outputPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function handleSave() {
    startTransition(async () => {
      const res = await savePythonSnippetAction({
        id: activeId || undefined,
        title,
        mode,
        source_code: code,
        stdin_text: stdin,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        const saved = res.data as PythonSavedSnippet;
        setActiveId(saved.id);
        setSnippets((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
        toast.success("Đã lưu chương trình Python!");
      }
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Xóa chương trình đã lưu này?")) return;
    startTransition(async () => {
      const res = await deletePythonSnippetAction(id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setSnippets((prev) => prev.filter((s) => s.id !== id));
      if (activeId === id) setActiveId(null);
      toast.success("Đã xóa chương trình");
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Python Sandbox & Đồ họa Turtle</h1>
            <Badge variant="success" className="text-2xs">
              Chạy 100% trên trình duyệt
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Tự do lập trình Python 3, vẽ hình nghệ thuật với Turtle Canvas và lưu tối đa 50 chương
            trình cá nhân.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={handleNew}>
            <Plus className="h-4 w-4" />
            Tạo mới
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleSave}
            isLoading={isSaving}
          >
            <Save className="h-4 w-4" />
            {activeId ? "Cập nhật bài lưu" : "Lưu chương trình"}
          </Button>
          <Button type="button" size="sm" onClick={handleRun} isLoading={running}>
            <Play className="h-4 w-4" />
            {running && runtimeStatus === "loading" ? "Đang nạp Python..." : "Chạy code"}
          </Button>
        </div>
      </div>

      {/* Quick Starter Templates */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Mẫu nhanh:</span>
        {STARTER_TEMPLATES.map((tpl) => (
          <button
            key={tpl.title}
            type="button"
            onClick={() => loadTemplate(tpl)}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
          >
            {tpl.mode === "turtle" ? (
              <Sparkles className="h-3 w-3 text-primary" />
            ) : (
              <Code2 className="h-3 w-3 text-success" />
            )}
            {tpl.title}
          </button>
        ))}
      </div>

      {/* Title & Mode Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            label="Tên chương trình"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Vẽ ngôi sao 5 cánh"
          />
        </div>
        <div className="space-y-1.5">
          <span className="block text-sm font-medium leading-none">Chế độ hiển thị chính</span>
          <div className="grid h-10 grid-cols-2 gap-1.5 sm:h-9">
            <button
              type="button"
              aria-pressed={mode === "standard"}
              onClick={() => {
                setMode("standard");
                setOutputTab("console");
              }}
              className={`rounded-lg border text-xs font-semibold transition-colors ${
                mode === "standard"
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              Console chuẩn
            </button>
            <button
              type="button"
              aria-pressed={mode === "turtle"}
              onClick={() => {
                setMode("turtle");
                setOutputTab("turtle");
              }}
              className={`rounded-lg border text-xs font-semibold transition-colors ${
                mode === "turtle"
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              Đồ họa Turtle
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PythonCodeEditor
            value={code}
            onChange={setCode}
            minHeight={360}
            onRunShortcut={handleRun}
          />
        </div>

        <div
          ref={outputPanelRef}
          className="flex flex-col rounded-xl border border-border bg-card shadow-card lg:col-span-5"
        >
          <div className="flex items-center gap-1 border-b border-border bg-muted/40 px-2.5 py-2">
            <button
              type="button"
              onClick={() => setOutputTab("console")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                outputTab === "console"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Kết quả
            </button>
            <button
              type="button"
              onClick={() => setOutputTab("turtle")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                outputTab === "turtle"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Đồ họa Turtle
            </button>
            <button
              type="button"
              onClick={() => setOutputTab("stdin")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                outputTab === "stdin"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Input (stdin)
            </button>
          </div>

          <div className="flex-1 p-3.5">
            {running && runtimeStatus === "loading" && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải môi trường Python WebAssembly lần đầu...
              </div>
            )}

            {outputTab === "stdin" && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Nhập dữ liệu cho các lệnh <code>input()</code> (mỗi giá trị 1 dòng):
                </p>
                <textarea
                  rows={10}
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder={"Ví dụ:\nMinh\n10"}
                  className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {outputTab === "turtle" && <TurtleCanvas ops={result?.turtleOps || []} />}

            {outputTab === "console" && (
              <div className="space-y-3">
                {!result ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    Nhấn <strong>Chạy code</strong> (hoặc <code>Ctrl + Enter</code>) để chạy chương
                    trình.
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-2xs text-muted-foreground">
                      <span>{result.ok ? "Thực thi hoàn tất" : "Phát sinh lỗi"}</span>
                      <span>{result.durationMs} ms</span>
                    </div>
                    {result.stdout && (
                      <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-background p-3 font-mono text-xs">
                        {result.stdout}
                      </pre>
                    )}
                    {result.ok && !result.stdout && result.turtleOps.length === 0 && (
                      <p className="rounded-lg bg-muted/40 p-3 text-xs italic text-muted-foreground">
                        (Không có nội dung in ra màn hình)
                      </p>
                    )}
                    {result.errorHint && (
                      <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                        <span>{result.errorHint}</span>
                      </div>
                    )}
                    {result.stderr && (
                      <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-destructive/30 bg-destructive/10 p-3 font-mono text-2xs text-destructive">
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

      {/* Saved Snippets */}
      <Card>
        <CardContent className="space-y-3 pt-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <FolderOpen className="h-4 w-4 text-primary" />
            Chương trình đã lưu của em ({snippets.length}/50)
          </h2>
          {snippets.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Chưa có chương trình nào được lưu. Bấm <strong>Lưu chương trình</strong> để giữ lại
              các bài tập hoặc tranh vẽ Turtle em thích!
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {snippets.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs transition-colors ${
                    activeId === s.id
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background hover:border-primary/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadSnippet(s)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-semibold text-foreground">{s.title}</p>
                    <p className="mt-0.5 text-2xs text-muted-foreground">
                      {s.mode === "turtle" ? "Turtle" : "Console"} · {formatDate(s.updated_at, true)}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa ${s.title}`}
                    onClick={() => handleDelete(s.id)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
