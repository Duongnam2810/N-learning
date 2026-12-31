"use client";

import { cn } from "@/lib/utils";
import { Copy, RotateCcw } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

const QUICK_SYMBOLS: Array<{ label: string; insert: string; cursorOffset?: number }> = [
  { label: "Tab", insert: "    " },
  { label: ":", insert: ":" },
  { label: "()", insert: "()", cursorOffset: 1 },
  { label: "[]", insert: "[]", cursorOffset: 1 },
  { label: '""', insert: '""', cursorOffset: 1 },
  { label: "=", insert: " = " },
  { label: "+", insert: " + " },
  { label: "-", insert: " - " },
  { label: "*", insert: " * " },
  { label: "/", insert: " / " },
  { label: "<", insert: " < " },
  { label: ">", insert: " > " },
  { label: "#", insert: "# " },
];

interface PythonCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  starterCode?: string;
  readOnly?: boolean;
  minHeight?: number;
  onRunShortcut?: () => void;
  label?: string;
}

export function PythonCodeEditor({
  value,
  onChange,
  starterCode,
  readOnly = false,
  minHeight = 220,
  onRunShortcut,
  label = "Trình soạn code Python",
}: PythonCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(1, value.split("\n").length);

  function syncScroll() {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }

  function insertAtCursor(insertText: string, cursorOffset?: number) {
    if (readOnly) return;
    const el = textareaRef.current;
    if (!el) {
      onChange(value + insertText);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = value.slice(0, start) + insertText + value.slice(end);
    onChange(next);
    const caret = start + (cursorOffset ?? insertText.length);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRunShortcut?.();
      return;
    }

    if (readOnly) return;
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        const lineText = value.slice(lineStart, end);
        if (lineText.startsWith("    ")) {
          const next = value.slice(0, lineStart) + lineText.slice(4) + value.slice(end);
          onChange(next);
          requestAnimationFrame(() => {
            el.setSelectionRange(Math.max(lineStart, start - 4), Math.max(lineStart, end - 4));
          });
        }
      } else {
        insertAtCursor("    ");
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indentMatch = currentLine.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : "";
      const extraIndent = currentLine.trimEnd().endsWith(":") ? "    " : "";
      insertAtCursor(`\n${baseIndent}${extraIndent}`);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      {/* Editor Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-1.5">
        <div className="flex items-center gap-2 text-2xs font-semibold text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-success" />
          <span>main.py</span>
          <span className="hidden sm:inline">· Ctrl+Enter để chạy</span>
        </div>
        <div className="flex items-center gap-1.5">
          {starterCode !== undefined && !readOnly && value !== starterCode && (
            <button
              type="button"
              onClick={() => {
                onChange(starterCode);
                toast.info("Đã khôi phục code mẫu");
              }}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-2xs font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Khôi phục
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(value);
              toast.success("Đã sao chép code");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-2xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Copy className="h-3 w-3" />
            Chép
          </button>
        </div>
      </div>

      {/* Line numbers + Code textarea */}
      <div className="relative flex bg-background" style={{ minHeight }}>
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 shrink-0 select-none overflow-hidden border-r border-border/70 bg-muted/25 py-3 pr-2 text-right font-mono text-sm leading-6 tabular-nums text-muted-foreground sm:text-[13px]"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          aria-label={label}
          value={value}
          readOnly={readOnly}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          onChange={(e) => onChange(e.target.value)}
          style={{ minHeight }}
          className={cn(
            "w-full flex-1 resize-y overflow-x-auto whitespace-pre bg-transparent p-3 font-mono text-sm leading-6 text-foreground focus:outline-none sm:text-[13px]",
            readOnly && "opacity-80",
          )}
        />
      </div>

      {/* Mobile & Quick Symbol Toolbar */}
      {!readOnly && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border bg-muted/30 px-2.5 py-2">
          <span className="mr-1 shrink-0 text-2xs font-medium text-muted-foreground">
            Phím nhanh:
          </span>
          {QUICK_SYMBOLS.map((sym) => (
            <button
              key={sym.label}
              type="button"
              onClick={() => insertAtCursor(sym.insert, sym.cursorOffset)}
              className="min-h-8 min-w-8 shrink-0 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/10"
            >
              {sym.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
