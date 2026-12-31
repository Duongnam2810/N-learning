"use client";

import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { Badge, Button, Card, CardContent, Checkbox, Input, Select, Textarea } from "@/components/ui";
import { normalizePythonOutput, sha256Hex } from "@/lib/python/normalize";
import { pyodideRunner } from "@/lib/python/runner";
import {
  DIFFICULTY_LABELS,
  PILLAR_LABELS,
  QUESTION_TYPE_LABELS,
  type ChoiceItem,
  type CoursePillar,
  type PairItem,
  type PythonCheckerMode,
  type PythonVisibleTest,
  type Question,
  type QuestionDifficulty,
  type QuestionType,
} from "@/types/database";
import { Archive, CheckCircle2, Edit3, Play, Plus, Save, Search, Trash2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { archiveQuestionAction, saveQuestionAction } from "./actions";

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

const ACTIVE_TYPES: QuestionType[] = [
  "single_choice",
  "multi_choice",
  "true_false_group",
  "short_answer",
  "drag_match",
  "drag_order",
  "fill_blank",
  "python_practice",
];

export function QuestionsManager({ questions }: { questions: Question[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [pillarFilter, setPillarFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  const [isPending, startTransition] = useTransition();

  // Shared question fields
  const [pillar, setPillar] = useState<CoursePillar>("sgk_kntt");
  const [gradeLevel, setGradeLevel] = useState("6");
  const [questionType, setQuestionType] = useState<QuestionType>("single_choice");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("thong_hieu");
  const [promptHtml, setPromptHtml] = useState("");
  const [explanationHtml, setExplanationHtml] = useState("");
  const [tagsStr, setTagsStr] = useState("");

  // Type-specific fields
  const [choices, setChoices] = useState<ChoiceItem[]>([
    { id: "a", html: "" },
    { id: "b", html: "" },
    { id: "c", html: "" },
    { id: "d", html: "" },
  ]);
  const [singleCorrectId, setSingleCorrectId] = useState("a");
  const [multiCorrectIds, setMultiCorrectIds] = useState<string[]>(["a"]);

  const [tfStatements, setTfStatements] = useState<Array<{ id: string; html: string; answer: boolean }>>([
    { id: "s1", html: "", answer: true },
    { id: "s2", html: "", answer: false },
    { id: "s3", html: "", answer: true },
    { id: "s4", html: "", answer: false },
  ]);

  const [shortAccepted, setShortAccepted] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);

  const [matchPairs, setMatchPairs] = useState<Array<{ left: string; right: string }>>([
    { left: "", right: "" },
    { left: "", right: "" },
    { left: "", right: "" },
  ]);

  const [orderStyle, setOrderStyle] = useState<"steps" | "code_lines">("steps");
  const [orderItems, setOrderItems] = useState<string[]>(["", "", ""]);

  const [fillMode, setFillMode] = useState<"type" | "word_bank">("word_bank");
  const [fillTemplate, setFillTemplate] = useState("Công thức tính tổng là {{b1}} và trung bình là {{b2}}.");
  const [fillWordBank, setFillWordBank] = useState("=SUM(A1:A5), =AVERAGE(A1:A5), =MAX(A1:A5)");
  const [fillBlanksSpec, setFillBlanksSpec] = useState("b1: =SUM(A1:A5)\nb2: =AVERAGE(A1:A5)");

  // Python practice fields
  const [pyStarter, setPyStarter] = useState("n = int(input())\n# Viết code của em ở đây\n");
  const [pyReference, setPyReference] = useState("n = int(input())\nprint(n * (n + 1) // 2)\n");
  const [pyTimeLimit, setPyTimeLimit] = useState("3000");
  const [pyChecker, setPyChecker] = useState<PythonCheckerMode>("trimmed_lines");
  const [pyAllowSol, setPyAllowSol] = useState(true);
  const [pyVisibleTests, setPyVisibleTests] = useState<PythonVisibleTest[]>([
    { id: "vt1", stdin: "5\n", expected_output: "15", note: "Ví dụ mẫu 1" },
  ]);
  const [pyHiddenTests, setPyHiddenTests] = useState<
    Array<{ id: string; stdin: string; expected_output: string }>
  >([{ id: "ht1", stdin: "100\n", expected_output: "5050" }]);
  const [pyVerifying, setPyVerifying] = useState(false);
  const [pyVerifyMsg, setPyVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function openCreate() {
    setEditing(null);
    setPillar("sgk_kntt");
    setGradeLevel("6");
    setQuestionType("single_choice");
    setDifficulty("thong_hieu");
    setPromptHtml("");
    setExplanationHtml("");
    setTagsStr("");
    setChoices([
      { id: "a", html: "" },
      { id: "b", html: "" },
      { id: "c", html: "" },
      { id: "d", html: "" },
    ]);
    setSingleCorrectId("a");
    setMultiCorrectIds(["a"]);
    setTfStatements([
      { id: "s1", html: "", answer: true },
      { id: "s2", html: "", answer: false },
      { id: "s3", html: "", answer: true },
      { id: "s4", html: "", answer: false },
    ]);
    setShortAccepted("");
    setCaseSensitive(false);
    setMatchPairs([
      { left: "", right: "" },
      { left: "", right: "" },
      { left: "", right: "" },
    ]);
    setOrderStyle("steps");
    setOrderItems(["", "", ""]);
    setFillMode("word_bank");
    setFillTemplate("Công thức tính tổng là {{b1}} và trung bình là {{b2}}.");
    setFillWordBank("=SUM(A1:A5), =AVERAGE(A1:A5), =MAX(A1:A5)");
    setFillBlanksSpec("b1: =SUM(A1:A5)\nb2: =AVERAGE(A1:A5)");
    setPyStarter("n = int(input())\n# Viết code của em ở đây\n");
    setPyReference("n = int(input())\nprint(n * (n + 1) // 2)\n");
    setPyTimeLimit("3000");
    setPyChecker("trimmed_lines");
    setPyAllowSol(true);
    setPyVisibleTests([{ id: "vt1", stdin: "5\n", expected_output: "15", note: "Ví dụ mẫu 1" }]);
    setPyHiddenTests([{ id: "ht1", stdin: "100\n", expected_output: "5050" }]);
    setPyVerifyMsg(null);
    setFormOpen(true);
  }

  function openEdit(q: Question) {
    setEditing(q);
    setPillar(q.pillar);
    setGradeLevel(q.grade_level ? String(q.grade_level) : "");
    setQuestionType(q.question_type);
    setDifficulty(q.difficulty);
    setPromptHtml(q.prompt_html);
    setExplanationHtml(q.explanation_html || "");
    setTagsStr((q.tags || []).join(", "));

    const opt = q.options_json || {};
    const key = q.answer_key_json || {};

    if (q.question_type === "single_choice" || q.question_type === "multi_choice") {
      setChoices(((opt.choices as ChoiceItem[]) || []).length ? (opt.choices as ChoiceItem[]) : choices);
      setSingleCorrectId(String(key.correct_id || "a"));
      setMultiCorrectIds((key.correct_ids as string[]) || []);
    } else if (q.question_type === "true_false_group") {
      const stmts = (opt.statements as ChoiceItem[]) || [];
      const ans = (key.answers as Record<string, boolean>) || {};
      setTfStatements(
        stmts.map((s) => ({ id: s.id, html: s.html, answer: Boolean(ans[s.id]) })),
      );
    } else if (q.question_type === "short_answer") {
      setShortAccepted(((key.accepted_values as string[]) || []).join(" | "));
      setCaseSensitive(Boolean(opt.case_sensitive));
    } else if (q.question_type === "drag_match") {
      const lefts = (opt.left_items as PairItem[]) || [];
      const rights = new Map(((opt.right_items as PairItem[]) || []).map((r) => [r.id, r.text]));
      const pairs = (key.pairs as Record<string, string>) || {};
      setMatchPairs(lefts.map((l) => ({ left: l.text, right: rights.get(pairs[l.id]) || "" })));
    } else if (q.question_type === "drag_order") {
      const items = (opt.items as PairItem[]) || [];
      const orderedIds = (key.ordered_ids as string[]) || items.map((i) => i.id);
      const map = new Map(items.map((i) => [i.id, i.text]));
      setOrderStyle((opt.display_style as "steps" | "code_lines") || "steps");
      setOrderItems(orderedIds.map((id) => map.get(id) || ""));
    } else if (q.question_type === "fill_blank") {
      setFillMode((opt.input_mode as "type" | "word_bank") || "type");
      setFillTemplate(String(opt.template || ""));
      setFillWordBank(((opt.word_bank as string[]) || []).join(", "));
      setCaseSensitive(Boolean(opt.case_sensitive));
      const blanks = (key.blanks as Record<string, string[]>) || {};
      setFillBlanksSpec(
        Object.entries(blanks)
          .map(([k, vals]) => `${k}: ${vals.join(" | ")}`)
          .join("\n"),
      );
    } else if (q.question_type === "python_practice") {
      setPyStarter(String(opt.starter_code || ""));
      setPyReference(String(key.reference_solution || ""));
      setPyTimeLimit(String(opt.time_limit_ms ?? 3000));
      setPyChecker((opt.checker_mode as PythonCheckerMode) || "trimmed_lines");
      setPyAllowSol(Boolean(opt.allow_solution_after_pass ?? true));
      setPyVisibleTests(
        Array.isArray(opt.visible_tests) ? (opt.visible_tests as PythonVisibleTest[]) : [],
      );
      setPyHiddenTests(
        Array.isArray(key.hidden_tests)
          ? (key.hidden_tests as Array<{ id: string; stdin: string; expected_output: string }>)
          : [],
      );
      setPyVerifyMsg(null);
    }
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    let options_json: Record<string, unknown> = {};
    let answer_key_json: Record<string, unknown> = {};

    if (questionType === "single_choice") {
      const valid = choices.filter((c) => c.html.trim());
      options_json = { choices: valid };
      answer_key_json = { correct_id: singleCorrectId };
    } else if (questionType === "multi_choice") {
      const valid = choices.filter((c) => c.html.trim());
      options_json = { choices: valid };
      answer_key_json = { correct_ids: multiCorrectIds };
    } else if (questionType === "true_false_group") {
      options_json = {
        statements: tfStatements.map((s) => ({ id: s.id, html: s.html.trim() })),
      };
      answer_key_json = {
        answers: Object.fromEntries(tfStatements.map((s) => [s.id, s.answer])),
      };
    } else if (questionType === "short_answer") {
      const vals = shortAccepted
        .split("|")
        .map((v) => v.trim())
        .filter(Boolean);
      options_json = { placeholder: "Nhập đáp án...", case_sensitive: caseSensitive, trim_whitespace: true };
      answer_key_json = { accepted_values: vals };
    } else if (questionType === "drag_match") {
      const valid = matchPairs.filter((p) => p.left.trim() && p.right.trim());
      const left_items = valid.map((p, i) => ({ id: `l${i + 1}`, text: p.left.trim() }));
      const right_items = valid.map((p, i) => ({ id: `r${i + 1}`, text: p.right.trim() }));
      const pairs = Object.fromEntries(valid.map((_, i) => [`l${i + 1}`, `r${i + 1}`]));
      options_json = { left_items, right_items };
      answer_key_json = { pairs };
    } else if (questionType === "drag_order") {
      const valid = orderItems.map((t) => t.trim()).filter(Boolean);
      const items = valid.map((text, i) => ({ id: `i${i + 1}`, text }));
      options_json = { display_style: orderStyle, items };
      answer_key_json = { ordered_ids: items.map((i) => i.id) };
    } else if (questionType === "fill_blank") {
      const blanks: Record<string, string[]> = {};
      for (const line of fillBlanksSpec.split(/\r?\n/)) {
        const idx = line.indexOf(":");
        if (idx === -1) continue;
        const k = line.slice(0, idx).trim();
        const vals = line
          .slice(idx + 1)
          .split("|")
          .map((v) => v.trim())
          .filter(Boolean);
        if (k && vals.length > 0) blanks[k] = vals;
      }
      const word_bank =
        fillMode === "word_bank"
          ? fillWordBank
              .split(",")
              .map((w) => w.trim())
              .filter(Boolean)
          : [];
      options_json = {
        input_mode: fillMode,
        template: fillTemplate,
        word_bank,
        case_sensitive: caseSensitive,
      };
      answer_key_json = { blanks };
    } else if (questionType === "python_practice") {
      const validVisible = pyVisibleTests
        .filter((t) => t.expected_output.trim() !== "")
        .map((t, idx) => ({
          id: t.id || `vt${idx + 1}`,
          stdin: t.stdin || "",
          expected_output: t.expected_output,
          note: t.note || undefined,
        }));
      const validHidden = pyHiddenTests
        .filter((t) => t.expected_output.trim() !== "")
        .map((t, idx) => ({
          id: t.id || `ht${idx + 1}`,
          stdin: t.stdin || "",
          expected_output: t.expected_output,
        }));

      options_json = {
        mode: "standard",
        starter_code: pyStarter,
        time_limit_ms: Number(pyTimeLimit) || 3000,
        checker_mode: pyChecker,
        allow_solution_after_pass: pyAllowSol,
        visible_tests: validVisible,
      };
      answer_key_json = {
        reference_solution: pyReference,
        hidden_tests: validHidden,
      };
    }

    const tags = tagsStr
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    startTransition(async () => {
      const res = await saveQuestionAction({
        id: editing?.id,
        pillar,
        grade_level: gradeLevel ? Number(gradeLevel) : null,
        question_type: questionType,
        difficulty,
        prompt_html: promptHtml,
        options_json,
        answer_key_json,
        explanation_html: explanationHtml,
        tags,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(editing ? "Đã cập nhật câu hỏi" : "Đã thêm câu hỏi mới");
      setFormOpen(false);
      router.refresh();
    });
  }

  async function handleVerifyPythonReference() {
    if (!pyReference.trim()) {
      toast.error("Vui lòng nhập lời giải mẫu trước khi chạy thử");
      return;
    }
    setPyVerifying(true);
    setPyVerifyMsg(null);
    try {
      const validVisible = pyVisibleTests.filter((t) => t.expected_output.trim() !== "");
      const validHidden = pyHiddenTests.filter((t) => t.expected_output.trim() !== "");
      const hashedHidden = await Promise.all(
        validHidden.map(async (h, idx) => ({
          id: h.id || `ht${idx + 1}`,
          stdin: h.stdin || "",
          expected_sha256: await sha256Hex(normalizePythonOutput(h.expected_output, pyChecker)),
          checker_mode: pyChecker,
        })),
      );
      const suite = await pyodideRunner.runTestSuite(pyReference, validVisible, hashedHidden, {
        timeLimitMs: Number(pyTimeLimit) || 3000,
        checkerMode: pyChecker,
      });
      if (suite.isAllPassed) {
        setPyVerifyMsg({
          ok: true,
          text: `Lời giải mẫu PASS 100% (${suite.passedTests}/${suite.totalTests} test, ${suite.totalDurationMs}ms)! Sẵn sàng lưu.`,
        });
        toast.success("Lời giải mẫu đã vượt qua 100% bộ test!");
      } else {
        const failed = suite.results.find((r) => !r.passed);
        setPyVerifyMsg({
          ok: false,
          text: `Mới đạt ${suite.passedTests}/${suite.totalTests} test. Test lỗi đầu tiên: #${failed?.index ?? "?"} ${failed?.stderr ? `(${failed.stderr.slice(0, 120)})` : ""}`,
        });
        toast.error("Lời giải mẫu chưa vượt qua hết test case!");
      }
    } finally {
      setPyVerifying(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (pillarFilter !== "all" && item.pillar !== pillarFilter) return false;
      if (typeFilter !== "all" && item.question_type !== typeFilter) return false;
      if (q) {
        const hay = `${stripHtml(item.prompt_html)} ${(item.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questions, search, pillarFilter, typeFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Tìm câu hỏi"
            placeholder="Nội dung hoặc thẻ tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
          <Select
            label="Trụ cột"
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            options={[
              { value: "all", label: "Tất cả trụ cột" },
              ...(Object.keys(PILLAR_LABELS) as CoursePillar[]).map((k) => ({
                value: k,
                label: PILLAR_LABELS[k],
              })),
            ]}
          />
          <Select
            label="Dạng bài tập"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { value: "all", label: "Tất cả dạng câu hỏi" },
              ...ACTIVE_TYPES.map((k) => ({ value: k, label: QUESTION_TYPE_LABELS[k] })),
            ]}
          />
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tạo câu hỏi mới
        </Button>
      </div>

      {formOpen && (
        <Card className="border-primary/40">
          <CardContent className="pt-6">
            <h2 className="mb-4 text-base font-bold">
              {editing ? "Chỉnh sửa câu hỏi" : "Soạn câu hỏi tương tác mới"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Select
                  label="Trụ cột kiến thức"
                  value={pillar}
                  onChange={(e) => setPillar(e.target.value as CoursePillar)}
                  options={(Object.keys(PILLAR_LABELS) as CoursePillar[]).map((k) => ({
                    value: k,
                    label: PILLAR_LABELS[k],
                  }))}
                />
                <Select
                  label="Khối lớp"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  options={[
                    { value: "", label: "Chung (6–9)" },
                    { value: "6", label: "Lớp 6" },
                    { value: "7", label: "Lớp 7" },
                    { value: "8", label: "Lớp 8" },
                    { value: "9", label: "Lớp 9" },
                  ]}
                />
                <Select
                  label="Dạng câu hỏi"
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                  options={ACTIVE_TYPES.map((k) => ({ value: k, label: QUESTION_TYPE_LABELS[k] }))}
                />
                <Select
                  label="Mức độ"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                  options={(Object.keys(DIFFICULTY_LABELS) as QuestionDifficulty[]).map((k) => ({
                    value: k,
                    label: DIFFICULTY_LABELS[k],
                  }))}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Đề bài / Câu hỏi (hỗ trợ LaTeX $...$ và hình ảnh R2)
                </label>
                <RichTextEditor
                  key={`prompt-${editing?.id || "new"}`}
                  value={promptHtml}
                  onChange={setPromptHtml}
                />
              </div>

              {/* Type-specific builders */}
              {(questionType === "single_choice" || questionType === "multi_choice") && (
                <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Các phương án lựa chọn (tích chọn đáp án đúng)</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setChoices([
                          ...choices,
                          { id: String.fromCharCode(97 + choices.length), html: "" },
                        ])
                      }
                    >
                      + Thêm đáp án
                    </Button>
                  </div>
                  {choices.map((c, idx) => (
                    <div key={c.id} className="flex items-center gap-2">
                      {questionType === "single_choice" ? (
                        <input
                          type="radio"
                          name="singleCorrect"
                          checked={singleCorrectId === c.id}
                          onChange={() => setSingleCorrectId(c.id)}
                          className="h-4 w-4 accent-primary"
                        />
                      ) : (
                        <input
                          type="checkbox"
                          checked={multiCorrectIds.includes(c.id)}
                          onChange={(e) =>
                            setMultiCorrectIds(
                              e.target.checked
                                ? [...multiCorrectIds, c.id]
                                : multiCorrectIds.filter((x) => x !== c.id),
                            )
                          }
                          className="h-4 w-4 accent-primary"
                        />
                      )}
                      <span className="w-6 text-xs font-bold uppercase">{c.id}.</span>
                      <input
                        type="text"
                        value={c.html}
                        onChange={(e) =>
                          setChoices(
                            choices.map((item, i) =>
                              i === idx ? { ...item, html: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder={`Nội dung đáp án ${c.id.toUpperCase()}...`}
                        className="h-9 flex-1 rounded-lg border border-input bg-card px-3 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {questionType === "true_false_group" && (
                <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-sm font-semibold">4 Nhận định Đúng / Sai (chuẩn GDPT 2018)</p>
                  {tfStatements.map((st, idx) => (
                    <div key={st.id} className="flex flex-wrap items-center gap-2">
                      <span className="w-6 text-xs font-bold">{String.fromCharCode(97 + idx)})</span>
                      <input
                        type="text"
                        value={st.html}
                        onChange={(e) =>
                          setTfStatements(
                            tfStatements.map((s, i) =>
                              i === idx ? { ...s, html: e.target.value } : s,
                            ),
                          )
                        }
                        placeholder={`Nội dung ý ${idx + 1}...`}
                        className="h-9 min-w-[240px] flex-1 rounded-lg border border-input bg-card px-3 text-sm"
                      />
                      <select
                        value={st.answer ? "true" : "false"}
                        onChange={(e) =>
                          setTfStatements(
                            tfStatements.map((s, i) =>
                              i === idx ? { ...s, answer: e.target.value === "true" } : s,
                            ),
                          )
                        }
                        className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold"
                      >
                        <option value="true">Đúng</option>
                        <option value="false">Sai</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {questionType === "short_answer" && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                  <Input
                    label="Các đáp án chấp nhận (phân cách bằng dấu |)"
                    placeholder="Ví dụ: =MAX(D2:D40) | MAX(D2:D40)"
                    value={shortAccepted}
                    onChange={(e) => setShortAccepted(e.target.value)}
                  />
                  <Checkbox
                    label="Phân biệt chữ HOA / chữ thường"
                    checked={caseSensitive}
                    onChange={(e) => setCaseSensitive(e.target.checked)}
                  />
                </div>
              )}

              {questionType === "drag_match" && (
                <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">
                      Các cặp ghép đúng (hệ thống tự xáo trộn cột phải khi hiển thị)
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setMatchPairs([...matchPairs, { left: "", right: "" }])}
                    >
                      + Thêm cặp
                    </Button>
                  </div>
                  {matchPairs.map((pair, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-11">
                      <input
                        type="text"
                        value={pair.left}
                        onChange={(e) =>
                          setMatchPairs(
                            matchPairs.map((p, i) => (i === idx ? { ...p, left: e.target.value } : p)),
                          )
                        }
                        placeholder={`Mục trái #${idx + 1}`}
                        className="h-9 rounded-lg border border-input bg-card px-3 text-sm sm:col-span-5"
                      />
                      <input
                        type="text"
                        value={pair.right}
                        onChange={(e) =>
                          setMatchPairs(
                            matchPairs.map((p, i) =>
                              i === idx ? { ...p, right: e.target.value } : p,
                            ),
                          )
                        }
                        placeholder={`Mục phải tương ứng #${idx + 1}`}
                        className="h-9 rounded-lg border border-input bg-card px-3 text-sm sm:col-span-5"
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Xóa cặp"
                        onClick={() => setMatchPairs(matchPairs.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {questionType === "drag_order" && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      Nhập các bước / dòng code theo ĐÚNG THỨ TỰ từ trên xuống dưới
                    </p>
                    <div className="flex items-center gap-2">
                      <select
                        value={orderStyle}
                        onChange={(e) => setOrderStyle(e.target.value as "steps" | "code_lines")}
                        className="h-8 rounded-lg border border-input bg-card px-2 text-xs"
                      >
                        <option value="steps">Các bước thao tác / thuật toán</option>
                        <option value="code_lines">Các dòng code (Monospace)</option>
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setOrderItems([...orderItems, ""])}
                      >
                        + Thêm dòng
                      </Button>
                    </div>
                  </div>
                  {orderItems.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-primary">#{idx + 1}</span>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setOrderItems(orderItems.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        placeholder={`Nội dung vị trí thứ ${idx + 1}...`}
                        className="h-9 flex-1 rounded-lg border border-input bg-card px-3 font-mono text-xs sm:text-sm"
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Xóa dòng"
                        onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {questionType === "fill_blank" && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                  <Select
                    label="Chế độ điền chỗ trống"
                    value={fillMode}
                    onChange={(e) => setFillMode(e.target.value as "type" | "word_bank")}
                    options={[
                      { value: "word_bank", label: "Kéo / Chạm từ trong kho từ (Word Bank)" },
                      { value: "type", label: "Học sinh tự gõ trực tiếp (công thức Excel / từ khóa)" },
                    ]}
                  />
                  <Textarea
                    label="Đoạn văn / Code chứa thẻ {{b1}}, {{b2}}..."
                    rows={3}
                    className="font-mono text-xs"
                    value={fillTemplate}
                    onChange={(e) => setFillTemplate(e.target.value)}
                  />
                  {fillMode === "word_bank" && (
                    <Input
                      label="Kho thẻ từ (gồm cả từ đúng và từ nhiễu, cách nhau bằng dấu phẩy)"
                      value={fillWordBank}
                      onChange={(e) => setFillWordBank(e.target.value)}
                    />
                  )}
                  <Textarea
                    label="Đáp án cho từng chỗ trống (mỗi dòng dạng: b1: đáp án 1 | đáp án 2)"
                    rows={3}
                    className="font-mono text-xs"
                    value={fillBlanksSpec}
                    onChange={(e) => setFillBlanksSpec(e.target.value)}
                  />
                  <Checkbox
                    label="Phân biệt chữ HOA / chữ thường"
                    checked={caseSensitive}
                    onChange={(e) => setCaseSensitive(e.target.checked)}
                  />
                </div>
              )}

              {questionType === "python_practice" && (
                <div className="space-y-4 rounded-xl border border-primary/30 bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-primary">
                      Cấu hình Bài tập lập trình Python chấm test tự động
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={pyVerifying}
                      onClick={handleVerifyPythonReference}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Chạy thử lời giải mẫu với tất cả Test
                    </Button>
                  </div>

                  {pyVerifyMsg && (
                    <div
                      className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs font-medium ${
                        pyVerifyMsg.ok
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-destructive/40 bg-destructive/10 text-destructive"
                      }`}
                    >
                      {pyVerifyMsg.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>{pyVerifyMsg.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Input
                      label="Giới hạn thời gian / test (ms)"
                      type="number"
                      min={500}
                      max={10000}
                      value={pyTimeLimit}
                      onChange={(e) => setPyTimeLimit(e.target.value)}
                    />
                    <Select
                      label="Chế độ so khớp đầu ra"
                      value={pyChecker}
                      onChange={(e) => setPyChecker(e.target.value as PythonCheckerMode)}
                      options={[
                        { value: "trimmed_lines", label: "Chuẩn hóa khoảng trắng cuối dòng (Khuyên dùng)" },
                        { value: "exact", label: "Khớp chính xác từng ký tự" },
                      ]}
                    />
                    <div className="flex items-end pb-1">
                      <Checkbox
                        label="Mở lời giải mẫu sau khi HS pass 100%"
                        checked={pyAllowSol}
                        onChange={(e) => setPyAllowSol(e.target.checked)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <Textarea
                      label="Code khung khởi đầu cho học sinh (starter_code)"
                      rows={5}
                      className="font-mono text-xs"
                      value={pyStarter}
                      onChange={(e) => setPyStarter(e.target.value)}
                    />
                    <Textarea
                      label="Lời giải mẫu chuẩn (reference_solution — bảo mật)"
                      rows={5}
                      className="font-mono text-xs"
                      value={pyReference}
                      onChange={(e) => setPyReference(e.target.value)}
                    />
                  </div>

                  {/* Visible Tests */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">Test mẫu hiển thị (visible_tests)</p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setPyVisibleTests([
                            ...pyVisibleTests,
                            { id: `vt${pyVisibleTests.length + 1}`, stdin: "", expected_output: "", note: "" },
                          ])
                        }
                      >
                        + Thêm test mẫu
                      </Button>
                    </div>
                    {pyVisibleTests.map((vt, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-12">
                        <textarea
                          rows={2}
                          placeholder="Input (stdin)"
                          value={vt.stdin}
                          onChange={(e) =>
                            setPyVisibleTests(
                              pyVisibleTests.map((item, i) =>
                                i === idx ? { ...item, stdin: e.target.value } : item,
                              ),
                            )
                          }
                          className="rounded-md border border-input bg-background p-2 font-mono text-xs sm:col-span-4"
                        />
                        <textarea
                          rows={2}
                          placeholder="Output mong đợi (*)"
                          value={vt.expected_output}
                          onChange={(e) =>
                            setPyVisibleTests(
                              pyVisibleTests.map((item, i) =>
                                i === idx ? { ...item, expected_output: e.target.value } : item,
                              ),
                            )
                          }
                          className="rounded-md border border-input bg-background p-2 font-mono text-xs sm:col-span-4"
                        />
                        <input
                          type="text"
                          placeholder="Ghi chú ngắn"
                          value={vt.note || ""}
                          onChange={(e) =>
                            setPyVisibleTests(
                              pyVisibleTests.map((item, i) =>
                                i === idx ? { ...item, note: e.target.value } : item,
                              ),
                            )
                          }
                          className="h-9 rounded-md border border-input bg-background px-2 text-xs sm:col-span-3"
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Xóa test mẫu"
                          onClick={() => setPyVisibleTests(pyVisibleTests.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Hidden Tests */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">
                        Test ẩn chống học tủ / kiểm tra biên (hidden_tests — tự băm SHA-256)
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setPyHiddenTests([
                            ...pyHiddenTests,
                            { id: `ht${pyHiddenTests.length + 1}`, stdin: "", expected_output: "" },
                          ])
                        }
                      >
                        + Thêm test ẩn
                      </Button>
                    </div>
                    {pyHiddenTests.map((ht, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-12">
                        <textarea
                          rows={2}
                          placeholder="Input ẩn (stdin)"
                          value={ht.stdin}
                          onChange={(e) =>
                            setPyHiddenTests(
                              pyHiddenTests.map((item, i) =>
                                i === idx ? { ...item, stdin: e.target.value } : item,
                              ),
                            )
                          }
                          className="rounded-md border border-input bg-background p-2 font-mono text-xs sm:col-span-5"
                        />
                        <textarea
                          rows={2}
                          placeholder="Output ẩn mong đợi (*)"
                          value={ht.expected_output}
                          onChange={(e) =>
                            setPyHiddenTests(
                              pyHiddenTests.map((item, i) =>
                                i === idx ? { ...item, expected_output: e.target.value } : item,
                              ),
                            )
                          }
                          className="rounded-md border border-input bg-background p-2 font-mono text-xs sm:col-span-6"
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Xóa test ẩn"
                          onClick={() => setPyHiddenTests(pyHiddenTests.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Textarea
                label="Giải thích đáp án (hiện sau khi học sinh kiểm tra)"
                rows={2}
                value={explanationHtml}
                onChange={(e) => setExplanationHtml(e.target.value)}
              />

              <Input
                label="Thẻ phân loại (cách nhau bằng dấu phẩy)"
                placeholder="vd: tin-6, excel, keo-tha"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
              />

              <div className="flex items-center gap-2">
                <Button type="submit" isLoading={isPending}>
                  <Save className="h-4 w-4" />
                  Lưu vào Ngân hàng câu hỏi
                </Button>
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Hủy
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Question List */}
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="data-table w-full text-left text-sm">
              <thead>
                <tr>
                  <th>Nội dung câu hỏi</th>
                  <th>Trụ cột</th>
                  <th>Dạng</th>
                  <th>Mức độ</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((q) => (
                  <tr key={q.id}>
                    <td className="max-w-md">
                      <p className="line-clamp-2 text-xs font-medium text-foreground">
                        {stripHtml(q.prompt_html)}
                      </p>
                    </td>
                    <td>
                      <Badge variant="outline" className="text-2xs">
                        {PILLAR_LABELS[q.pillar]}
                      </Badge>
                    </td>
                    <td className="text-xs">{QUESTION_TYPE_LABELS[q.question_type]}</td>
                    <td className="text-xs text-muted-foreground">
                      {DIFFICULTY_LABELS[q.difficulty]}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          aria-label="Sửa câu hỏi"
                          onClick={() => openEdit(q)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          aria-label="Lưu trữ câu hỏi"
                          disabled={isPending}
                          onClick={() => {
                            if (!confirm("Lưu trữ (ẩn) câu hỏi này khỏi ngân hàng?")) return;
                            startTransition(async () => {
                              await archiveQuestionAction(q.id);
                              toast.success("Đã lưu trữ câu hỏi");
                              router.refresh();
                            });
                          }}
                        >
                          <Archive className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
