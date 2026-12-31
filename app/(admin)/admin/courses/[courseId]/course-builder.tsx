"use client";

import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { AttachmentUploader, type UploadedAttachment } from "@/components/lessons/file-uploader";
import { ISpringUploader } from "@/components/lessons/ispring-uploader";
import { Badge, Button, Card, CardContent, Checkbox, Input, Select, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  BLOCK_TYPE_LABELS,
  QUESTION_TYPE_LABELS,
  type Course,
  type CourseFinalTest,
  type CourseModule,
  type Lesson,
  type LessonAttachment,
  type LessonBlock,
  type LessonBlockType,
  type LessonCompletionRule,
  type Question,
  type TfScoringMode,
} from "@/types/database";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Layers,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteLessonAction,
  deleteLessonBlockAction,
  deleteModuleAction,
  reorderLessonBlocksAction,
  saveFinalTestAction,
  saveLessonAction,
  saveLessonBlockAction,
  saveModuleAction,
} from "./actions";

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function CourseBuilder({
  course,
  modules,
  lessons,
  blocks,
  attachments,
  questionBank,
  finalTest,
  finalTestQuestions,
}: {
  course: Course;
  modules: CourseModule[];
  lessons: Lesson[];
  blocks: LessonBlock[];
  attachments: LessonAttachment[];
  questionBank: Question[];
  finalTest: CourseFinalTest | null;
  finalTestQuestions: Array<{ question_id: string; points: number; sort_order: number }>;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"curriculum" | "final_test">("curriculum");
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id || "");
  const [isPending, startTransition] = useTransition();

  // Module form state
  const [modFormOpen, setModFormOpen] = useState(false);
  const [modTitle, setModTitle] = useState("");
  const [modDesc, setModDesc] = useState("");

  // Lesson create/edit modal state
  const [lessonFormOpen, setLessonFormOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonModId, setLessonModId] = useState(modules[0]?.id || "");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSummary, setLessonSummary] = useState("");
  const [lessonMinutes, setLessonMinutes] = useState("15");
  const [lessonEnrichment, setLessonEnrichment] = useState(false);
  const [lessonRule, setLessonRule] = useState<LessonCompletionRule>("manual");
  const [lessonPublished, setLessonPublished] = useState(true);
  const [lessonAttachments, setLessonAttachments] = useState<UploadedAttachment[]>([]);

  // Block create/edit state
  const [blockFormOpen, setBlockFormOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<LessonBlock | null>(null);
  const [blockType, setBlockType] = useState<LessonBlockType>("rich_text");
  const [blockTitle, setBlockTitle] = useState("");
  const [blockHtml, setBlockHtml] = useState("");
  const [blockVariant, setBlockVariant] = useState("enrichment");
  const [blockVideoProvider, setBlockVideoProvider] = useState("youtube");
  const [blockVideoUrl, setBlockVideoUrl] = useState("");
  const [blockIspringUrl, setBlockIspringUrl] = useState("");
  const [blockIspringPrefix, setBlockIspringPrefix] = useState("");
  const [blockQuestionId, setBlockQuestionId] = useState("");
  const [blockHint, setBlockHint] = useState("");
  const [blockRequired, setBlockRequired] = useState(true);
  const [blockPythonCode, setBlockPythonCode] = useState("print('Xin chào N-learning!')");
  const [blockPythonMode, setBlockPythonMode] = useState("standard");
  const [blockPracticeStarterUrl, setBlockPracticeStarterUrl] = useState("");
  const [blockPracticeSolutionUrl, setBlockPracticeSolutionUrl] = useState("");
  const [blockPracticeRubricText, setBlockPracticeRubricText] = useState(
    "Trình bày sạch đẹp, đúng bố cục | 3\nSử dụng đúng công thức / kỹ thuật yêu cầu | 4\nHoàn chỉnh, không lỗi | 3",
  );

  // Final Test state
  const [ftTitle, setFtTitle] = useState(
    finalTest?.title || `Bài Test tổng hợp cuối khóa — ${course.title}`,
  );
  const [ftDesc, setFtDesc] = useState(
    finalTest?.description || "Đạt ≥ 80% điểm để đủ điều kiện nhận Chứng chỉ hoàn thành khóa học.",
  );
  const [ftPassPct, setFtPassPct] = useState(String(finalTest?.pass_percent ?? 80));
  const [ftMinutes, setFtMinutes] = useState(
    finalTest?.time_limit_minutes ? String(finalTest.time_limit_minutes) : "20",
  );
  const [ftShuffleQ, setFtShuffleQ] = useState(finalTest?.shuffle_questions ?? true);
  const [ftTfMode, setFtTfMode] = useState<TfScoringMode>(
    finalTest?.tf_scoring_mode ?? "gdpt_stepped",
  );
  const [ftPublished, setFtPublished] = useState(finalTest?.is_published ?? false);
  const [ftSelected, setFtSelected] = useState<Array<{ question_id: string; points: number }>>(
    finalTestQuestions.map((q) => ({ question_id: q.question_id, points: q.points })),
  );

  const selectedLesson = lessons.find((l) => l.id === selectedLessonId) || null;
  const lessonBlocks = blocks
    .filter((b) => b.lesson_id === selectedLessonId)
    .sort((a, b) => a.sort_order - b.sort_order);

  const nonPythonQuestions = questionBank.filter((q) => q.question_type !== "python_practice");

  function openCreateLesson(moduleId: string) {
    setEditingLesson(null);
    setLessonModId(moduleId);
    setLessonTitle("");
    setLessonSummary("");
    setLessonMinutes("15");
    setLessonEnrichment(false);
    setLessonRule("manual");
    setLessonPublished(true);
    setLessonAttachments([]);
    setLessonFormOpen(true);
  }

  function openEditLesson(l: Lesson) {
    setEditingLesson(l);
    setLessonModId(l.module_id);
    setLessonTitle(l.title);
    setLessonSummary(l.summary || "");
    setLessonMinutes(String(l.estimated_minutes));
    setLessonEnrichment(l.has_enrichment);
    setLessonRule(l.completion_rule);
    setLessonPublished(l.is_published);
    setLessonAttachments(
      attachments
        .filter((a) => a.lesson_id === l.id)
        .map((a) => ({
          id: a.id,
          attachment_role: a.attachment_role,
          title: a.title,
          file_url: a.file_url,
          storage_key: a.storage_key,
          mime_type: a.mime_type,
          file_size_bytes: a.file_size_bytes,
        })),
    );
    setLessonFormOpen(true);
  }

  function openCreateBlock(type: LessonBlockType = "rich_text") {
    setEditingBlock(null);
    setBlockType(type);
    setBlockTitle("");
    setBlockHtml("");
    setBlockVariant("enrichment");
    setBlockVideoProvider("youtube");
    setBlockVideoUrl("");
    setBlockIspringUrl("");
    setBlockIspringPrefix("");
    setBlockQuestionId(nonPythonQuestions[0]?.id || "");
    setBlockHint("");
    setBlockRequired(true);
    setBlockPythonCode("print('Xin chào N-learning!')");
    setBlockPythonMode("standard");
    setBlockFormOpen(true);
  }

  function openEditBlock(b: LessonBlock) {
    const p = b.payload_json || {};
    setEditingBlock(b);
    setBlockType(b.block_type);
    setBlockTitle(b.title || "");
    setBlockHtml(String(p.html || p.instructions_html || p.scenario_html || ""));
    setBlockVariant(String(p.variant || "enrichment"));
    setBlockVideoProvider(String(p.provider || "youtube"));
    setBlockVideoUrl(String(p.url || ""));
    setBlockIspringUrl(String(p.entry_url || ""));
    setBlockIspringPrefix(String(p.storage_prefix || ""));
    setBlockQuestionId(b.question_id || "");
    setBlockHint(String(p.hint || ""));
    setBlockRequired(Boolean(p.required_for_completion ?? true));
    setBlockPythonCode(String(p.starter_code || ""));
    setBlockPythonMode(String(p.mode || "standard"));
    setBlockFormOpen(true);
  }

  function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveModuleAction({
        course_id: course.id,
        title: modTitle,
        description: modDesc,
        sort_order: modules.length + 1,
        is_published: true,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã thêm chương mới");
        setModTitle("");
        setModDesc("");
        setModFormOpen(false);
        router.refresh();
      }
    });
  }

  function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveLessonAction({
        id: editingLesson?.id,
        course_id: course.id,
        module_id: lessonModId,
        title: lessonTitle,
        summary: lessonSummary,
        estimated_minutes: Number(lessonMinutes) || 15,
        has_enrichment: lessonEnrichment,
        completion_rule: lessonRule,
        xp_reward: 20,
        sort_order:
          editingLesson?.sort_order ??
          lessons.filter((l) => l.module_id === lessonModId).length + 1,
        is_published: lessonPublished,
        attachments: lessonAttachments,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success(editingLesson ? "Đã cập nhật bài học" : "Đã tạo bài học mới");
        setLessonFormOpen(false);
        if (res.lessonId) setSelectedLessonId(res.lessonId);
        router.refresh();
      }
    });
  }

  function handleSaveBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLesson) return;

    let payload_json: Record<string, unknown> = {};
    let question_id: string | null = null;

    switch (blockType) {
      case "rich_text":
        payload_json = { html: blockHtml };
        break;
      case "callout_enrichment":
        payload_json = {
          variant: blockVariant,
          heading: blockTitle || "Mở rộng & Nâng cao",
          html: blockHtml,
        };
        break;
      case "video":
        payload_json = { provider: blockVideoProvider, url: blockVideoUrl };
        break;
      case "ispring":
        payload_json = {
          entry_url: blockIspringUrl,
          storage_prefix: blockIspringPrefix,
        };
        break;
      case "attachments":
        payload_json = {
          description: blockHtml || "Tải file mẫu thực hành và đối chiếu bài giải.",
        };
        break;
      case "quick_exercise":
        if (!blockQuestionId) {
          toast.error("Vui lòng chọn 1 câu hỏi trong Ngân hàng câu hỏi");
          return;
        }
        question_id = blockQuestionId;
        payload_json = {
          required_for_completion: blockRequired,
          hint: blockHint || null,
        };
        break;
      case "python_playground":
        payload_json = {
          mode: blockPythonMode,
          starter_code: blockPythonCode,
          default_stdin: "",
          readonly: false,
          instructions_html: blockHtml,
        };
        break;
      case "prompt_lab":
        payload_json = {
          scenario_html: blockHtml,
          target_criteria: ["Nêu rõ vai trò", "Có ngữ cảnh cụ thể", "Định dạng đầu ra rõ ràng"],
        };
        break;
      case "nocode_ai_lab":
        payload_json = {
          lab_mode: "image_classifier",
          default_classes: ["Nhãn 1", "Nhãn 2"],
          instructions_html: blockHtml,
        };
        break;
      case "practice_assignment": {
        const rubric_json = blockPracticeRubricText
          .split(/\r?\n/)
          .map((line, i) => {
            const [t, pts] = line.split("|").map((s) => s.trim());
            if (!t) return null;
            return { id: `c${i + 1}`, title: t, points: Number(pts) || 2 };
          })
          .filter(Boolean);
        payload_json = {
          practice_assignment_id:
            typeof editingBlock?.payload_json?.practice_assignment_id === "string"
              ? editingBlock.payload_json.practice_assignment_id
              : undefined,
          instructions_html: blockHtml,
          starter_file_url: blockPracticeStarterUrl.trim() || null,
          solution_file_url: blockPracticeSolutionUrl.trim() || null,
          rubric_json,
        };
        break;
      }
    }

    startTransition(async () => {
      const res = await saveLessonBlockAction({
        id: editingBlock?.id,
        course_id: course.id,
        lesson_id: selectedLesson.id,
        block_type: blockType,
        title: blockTitle,
        payload_json,
        question_id,
        sort_order: editingBlock?.sort_order ?? lessonBlocks.length + 1,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success(editingBlock ? "Đã cập nhật khối nội dung" : "Đã thêm khối mới");
        setBlockFormOpen(false);
        router.refresh();
      }
    });
  }

  function moveBlock(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= lessonBlocks.length) return;
    const ids = lessonBlocks.map((b) => b.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    startTransition(async () => {
      await reorderLessonBlocksAction(course.id, ids);
      router.refresh();
    });
  }

  function handleSaveFinalTest(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveFinalTestAction({
        course_id: course.id,
        title: ftTitle,
        description: ftDesc,
        pass_percent: Number(ftPassPct) || 80,
        time_limit_minutes: ftMinutes ? Number(ftMinutes) : null,
        shuffle_questions: ftShuffleQ,
        shuffle_options: true,
        tf_scoring_mode: ftTfMode,
        xp_reward: 100,
        is_published: ftPublished,
        questions: ftSelected,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã lưu cấu hình Bài Test cuối khóa!");
        router.refresh();
      }
    });
  }

  function toggleFtQuestion(qid: string) {
    const exists = ftSelected.some((x) => x.question_id === qid);
    if (exists) {
      setFtSelected(ftSelected.filter((x) => x.question_id !== qid));
    } else {
      setFtSelected([...ftSelected, { question_id: qid, points: 1 }]);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Danh sách khóa học
        </Link>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "curriculum" ? "default" : "outline"}
            onClick={() => setActiveTab("curriculum")}
          >
            <Layers className="h-4 w-4" />
            Chương & Bài giảng theo khối
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "final_test" ? "default" : "outline"}
            onClick={() => setActiveTab("final_test")}
          >
            <ClipboardCheck className="h-4 w-4" />
            Bài Test cuối khóa ({ftSelected.length} câu)
          </Button>
        </div>
      </div>

      {activeTab === "curriculum" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Modules & Lessons Tree */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Cấu trúc khóa học
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setModFormOpen(!modFormOpen)}
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm chương
              </Button>
            </div>

            {modFormOpen && (
              <Card className="border-primary/40">
                <CardContent className="pt-4">
                  <form onSubmit={handleSaveModule} className="space-y-3">
                    <Input
                      label="Tên chương / chủ đề"
                      value={modTitle}
                      onChange={(e) => setModTitle(e.target.value)}
                      required
                    />
                    <Input
                      label="Mô tả ngắn"
                      value={modDesc}
                      onChange={(e) => setModDesc(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" isLoading={isPending}>
                        Lưu chương
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setModFormOpen(false)}
                      >
                        Hủy
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="space-y-3">
              {modules.map((mod) => {
                const modLessons = lessons.filter((l) => l.module_id === mod.id);
                return (
                  <Card key={mod.id}>
                    <CardContent className="space-y-2.5 pt-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-foreground">{mod.title}</h3>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openCreateLesson(mod.id)}
                            title="Thêm bài học"
                            aria-label={`Thêm bài học cho ${mod.title}`}
                            className="rounded-md p-1 text-primary hover:bg-primary/10"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa chương ${mod.title}`}
                            onClick={() => {
                              if (!confirm(`Xóa chương "${mod.title}" và các bài bên trong?`)) return;
                              startTransition(async () => {
                                await deleteModuleAction(mod.id, course.id);
                                router.refresh();
                              });
                            }}
                            className="rounded-md p-1 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {modLessons.map((l) => (
                          <div
                            key={l.id}
                            className={cn(
                              "flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs transition-colors",
                              selectedLessonId === l.id
                                ? "border-primary bg-primary/10 font-semibold text-primary"
                                : "border-border bg-background hover:bg-muted/50",
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLessonId(l.id);
                                setBlockFormOpen(false);
                              }}
                              className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                            >
                              <BookOpen className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{l.title}</span>
                            </button>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                aria-label="Sửa bài học"
                                onClick={() => openEditLesson(l)}
                                className="rounded p-1 text-muted-foreground hover:text-foreground"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Xóa bài học"
                                onClick={() => {
                                  if (!confirm(`Xóa bài học "${l.title}"?`)) return;
                                  startTransition(async () => {
                                    await deleteLessonAction(l.id, course.id);
                                    if (selectedLessonId === l.id) setSelectedLessonId("");
                                    router.refresh();
                                  });
                                }}
                                className="rounded p-1 text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                        {modLessons.length === 0 && (
                          <p className="text-xs italic text-muted-foreground">Chưa có bài học.</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right: Lesson Metadata Form OR Block Builder */}
          <div className="space-y-4 lg:col-span-8">
            {lessonFormOpen && (
              <Card className="border-primary/40">
                <CardContent className="space-y-4 pt-5">
                  <h2 className="text-base font-bold">
                    {editingLesson ? `Sửa bài học: ${editingLesson.title}` : "Tạo bài học mới"}
                  </h2>
                  <form onSubmit={handleSaveLesson} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Select
                        label="Thuộc chương"
                        value={lessonModId}
                        onChange={(e) => setLessonModId(e.target.value)}
                        options={modules.map((m) => ({ value: m.id, label: m.title }))}
                      />
                      <Input
                        label="Tiêu đề bài học"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        required
                      />
                    </div>
                    <Textarea
                      label="Tóm tắt bài học"
                      rows={2}
                      value={lessonSummary}
                      onChange={(e) => setLessonSummary(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <Input
                        label="Thời lượng (phút)"
                        type="number"
                        value={lessonMinutes}
                        onChange={(e) => setLessonMinutes(e.target.value)}
                      />
                      <Select
                        label="Điều kiện hoàn thành"
                        value={lessonRule}
                        onChange={(e) => setLessonRule(e.target.value as LessonCompletionRule)}
                        options={[
                          { value: "manual", label: "Học sinh tự đánh dấu" },
                          { value: "all_exercises", label: "Phải đúng hết bài tập bắt buộc" },
                        ]}
                      />
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <Checkbox
                        label="Gắn nhãn có mục Mở rộng & Nâng cao"
                        checked={lessonEnrichment}
                        onChange={(e) => setLessonEnrichment(e.target.checked)}
                      />
                      <Checkbox
                        label="Xuất bản cho học sinh"
                        checked={lessonPublished}
                        onChange={(e) => setLessonPublished(e.target.checked)}
                      />
                    </div>

                    <div className="rounded-lg border border-border bg-muted/20 p-3">
                      <AttachmentUploader
                        attachments={lessonAttachments}
                        onChange={setLessonAttachments}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Button type="submit" isLoading={isPending}>
                        <Save className="h-4 w-4" />
                        Lưu bài học
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setLessonFormOpen(false)}
                      >
                        Đóng
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {!selectedLesson ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  Chọn 1 bài học bên trái (hoặc bấm dấu + trên chương) để bắt đầu soạn các khối nội
                  dung.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                    <div>
                      <h2 className="text-lg font-bold">{selectedLesson.title}</h2>
                      <p className="text-xs text-muted-foreground">
                        {lessonBlocks.length} khối nội dung ·{" "}
                        {selectedLesson.is_published ? "Đã xuất bản" : "Bản nháp"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/learn/${course.slug}/${selectedLesson.slug}`}
                        target="_blank"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-muted"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Xem thử bài học
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEditLesson(selectedLesson)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Cài đặt & File đính kèm
                      </Button>
                      <Button type="button" size="sm" onClick={() => openCreateBlock("rich_text")}>
                        <Plus className="h-3.5 w-3.5" />
                        Thêm khối nội dung
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {blockFormOpen && (
                  <Card className="border-primary/40">
                    <CardContent className="space-y-4 pt-5">
                      <h3 className="text-base font-bold">
                        {editingBlock ? "Chỉnh sửa khối nội dung" : "Thêm khối nội dung mới"}
                      </h3>
                      <form onSubmit={handleSaveBlock} className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Select
                            label="Loại khối"
                            value={blockType}
                            onChange={(e) => setBlockType(e.target.value as LessonBlockType)}
                            options={(Object.keys(BLOCK_TYPE_LABELS) as LessonBlockType[]).map(
                              (k) => ({ value: k, label: BLOCK_TYPE_LABELS[k] }),
                            )}
                          />
                          <Input
                            label="Tiêu đề khối (tùy chọn)"
                            value={blockTitle}
                            onChange={(e) => setBlockTitle(e.target.value)}
                          />
                        </div>

                        {(blockType === "rich_text" || blockType === "callout_enrichment") && (
                          <div className="space-y-3">
                            {blockType === "callout_enrichment" && (
                              <Select
                                label="Kiểu hộp nổi bật"
                                value={blockVariant}
                                onChange={(e) => setBlockVariant(e.target.value)}
                                options={[
                                  { value: "enrichment", label: "Mở rộng & Nâng cao (SGK)" },
                                  { value: "tip", label: "Mẹo thực hành" },
                                  { value: "warning", label: "Lưu ý quan trọng" },
                                  { value: "note", label: "Ghi chú" },
                                ]}
                              />
                            )}
                            <div>
                              <label className="mb-1.5 block text-sm font-medium">
                                Nội dung (hỗ trợ công thức LaTeX $...$ và $$...$$)
                              </label>
                              <RichTextEditor
                                key={`${editingBlock?.id || "new"}-${blockType}`}
                                value={blockHtml}
                                onChange={setBlockHtml}
                              />
                            </div>
                          </div>
                        )}

                        {blockType === "video" && (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <Select
                              label="Nguồn video"
                              value={blockVideoProvider}
                              onChange={(e) => setBlockVideoProvider(e.target.value)}
                              options={[
                                { value: "youtube", label: "YouTube" },
                                { value: "r2", label: "URL MP4 trực tiếp (R2)" },
                              ]}
                            />
                            <div className="sm:col-span-2">
                              <Input
                                label="Đường dẫn Video"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={blockVideoUrl}
                                onChange={(e) => setBlockVideoUrl(e.target.value)}
                                required
                              />
                            </div>
                          </div>
                        )}

                        {blockType === "ispring" && (
                          <ISpringUploader
                            entryUrl={blockIspringUrl}
                            storagePrefix={blockIspringPrefix}
                            onChange={({ entryUrl, storagePrefix }) => {
                              setBlockIspringUrl(entryUrl);
                              setBlockIspringPrefix(storagePrefix);
                            }}
                          />
                        )}

                        {blockType === "quick_exercise" && (
                          <div className="space-y-3">
                            <Select
                              label="Chọn câu hỏi từ Ngân hàng câu hỏi (gồm cả Python tự chấm)"
                              value={blockQuestionId}
                              onChange={(e) => setBlockQuestionId(e.target.value)}
                              options={[
                                { value: "", label: "-- Chọn câu hỏi --" },
                                ...questionBank.map((q) => ({
                                  value: q.id,
                                  label: `[${QUESTION_TYPE_LABELS[q.question_type]}] ${stripHtml(q.prompt_html).slice(0, 75)}`,
                                })),
                              ]}
                            />
                            <Input
                              label="Gợi ý ngắn (học sinh có thể bấm xem nếu bí)"
                              value={blockHint}
                              onChange={(e) => setBlockHint(e.target.value)}
                            />
                            <Checkbox
                              label="Bắt buộc làm đúng khi bài đặt quy tắc 'all_exercises'"
                              checked={blockRequired}
                              onChange={(e) => setBlockRequired(e.target.checked)}
                            />
                          </div>
                        )}

                        {blockType === "python_playground" && (
                          <div className="space-y-3">
                            <Select
                              label="Chế độ Python"
                              value={blockPythonMode}
                              onChange={(e) => setBlockPythonMode(e.target.value)}
                              options={[
                                { value: "standard", label: "Standard Console (print / input)" },
                                { value: "turtle", label: "Đồ họa Turtle Canvas" },
                              ]}
                            />
                            <Textarea
                              label="Đoạn code khởi đầu (starter_code)"
                              rows={5}
                              className="font-mono text-xs"
                              value={blockPythonCode}
                              onChange={(e) => setBlockPythonCode(e.target.value)}
                            />
                            <Textarea
                              label="Hướng dẫn thực hành ngắn (HTML)"
                              rows={2}
                              value={blockHtml}
                              onChange={(e) => setBlockHtml(e.target.value)}
                            />
                          </div>
                        )}

                        {blockType === "practice_assignment" && (
                          <div className="space-y-3 rounded-xl border border-info/30 bg-muted/20 p-4">
                            <Textarea
                              label="Yêu cầu chi tiết bài thực hành (HTML)"
                              rows={3}
                              value={blockHtml}
                              onChange={(e) => setBlockHtml(e.target.value)}
                            />
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <Input
                                label="URL File mẫu khởi đầu (tùy chọn)"
                                placeholder="https://..."
                                value={blockPracticeStarterUrl}
                                onChange={(e) => setBlockPracticeStarterUrl(e.target.value)}
                              />
                              <Input
                                label="URL File bài giải đối chiếu cho HS tự do (tùy chọn)"
                                placeholder="https://..."
                                value={blockPracticeSolutionUrl}
                                onChange={(e) => setBlockPracticeSolutionUrl(e.target.value)}
                              />
                            </div>
                            <Textarea
                              label="Bảng tiêu chí đánh giá (mỗi dòng: Tên tiêu chí | Số điểm)"
                              rows={3}
                              className="font-mono text-xs"
                              value={blockPracticeRubricText}
                              onChange={(e) => setBlockPracticeRubricText(e.target.value)}
                            />
                          </div>
                        )}

                        {(blockType === "attachments" ||
                          blockType === "prompt_lab" ||
                          blockType === "nocode_ai_lab") && (
                          <Textarea
                            label="Mô tả / Tình huống hướng dẫn"
                            rows={3}
                            value={blockHtml}
                            onChange={(e) => setBlockHtml(e.target.value)}
                          />
                        )}

                        <div className="flex items-center gap-2">
                          <Button type="submit" isLoading={isPending}>
                            <Save className="h-4 w-4" />
                            Lưu khối nội dung
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setBlockFormOpen(false)}
                          >
                            Hủy
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {/* Ordered list of blocks */}
                <div className="space-y-2.5">
                  {lessonBlocks.map((b, idx) => (
                    <Card key={b.id}>
                      <CardContent className="flex items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                              {idx + 1}
                            </span>
                            <Badge variant="outline" className="text-2xs">
                              {BLOCK_TYPE_LABELS[b.block_type]}
                            </Badge>
                            <span className="truncate text-sm font-semibold">
                              {b.title || "(Không tiêu đề)"}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label="Lên trên"
                            disabled={idx === 0 || isPending}
                            onClick={() => moveBlock(idx, -1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label="Xuống dưới"
                            disabled={idx === lessonBlocks.length - 1 || isPending}
                            onClick={() => moveBlock(idx, 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label="Sửa khối"
                            onClick={() => openEditBlock(b)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label="Xóa khối"
                            disabled={isPending}
                            onClick={() => {
                              if (!confirm("Xóa khối nội dung này?")) return;
                              startTransition(async () => {
                                await deleteLessonBlockAction(b.id, course.id);
                                router.refresh();
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {lessonBlocks.length === 0 && (
                    <Card>
                      <CardContent className="py-8 text-center text-sm text-muted-foreground">
                        Bài học chưa có khối nội dung nào. Bấm{" "}
                        <strong>&quot;Thêm khối nội dung&quot;</strong> để bắt đầu soạn!
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Tab 2: Course Final Test Builder */
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSaveFinalTest} className="space-y-5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Input
                  label="Tiêu đề Bài Test cuối khóa"
                  value={ftTitle}
                  onChange={(e) => setFtTitle(e.target.value)}
                  required
                />
                <Input
                  label="Mô tả ngắn"
                  value={ftDesc}
                  onChange={(e) => setFtDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Input
                  label="Điểm đạt chuẩn (%)"
                  type="number"
                  min={1}
                  max={100}
                  value={ftPassPct}
                  onChange={(e) => setFtPassPct(e.target.value)}
                />
                <Input
                  label="Thời gian gợi ý (phút)"
                  type="number"
                  value={ftMinutes}
                  onChange={(e) => setFtMinutes(e.target.value)}
                />
                <Select
                  label="Cách chấm Đúng/Sai 4 ý"
                  value={ftTfMode}
                  onChange={(e) => setFtTfMode(e.target.value as TfScoringMode)}
                  options={[
                    { value: "gdpt_stepped", label: "GDPT 2018 (10/25/50/100%)" },
                    { value: "equal_25", label: "Chia đều 25% mỗi ý" },
                  ]}
                />
                <div className="flex flex-col justify-end gap-2">
                  <Checkbox
                    label="Xáo trộn thứ tự câu"
                    checked={ftShuffleQ}
                    onChange={(e) => setFtShuffleQ(e.target.checked)}
                  />
                  <Checkbox
                    label="Mở Bài Test cho học sinh"
                    checked={ftPublished}
                    onChange={(e) => setFtPublished(e.target.checked)}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">
                    Chọn câu hỏi đưa vào Bài Test ({ftSelected.length} câu đã chọn)
                  </h3>
                  <Link href="/admin/questions" className="text-xs font-medium text-primary hover:underline">
                    + Thêm câu hỏi vào Ngân hàng
                  </Link>
                </div>

                <div className="max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {nonPythonQuestions.map((q) => {
                    const sel = ftSelected.find((x) => x.question_id === q.id);
                    return (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={Boolean(sel)}
                            onChange={() => toggleFtQuestion(q.id)}
                            className="mt-1 h-4 w-4 accent-primary"
                          />
                          <span className="min-w-0">
                            <span className="mr-2 rounded bg-muted px-1.5 py-0.5 text-2xs font-medium">
                              {QUESTION_TYPE_LABELS[q.question_type]}
                            </span>
                            <span className="text-xs text-foreground">
                              {stripHtml(q.prompt_html).slice(0, 120)}
                            </span>
                          </span>
                        </label>
                        {sel && (
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            aria-label="Điểm câu hỏi"
                            value={sel.points}
                            onChange={(e) =>
                              setFtSelected(
                                ftSelected.map((x) =>
                                  x.question_id === q.id
                                    ? { ...x, points: Number(e.target.value) || 1 }
                                    : x,
                                ),
                              )
                            }
                            className="w-20 rounded-md border border-input bg-card px-2 py-1 text-right text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" isLoading={isPending}>
                <Save className="h-4 w-4" />
                Lưu cấu hình Bài Test cuối khóa
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
