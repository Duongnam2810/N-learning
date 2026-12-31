"use client";

import { Input } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ChoiceItem, PairItem, QuestionType } from "@/types/database";
import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw, X } from "lucide-react";
import { useMemo, useState } from "react";

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure order differs from original when possible (2+ items)
  if (arr.length > 1 && arr.every((v, idx) => v === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export interface QuestionInputProps {
  questionId: string;
  questionType: QuestionType;
  optionsJson: Record<string, unknown>;
  value: Record<string, unknown>;
  onChange: (nextValue: Record<string, unknown>) => void;
  disabled?: boolean;
}

export function QuestionInput({
  questionId,
  questionType,
  optionsJson,
  value,
  onChange,
  disabled = false,
}: QuestionInputProps) {
  switch (questionType) {
    case "single_choice":
      return (
        <SingleChoiceInput
          choices={(optionsJson.choices as ChoiceItem[]) || []}
          selectedId={(value.selected_id as string) || ""}
          onChange={(selected_id) => onChange({ selected_id })}
          disabled={disabled}
        />
      );
    case "multi_choice":
      return (
        <MultiChoiceInput
          choices={(optionsJson.choices as ChoiceItem[]) || []}
          selectedIds={(value.selected_ids as string[]) || []}
          onChange={(selected_ids) => onChange({ selected_ids })}
          disabled={disabled}
        />
      );
    case "true_false_group":
      return (
        <TrueFalseGroupInput
          statements={(optionsJson.statements as ChoiceItem[]) || []}
          answers={(value.answers as Record<string, boolean>) || {}}
          onChange={(answers) => onChange({ answers })}
          disabled={disabled}
        />
      );
    case "short_answer":
      return (
        <Input
          label="Câu trả lời của em"
          placeholder={(optionsJson.placeholder as string) || "Nhập câu trả lời..."}
          value={(value.text as string) || ""}
          onChange={(e) => onChange({ text: e.target.value })}
          disabled={disabled}
        />
      );
    case "drag_match":
      return (
        <DragMatchInput
          questionId={questionId}
          leftItems={(optionsJson.left_items as PairItem[]) || []}
          rightItems={(optionsJson.right_items as PairItem[]) || []}
          pairs={(value.pairs as Record<string, string>) || {}}
          onChange={(pairs) => onChange({ pairs })}
          disabled={disabled}
        />
      );
    case "drag_order":
      return (
        <DragOrderInput
          questionId={questionId}
          items={(optionsJson.items as PairItem[]) || []}
          displayStyle={(optionsJson.display_style as "steps" | "code_lines") || "steps"}
          orderedIds={(value.ordered_ids as string[]) || []}
          onChange={(ordered_ids) => onChange({ ordered_ids })}
          disabled={disabled}
        />
      );
    case "fill_blank":
      return (
        <FillBlankInput
          template={(optionsJson.template as string) || ""}
          inputMode={(optionsJson.input_mode as "type" | "word_bank") || "type"}
          wordBank={(optionsJson.word_bank as string[]) || []}
          blanks={(value.blanks as Record<string, string>) || {}}
          onChange={(blanks) => onChange({ blanks })}
          disabled={disabled}
        />
      );
    default:
      return (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          Dạng câu hỏi <code>{questionType}</code> sẽ được mở ở Giai đoạn 2.
        </p>
      );
  }
}

function SingleChoiceInput({
  choices,
  selectedId,
  onChange,
  disabled,
}: {
  choices: ChoiceItem[];
  selectedId: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2">
      {choices.map((choice, idx) => {
        const active = selectedId === choice.id;
        return (
          <button
            key={choice.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(choice.id)}
            className={cn(
              "flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors",
              active
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/40",
              disabled && "cursor-not-allowed opacity-70",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                active
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {String.fromCharCode(65 + idx)}
            </span>
            <span
              className="prose prose-sm max-w-none flex-1 dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: choice.html }}
            />
          </button>
        );
      })}
    </div>
  );
}

function MultiChoiceInput({
  choices,
  selectedIds,
  onChange,
  disabled,
}: {
  choices: ChoiceItem[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
}) {
  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((v) => v !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Có thể chọn nhiều đáp án đúng.</p>
      {choices.map((choice) => {
        const checked = selectedIds.includes(choice.id);
        return (
          <button
            key={choice.id}
            type="button"
            disabled={disabled}
            onClick={() => toggle(choice.id)}
            className={cn(
              "flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors",
              checked
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/40",
              disabled && "cursor-not-allowed opacity-70",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                checked
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-card text-transparent",
              )}
            >
              <Check className="h-3.5 w-3.5" />
            </span>
            <span
              className="prose prose-sm max-w-none flex-1 dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: choice.html }}
            />
          </button>
        );
      })}
    </div>
  );
}

function TrueFalseGroupInput({
  statements,
  answers,
  onChange,
  disabled,
}: {
  statements: ChoiceItem[];
  answers: Record<string, boolean>;
  onChange: (next: Record<string, boolean>) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2.5">
      {statements.map((st, idx) => {
        const val = answers[st.id];
        return (
          <div
            key={st.id}
            className="flex flex-col gap-2.5 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 text-sm">
              <span className="font-semibold text-primary">{String.fromCharCode(97 + idx)})</span>
              <span
                className="prose prose-sm max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: st.html }}
              />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...answers, [st.id]: true })}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  val === true
                    ? "border-success bg-success text-white"
                    : "border-border bg-card text-muted-foreground hover:border-success/50 hover:text-foreground",
                )}
              >
                Đúng
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...answers, [st.id]: false })}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  val === false
                    ? "border-destructive bg-destructive text-white"
                    : "border-border bg-card text-muted-foreground hover:border-destructive/50 hover:text-foreground",
                )}
              >
                Sai
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DragMatchInput({
  questionId,
  leftItems,
  rightItems,
  pairs,
  onChange,
  disabled,
}: {
  questionId: string;
  leftItems: PairItem[];
  rightItems: PairItem[];
  pairs: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  disabled: boolean;
}) {
  const shuffledRight = useMemo(
    () => deterministicShuffle(rightItems, `${questionId}-right`),
    [rightItems, questionId],
  );
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [draggedRightId, setDraggedRightId] = useState<string | null>(null);

  const usedRightIds = new Set(Object.values(pairs));
  const rightMap = useMemo(() => new Map(rightItems.map((r) => [r.id, r])), [rightItems]);

  function assignPair(leftId: string, rightId: string) {
    if (disabled) return;
    const next: Record<string, string> = {};
    // Ensure 1-to-1 mapping: remove rightId if previously used on another left slot
    for (const [k, v] of Object.entries(pairs)) {
      if (v !== rightId) next[k] = v;
    }
    next[leftId] = rightId;
    onChange(next);
    setSelectedRightId(null);
  }

  function removePair(leftId: string) {
    if (disabled) return;
    const next = { ...pairs };
    delete next[leftId];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        <strong>Máy tính:</strong> Kéo thẻ bên dưới thả vào ô ghép tương ứng.{" "}
        <strong>Điện thoại / Chạm:</strong> Chạm chọn 1 thẻ bên dưới, sau đó chạm vào ô muốn ghép.
      </p>

      {/* Left slots */}
      <div className="space-y-2">
        {leftItems.map((left) => {
          const matchedRightId = pairs[left.id];
          const matchedRight = matchedRightId ? rightMap.get(matchedRightId) : null;

          return (
            <div
              key={left.id}
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-disabled={disabled}
              aria-label={`Ô ghép cho: ${left.text}`}
              onDragOver={(e) => {
                if (!disabled) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const rid = e.dataTransfer.getData("text/plain") || draggedRightId;
                if (rid) assignPair(left.id, rid);
                setDraggedRightId(null);
              }}
              onClick={() => {
                if (selectedRightId) assignPair(left.id, selectedRightId);
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && selectedRightId && !disabled) {
                  e.preventDefault();
                  assignPair(left.id, selectedRightId);
                }
              }}
              className={cn(
                "grid grid-cols-1 items-center gap-2 rounded-lg border p-3 transition-colors sm:grid-cols-2",
                selectedRightId && !disabled
                  ? "cursor-pointer border-primary/50 bg-primary/8"
                  : "border-border bg-background",
              )}
            >
              <div className="text-sm font-medium text-foreground">{left.text}</div>

              <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-card px-3 py-2 text-sm">
                {matchedRight ? (
                  <>
                    <span className="font-medium text-primary">{matchedRight.text}</span>
                    {!disabled && (
                      <button
                        type="button"
                        aria-label={`Bỏ ghép ${matchedRight.text}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removePair(left.id);
                        }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-destructive-text"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {selectedRightId ? "Chạm hoặc nhấn Enter để thả thẻ đang chọn" : "Thả hoặc chạm để ghép..."}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right bank */}
      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Kho thẻ để ghép</span>
          {Object.keys(pairs).length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => {
                onChange({});
                setSelectedRightId(null);
              }}
              className="inline-flex items-center gap-1 text-2xs font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Ghép lại
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {shuffledRight.map((right) => {
            const isUsed = usedRightIds.has(right.id);
            const isSelected = selectedRightId === right.id;
            return (
              <button
                key={right.id}
                type="button"
                disabled={disabled || isUsed}
                draggable={!disabled && !isUsed}
                onDragStart={(e) => {
                  setDraggedRightId(right.id);
                  e.dataTransfer.setData("text/plain", right.id);
                }}
                onClick={() => setSelectedRightId(isSelected ? null : right.id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                  isUsed
                    ? "cursor-default border-border/50 bg-muted text-muted-foreground line-through opacity-50"
                    : isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "cursor-grab border-border bg-card text-foreground hover:border-primary/50",
                )}
              >
                <GripVertical className="h-3.5 w-3.5 opacity-60" />
                {right.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DragOrderInput({
  questionId,
  items,
  displayStyle,
  orderedIds,
  onChange,
  disabled,
}: {
  questionId: string;
  items: PairItem[];
  displayStyle: "steps" | "code_lines";
  orderedIds: string[];
  onChange: (next: string[]) => void;
  disabled: boolean;
}) {
  const defaultOrder = useMemo(
    () => deterministicShuffle(items, `${questionId}-order`).map((i) => i.id),
    [items, questionId],
  );
  const currentIds = orderedIds.length === items.length ? orderedIds : defaultOrder;
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  function moveItem(from: number, to: number) {
    if (disabled || to < 0 || to >= currentIds.length || from === to) return;
    const next = [...currentIds];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted-foreground">
        Kéo thả hoặc bấm nút mũi tên <strong>↑ / ↓</strong> để sắp xếp đúng thứ tự từ trên xuống dưới.
      </p>
      <div className="space-y-2">
        {currentIds.map((id, idx) => {
          const item = itemMap.get(id);
          if (!item) return null;
          return (
            <div
              key={id}
              draggable={!disabled}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                if (!disabled) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIdx !== null) moveItem(dragIdx, idx);
                setDragIdx(null);
              }}
              className={cn(
                "flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 transition-colors",
                !disabled && "cursor-grab hover:border-primary/40",
                dragIdx === idx && "border-primary bg-primary/5",
              )}
            >
              <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                {idx + 1}
              </span>
              <span
                className={cn(
                  "flex-1 text-sm text-foreground",
                  displayStyle === "code_lines" && "font-mono text-xs sm:text-sm",
                )}
              >
                {item.text}
              </span>
              {!disabled && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label="Di chuyển lên trên"
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground disabled:opacity-40 sm:h-8 sm:w-8"
                  >
                    <ArrowUp className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === currentIds.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label="Di chuyển xuống dưới"
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground disabled:opacity-40 sm:h-8 sm:w-8"
                  >
                    <ArrowDown className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FillBlankInput({
  template,
  inputMode,
  wordBank,
  blanks,
  onChange,
  disabled,
}: {
  template: string;
  inputMode: "type" | "word_bank";
  wordBank: string[];
  blanks: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  disabled: boolean;
}) {
  const tokens = useMemo(() => template.split(/(\{\{[a-zA-Z0-9_-]+\}\})/g), [template]);
  const blankIds = useMemo(
    () =>
      tokens
        .filter((t) => /^\{\{[a-zA-Z0-9_-]+\}\}$/.test(t))
        .map((t) => t.slice(2, -2)),
    [tokens],
  );
  const [activeBlank, setActiveBlank] = useState<string | null>(blankIds[0] || null);

  function setBlankVal(blankId: string, val: string) {
    if (disabled) return;
    onChange({ ...blanks, [blankId]: val });
  }

  function handlePickWord(word: string) {
    if (disabled) return;
    const target =
      activeBlank ||
      blankIds.find((bid) => !blanks[bid]) ||
      blankIds[0];
    if (!target) return;
    const next = { ...blanks, [target]: word };
    onChange(next);
    const nextEmpty = blankIds.find((bid) => bid !== target && !next[bid]);
    setActiveBlank(nextEmpty || null);
  }

  return (
    <div className="space-y-4">
      <div className="whitespace-pre-wrap rounded-xl border border-border bg-background p-4 font-mono text-sm leading-loose text-foreground">
        {tokens.map((tok, idx) => {
          const match = tok.match(/^\{\{([a-zA-Z0-9_-]+)\}\}$/);
          if (!match) {
            return <span key={idx}>{tok}</span>;
          }
          const bid = match[1];
          const currentVal = blanks[bid] || "";

          if (inputMode === "type") {
            return (
              <input
                key={`${bid}-${idx}`}
                type="text"
                disabled={disabled}
                value={currentVal}
                onChange={(e) => setBlankVal(bid, e.target.value)}
                placeholder={`(${bid})`}
                aria-label={`Ô điền ${bid}`}
                className="mx-1 inline-block w-36 rounded-md border border-primary/50 bg-card px-2 py-0.5 font-mono text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:w-44 sm:text-sm"
              />
            );
          }

          const isSelected = activeBlank === bid;
          return (
            <button
              key={`${bid}-${idx}`}
              type="button"
              disabled={disabled}
              onDragOver={(e) => {
                if (!disabled) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const word = e.dataTransfer.getData("text/plain");
                if (word) setBlankVal(bid, word);
              }}
              onClick={() => {
                if (currentVal && !disabled) {
                  setBlankVal(bid, "");
                  setActiveBlank(bid);
                } else {
                  setActiveBlank(bid);
                }
              }}
              className={cn(
                "mx-1 inline-flex min-w-[96px] items-center justify-center rounded-md border px-2.5 py-0.5 font-mono text-xs font-semibold transition-colors sm:text-sm",
                currentVal
                  ? "border-primary bg-primary/10 text-primary"
                  : isSelected
                    ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                    : "border-dashed border-muted-foreground/50 bg-card text-muted-foreground",
              )}
            >
              {currentVal || `Chọn (${bid})`}
            </button>
          );
        })}
      </div>

      {inputMode === "word_bank" && wordBank.length > 0 && (
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="mb-2 text-xs text-muted-foreground">
            Chạm (hoặc kéo) từ bên dưới để điền vào ô đang chọn. Chạm vào ô đã điền để xóa.
          </p>
          <div className="flex flex-wrap gap-2">
            {wordBank.map((word, idx) => (
              <button
                key={`${word}-${idx}`}
                type="button"
                disabled={disabled}
                draggable={!disabled}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", word)}
                onClick={() => handlePickWord(word)}
                className="rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5"
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
