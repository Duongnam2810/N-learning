"use client";

import { completeLessonAction, toggleBookmarkAction } from "@/app/(student)/learn/actions";
import { QuickExerciseCard } from "@/components/exercises/quick-exercise-card";
import { LessonQaSection } from "@/components/learn/lesson-qa-section";
import { PracticeAssignmentBlock } from "@/components/practice/practice-assignment-block";
import { PythonPlaygroundBlock } from "@/components/python/python-playground-block";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { cn, extractYouTubeEmbedUrl, formatFileSize } from "@/lib/utils";
import {
  ATTACHMENT_ROLE_LABELS,
  type Course,
  type CourseModule,
  type Lesson,
  type LessonAttachment,
  type LessonBlock,
  type LessonCommentItem,
  type PracticeAssignment,
  type PracticeSubmission,
  type Profile,
  type SanitizedQuickExercise,
} from "@/types/database";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileUp,
  Info,
  Lightbulb,
  ListTree,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

export interface PreparedLessonBlock extends LessonBlock {
  rendered_html?: string;
}

interface LessonViewerProps {
  profile: Profile;
  course: Course;
  modules: CourseModule[];
  lessons: Lesson[];
  currentLesson: Lesson;
  blocks: PreparedLessonBlock[];
  attachments: LessonAttachment[];
  exercisesByBlockId: Record<string, SanitizedQuickExercise>;
  practiceAssignmentsById: Record<
    string,
    { assignment: PracticeAssignment; renderedInstructionsHtml: string }
  >;
  submissionsByAssignmentId: Record<string, PracticeSubmission[]>;
  selfChecksByAssignmentId: Record<string, string[]>;
  comments: LessonCommentItem[];
  completedLessonIds: string[];
  initialBookmarked: boolean;
  hasPublishedFinalTest: boolean;
}

export function LessonViewer({
  profile,
  course,
  modules,
  lessons,
  currentLesson,
  blocks,
  attachments,
  exercisesByBlockId,
  practiceAssignmentsById,
  submissionsByAssignmentId,
  selfChecksByAssignmentId,
  comments,
  completedLessonIds,
  initialBookmarked,
  hasPublishedFinalTest,
}: LessonViewerProps) {
  const [completedSet, setCompletedSet] = useState<Set<string>>(() => new Set(completedLessonIds));
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    function updateProgress() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileTocOpen(false);
    }
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    document.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const orderedLessons = modules.flatMap((m) => lessons.filter((l) => l.module_id === m.id));
  const currentIdx = orderedLessons.findIndex((l) => l.id === currentLesson.id);
  const prevLesson = currentIdx > 0 ? orderedLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < orderedLessons.length - 1
      ? orderedLessons[currentIdx + 1]
      : null;

  const isCompleted = completedSet.has(currentLesson.id);
  const progressPct =
    orderedLessons.length > 0 ? Math.round((completedSet.size / orderedLessons.length) * 100) : 0;

  function handleMarkComplete() {
    startTransition(async () => {
      const res = await completeLessonAction(currentLesson.id, course.slug);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data?.completed) {
        setCompletedSet((prev) => new Set(prev).add(currentLesson.id));
        toast.success("Chúc mừng! Em đã hoàn thành bài học này.");
      } else if (res.data?.message) {
        toast.warning(res.data.message);
      }
    });
  }

  function handleBookmark() {
    const nextVal = !bookmarked;
    setBookmarked(nextVal);
    startTransition(async () => {
      const res = await toggleBookmarkAction(currentLesson.id, course.id, nextVal);
      if (res.error) {
        setBookmarked(!nextVal);
        toast.error(res.error);
      } else {
        toast.success(nextVal ? "Đã lưu bài học yêu thích" : "Đã bỏ lưu bài học");
      }
    });
  }

  const sidebarContent = (
    <div className="space-y-4">
      <div className="space-y-2 border-b border-border pb-3">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về mục lục khóa học
        </Link>
        <h2 className="text-sm font-bold leading-snug text-foreground">{course.title}</h2>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-2xs text-muted-foreground">
            <span>Tiến độ khóa</span>
            <span className="font-semibold text-primary">
              {completedSet.size}/{orderedLessons.length} ({progressPct}%)
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {modules.map((mod, idx) => {
          const modLessons = lessons.filter((l) => l.module_id === mod.id);
          return (
            <div key={mod.id} className="space-y-1">
              <p className="px-2 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
                Phần {idx + 1}: {mod.title}
              </p>
              {modLessons.length === 0 ? (
                <p className="px-2 text-xs italic text-muted-foreground">Chưa có bài học</p>
              ) : (
                modLessons.map((lesson) => {
                  const active = lesson.id === currentLesson.id;
                  const done = completedSet.has(lesson.id);
                  return (
                    <Link
                      key={lesson.id}
                      href={`/learn/${course.slug}/${lesson.slug}`}
                      onClick={() => setMobileTocOpen(false)}
                      className={cn(
                        "flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors",
                        active
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      ) : (
                        <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                      )}
                      <span className="leading-snug">{lesson.title}</span>
                    </Link>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      {hasPublishedFinalTest && (
        <div className="border-t border-border pt-3">
          <Link
            href={`/learn/${course.slug}/test`}
            className="flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10"
          >
            <ClipboardCheck className="h-4 w-4" />
            Bài Test cuối khóa
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Subtle sticky reading progress bar directly under navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-20 h-0.5 bg-transparent"
      >
        <div
          className="h-full bg-primary transition-[width] duration-100 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sticky Mobile TOC bar */}
        <div className="sticky top-16 z-20 -mx-4 flex items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setMobileTocOpen(true)}
          >
            <ListTree className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              Mục lục ({completedSet.size}/{orderedLessons.length})
            </span>
          </Button>
          {hasPublishedFinalTest && (
            <Link
              href={`/learn/${course.slug}/test`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/8 px-3 text-xs font-semibold text-primary"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Test cuối khóa
            </Link>
          )}
        </div>

        {mobileTocOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
              onClick={() => setMobileTocOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex w-80 max-w-[88vw] flex-col overflow-y-auto bg-card p-4 shadow-modal animate-slide-in-left">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold text-foreground">Mục lục khóa học</span>
                <button
                  type="button"
                  aria-label="Đóng mục lục"
                  onClick={() => setMobileTocOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Desktop Left Sidebar (collapsible in Focus Mode) */}
        {!focusMode && (
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-card">
              {sidebarContent}
            </div>
          </aside>
        )}

        {/* Main Lesson Blocks Area */}
        <article className={cn("space-y-6", focusMode ? "lg:col-span-12" : "lg:col-span-9")}>
          <Card>
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-2xs tabular-nums">
                      {currentLesson.estimated_minutes} phút
                    </Badge>
                    {currentLesson.has_enrichment && (
                      <Badge variant="warning" className="gap-1 text-2xs">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Có Mở rộng &amp; Nâng cao
                      </Badge>
                    )}
                    {isCompleted && (
                      <Badge variant="success" className="gap-1 text-2xs">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Đã hoàn thành
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-xl font-extrabold leading-snug tracking-tight text-foreground sm:text-2xl">
                    {currentLesson.title}
                  </h1>
                  {currentLesson.summary && (
                    <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                      {currentLesson.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setFocusMode((v) => !v)}
                    aria-pressed={focusMode}
                    title={focusMode ? "Hiện lại mục lục khóa học" : "Thu gọn mục lục để tập trung"}
                    className="hidden lg:inline-flex"
                  >
                    {focusMode ? (
                      <>
                        <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                        Hiện mục lục
                      </>
                    ) : (
                      <>
                        <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                        Tập trung
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={bookmarked ? "default" : "outline"}
                    onClick={handleBookmark}
                    disabled={isPending}
                  >
                    <BookMarked className="h-4 w-4" aria-hidden="true" />
                    {bookmarked ? "Đã lưu" : "Lưu bài"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

        {/* Render ordered blocks */}
        <div className="space-y-5">
          {blocks.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Giáo viên đang biên soạn nội dung chi tiết cho bài học này.
              </CardContent>
            </Card>
          ) : (
            blocks.map((block) => (
              <LessonBlockCard
                key={block.id}
                block={block}
                profile={profile}
                courseSlug={course.slug}
                attachments={attachments}
                exercise={block.block_type === "quick_exercise" ? exercisesByBlockId[block.id] : undefined}
                practiceAssignmentsById={practiceAssignmentsById}
                submissionsByAssignmentId={submissionsByAssignmentId}
                selfChecksByAssignmentId={selfChecksByAssignmentId}
                onExercisePassed={(autoDone) => {
                  if (autoDone) {
                    setCompletedSet((prev) => new Set(prev).add(currentLesson.id));
                    toast.success("Em đã vượt qua toàn bộ bài tập và tự động hoàn thành bài học!");
                  }
                }}
              />
            ))
          )}
        </div>

        {/* Fallback attachments panel if lesson has attachments not embedded inside an attachments block */}
        {attachments.length > 0 && !blocks.some((b) => b.block_type === "attachments") && (
          <AttachmentsPanel attachments={attachments} title="Tài liệu & File mẫu đính kèm" />
        )}

        {/* Completion & Navigation Footer */}
        <Card>
          <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {isCompleted ? (
                <p className="flex items-center gap-2 text-sm font-semibold text-success-text">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Em đã hoàn thành bài học này!
                </p>
              ) : (
                <Button type="button" onClick={handleMarkComplete} isLoading={isPending}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Đánh dấu hoàn thành bài học
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {prevLesson && (
                <Link
                  href={`/learn/${course.slug}/${prevLesson.slug}`}
                  title={prevLesson.title}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent sm:h-9"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">Trước: {prevLesson.title}</span>
                </Link>
              )}
              {nextLesson ? (
                <Link
                  href={`/learn/${course.slug}/${nextLesson.slug}`}
                  title={nextLesson.title}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg gradient-primary px-4 text-xs font-semibold text-white transition-opacity hover:opacity-95 sm:h-9"
                >
                  <span className="max-w-[160px] truncate">Tiếp: {nextLesson.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                hasPublishedFinalTest && (
                  <Link
                    href={`/learn/${course.slug}/test`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg gradient-primary px-4 text-xs font-semibold text-white transition-opacity hover:opacity-95 sm:h-9"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Làm Bài Test cuối khóa
                  </Link>
                )
              )}
            </div>
          </CardContent>
        </Card>
        {/* Lesson Q&A Discussion */}
        <LessonQaSection
          lessonId={currentLesson.id}
          courseSlug={course.slug}
          lessonSlug={currentLesson.slug}
          profile={profile}
          comments={comments}
        />
      </article>
      </div>
    </>
  );
}

function LessonBlockCard({
  block,
  profile,
  courseSlug,
  attachments,
  exercise,
  practiceAssignmentsById,
  submissionsByAssignmentId,
  selfChecksByAssignmentId,
  onExercisePassed,
}: {
  block: PreparedLessonBlock;
  profile: Profile;
  courseSlug: string;
  attachments: LessonAttachment[];
  exercise?: SanitizedQuickExercise;
  practiceAssignmentsById: Record<
    string,
    { assignment: PracticeAssignment; renderedInstructionsHtml: string }
  >;
  submissionsByAssignmentId: Record<string, PracticeSubmission[]>;
  selfChecksByAssignmentId: Record<string, string[]>;
  onExercisePassed: (autoDone: boolean) => void;
}) {
  const payload = block.payload_json || {};

  switch (block.block_type) {
    case "rich_text":
      return (
        <Card>
          <CardContent className="space-y-3 pt-6">
            {block.title && (
              <h2 className="text-lg font-bold tracking-tight text-foreground">{block.title}</h2>
            )}
            <div
              className="prose prose-base max-w-3xl text-foreground"
              dangerouslySetInnerHTML={{ __html: block.rendered_html || "" }}
            />
          </CardContent>
        </Card>
      );

    case "callout_enrichment": {
      const variant = (payload.variant as string) || "enrichment";
      const heading = (payload.heading as string) || block.title || "Mở rộng & Nâng cao";
      const styles: Record<string, { box: string; icon: typeof Sparkles; label: string }> = {
        enrichment: {
          box: "border-warning/40 bg-warning/10",
          icon: Sparkles,
          label: "Mở rộng & Nâng cao",
        },
        tip: {
          box: "border-success/40 bg-success/10",
          icon: Lightbulb,
          label: "Mẹo thực hành",
        },
        warning: {
          box: "border-destructive/40 bg-destructive/10",
          icon: AlertTriangle,
          label: "Lưu ý quan trọng",
        },
        note: {
          box: "border-info/40 bg-info/10",
          icon: Info,
          label: "Ghi chú",
        },
      };
      const cfg = styles[variant] || styles.enrichment;
      const Icon = cfg.icon;

      return (
        <div className={cn("rounded-xl border p-5 shadow-card", cfg.box)}>
          <div className="mb-2 flex items-center gap-2">
            <Icon className="h-5 w-5 text-foreground" />
            <h2 className="text-base font-bold text-foreground">{heading}</h2>
          </div>
          <div
            className="prose prose-sm max-w-3xl text-foreground"
            dangerouslySetInnerHTML={{ __html: block.rendered_html || "" }}
          />
        </div>
      );
    }

    case "video": {
      const url = String(payload.url || "");
      const provider = String(payload.provider || "youtube");
      const ytEmbed = provider === "youtube" ? extractYouTubeEmbedUrl(url) : null;

      return (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-primary" />
              <h2 className="text-base font-semibold">{block.title || "Video bài giảng"}</h2>
            </div>
            {ytEmbed ? (
              <div className="aspect-video overflow-hidden rounded-lg border border-border bg-black">
                <iframe
                  src={ytEmbed}
                  title={block.title || "Video bài giảng"}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : url ? (
              <video
                src={url}
                controls
                className="aspect-video w-full rounded-lg border border-border bg-black"
              />
            ) : (
              <p className="text-xs text-muted-foreground">Chưa có đường dẫn video.</p>
            )}
            {typeof payload.caption === "string" && payload.caption && (
              <p className="text-xs text-muted-foreground">{payload.caption}</p>
            )}
          </CardContent>
        </Card>
      );
    }

    case "ispring":
      return (
        <IspringBlockView
          title={block.title || "Bài giảng tương tác iSpring HTML5"}
          entryUrl={String(payload.entry_url || "")}
          caption={typeof payload.caption === "string" ? payload.caption : undefined}
        />
      );

    case "attachments": {
      const ids = Array.isArray(payload.attachment_ids)
        ? new Set(payload.attachment_ids as string[])
        : null;
      const list =
        ids && ids.size > 0 ? attachments.filter((a) => ids.has(a.id)) : attachments;
      return (
        <AttachmentsPanel
          title={block.title || "File mẫu & Tài liệu thực hành"}
          description={typeof payload.description === "string" ? payload.description : undefined}
          attachments={list}
        />
      );
    }

    case "quick_exercise":
      if (!exercise) {
        return (
          <Card>
            <CardContent className="py-4 text-xs text-muted-foreground">
              Bài tập tương tác chưa được gắn câu hỏi.
            </CardContent>
          </Card>
        );
      }
      return (
        <QuickExerciseCard
          exercise={exercise}
          title={block.title}
          courseSlug={courseSlug}
          onPassed={onExercisePassed}
        />
      );

    case "python_playground": {
      const starterCode = String(payload.starter_code || "");
      const mode = payload.mode === "turtle" ? "turtle" : "standard";
      const defaultStdin = String(payload.default_stdin || "");
      const readonly = Boolean(payload.readonly);
      return (
        <PythonPlaygroundBlock
          blockId={block.id}
          title={block.title}
          mode={mode}
          starterCode={starterCode}
          defaultStdin={defaultStdin}
          readonly={readonly}
          instructionsHtml={block.rendered_html}
        />
      );
    }

    case "practice_assignment": {
      const paId = typeof payload.practice_assignment_id === "string"
        ? payload.practice_assignment_id
        : Object.keys(practiceAssignmentsById)[0];
      const paEntry = paId ? practiceAssignmentsById[paId] : undefined;
      if (paEntry) {
        return (
          <PracticeAssignmentBlock
            assignment={paEntry.assignment}
            renderedInstructionsHtml={paEntry.renderedInstructionsHtml}
            profile={profile}
            courseSlug={courseSlug}
            submissions={submissionsByAssignmentId[paEntry.assignment.id] || []}
            initialCheckedIds={selfChecksByAssignmentId[paEntry.assignment.id] || []}
          />
        );
      }
      return (
        <Card className="border-info/30 bg-info/5">
          <CardContent className="space-y-2 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-info" />
                <h2 className="text-sm font-semibold">{block.title || "Bài tập nộp sản phẩm thực hành"}</h2>
              </div>
              <Badge variant="outline" className="text-2xs">
                Chưa gắn đề bài thực hành
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Giáo viên có thể gắn đề bài thực hành & tiêu chí đánh giá trong phần Soạn nội dung khóa học.
            </p>
          </CardContent>
        </Card>
      );
    }

    case "prompt_lab":
    case "nocode_ai_lab":
      return (
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="space-y-2.5 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-warning" />
                <h2 className="text-sm font-semibold">
                  {block.title ||
                    (block.block_type === "prompt_lab"
                      ? "Phòng lab thực hành Prompt"
                      : "Phòng lab tạo mô hình AI không code")}
                </h2>
              </div>
              <Badge variant="warning" className="text-2xs">
                Kích hoạt trực tiếp ở Giai đoạn 4
              </Badge>
            </div>
            {block.rendered_html && (
              <div
                className="prose prose-sm max-w-none text-foreground dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: block.rendered_html }}
              />
            )}
            {Array.isArray(payload.target_criteria) && (
              <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {(payload.target_criteria as string[]).map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      );

    default:
      return null;
  }
}

function IspringBlockView({
  title,
  entryUrl,
  caption,
}: {
  title: string;
  entryUrl: string;
  caption?: string;
}) {
  const frameWrapRef = useRef<HTMLDivElement>(null);

  function toggleFull() {
    if (!frameWrapRef.current) return;
    if (!document.fullscreenElement) {
      frameWrapRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {entryUrl && (
            <Button type="button" size="sm" variant="outline" onClick={toggleFull}>
              <Maximize2 className="h-3.5 w-3.5" />
              Toàn màn hình
            </Button>
          )}
        </div>
        {entryUrl ? (
          <div
            ref={frameWrapRef}
            className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-black"
          >
            <iframe
              src={entryUrl}
              title={title}
              className="h-full w-full"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              allowFullScreen
            />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Chưa có gói bài giảng iSpring HTML5.</p>
        )}
        {caption && <p className="text-xs text-muted-foreground">{caption}</p>}
      </CardContent>
    </Card>
  );
}

function AttachmentsPanel({
  title,
  description,
  attachments,
}: {
  title: string;
  description?: string;
  attachments: LessonAttachment[];
}) {
  if (attachments.length === 0) return null;
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        <div className="space-y-2">
          {attachments.map((att) => (
            <a
              key={att.id}
              href={att.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Download className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{att.title}</p>
                  <p className="text-2xs text-muted-foreground">
                    {ATTACHMENT_ROLE_LABELS[att.attachment_role]} · {formatFileSize(att.file_size_bytes)}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="shrink-0 text-2xs">
                Tải về
              </Badge>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
