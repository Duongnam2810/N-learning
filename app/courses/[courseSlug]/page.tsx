import { AdaptiveNavbar, PublicFooter } from "@/components/layout/adaptive-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { getPillarTheme } from "@/lib/pillar-theme";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Course,
  type CourseModule,
  type Lesson,
} from "@/types/database";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  LogIn,
  Sparkles,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}): Promise<Metadata> {
  const { courseSlug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("courses")
    .select("title")
    .eq("slug", courseSlug)
    .maybeSingle();

  return {
    title: data?.title || "Chi tiết khóa học",
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const [{ courseSlug }, profile, school, supabase] = await Promise.all([
    params,
    getCurrentProfile(),
    getDefaultSchool(),
    createSupabaseServerClient(),
  ]);

  const { data: courseData } = await supabase
    .from("courses")
    .select("*, category:course_categories(*)")
    .eq("slug", courseSlug)
    .maybeSingle();

  if (!courseData) notFound();
  const course = courseData as Course;

  const [{ data: modulesData }, { data: lessonsData }] = await Promise.all([
    supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", course.id)
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lessons")
      .select(
        "id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, sort_order, is_published",
      )
      .eq("course_id", course.id)
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
  ]);

  const modules = (modulesData as CourseModule[] | null) ?? [];
  const lessons = (lessonsData as Lesson[] | null) ?? [];

  const completedSet = new Set<string>();
  let hasPublishedFinalTest = false;

  if (profile) {
    const [{ data: prog }, { data: finalTest }] = await Promise.all([
      supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", profile.id)
        .eq("course_id", course.id)
        .eq("is_completed", true),
      supabase
        .from("course_final_tests")
        .select("id")
        .eq("course_id", course.id)
        .eq("is_published", true)
        .maybeSingle(),
    ]);
    for (const p of prog || []) completedSet.add(p.lesson_id);
    hasPublishedFinalTest = Boolean(finalTest);
  }

  const orderedLessons = modules.flatMap((m) => lessons.filter((l) => l.module_id === m.id));
  const nextLesson =
    orderedLessons.find((l) => !completedSet.has(l.id)) || orderedLessons[0] || null;
  const completedPct =
    orderedLessons.length > 0 ? Math.round((completedSet.size / orderedLessons.length) * 100) : 0;
  const pillar = course.category?.pillar ?? "sgk_kntt";
  const theme = getPillarTheme(pillar);
  const PillarIcon = theme.icon;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AdaptiveNavbar schoolName={school?.name} profile={profile} />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/courses"
          className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại danh mục khóa học
        </Link>

        {/* Course Header */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <div className={cn("h-1.5 w-full", theme.topBarClass)} />
              <div className="space-y-3 p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-2xs font-semibold",
                      theme.badgeClass,
                    )}
                  >
                    <PillarIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {PILLAR_LABELS[pillar]}
                  </span>
                  {course.grade_level ? (
                    <Badge variant="primary">Lớp {course.grade_level}</Badge>
                  ) : (
                    <Badge variant="secondary">{LEVEL_LABELS[course.level]}</Badge>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {orderedLessons.length} bài học
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />~{course.estimated_hours}{" "}
                    giờ học
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
                  {course.title}
                </h1>
                {course.subtitle && (
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {course.subtitle}
                  </p>
                )}
              </div>
            </div>

            {course.description_html && (
              <Card>
                <CardContent className="pt-5">
                  <div
                    className="prose prose-sm max-w-3xl"
                    dangerouslySetInnerHTML={{
                      __html: renderRichContentWithMath(course.description_html),
                    }}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sticky CTA & Certificate Card */}
          <Card className="h-fit lg:sticky lg:top-20">
            <CardContent className="space-y-4 pt-6">
              {profile ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium tabular-nums">
                      <span>Tiến độ hoàn thành</span>
                      <span className="font-bold text-primary">
                        {completedSet.size}/{orderedLessons.length} bài ({completedPct}%)
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Tiến độ hoàn thành khóa học"
                      aria-valuenow={completedPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${completedPct}%` }}
                      />
                    </div>
                  </div>

                  {nextLesson ? (
                    <Link
                      href={`/learn/${course.slug}/${nextLesson.slug}`}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg gradient-primary px-4 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
                    >
                      {completedSet.size > 0 ? "Tiếp tục học" : "Bắt đầu học ngay"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="rounded-lg bg-muted p-3 text-center text-xs text-muted-foreground">
                      Giáo viên đang cập nhật bài học cho khóa này.
                    </p>
                  )}

                  {hasPublishedFinalTest && (
                    <Link
                      href={`/learn/${course.slug}/test`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/8 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
                    >
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      Làm Bài Test cuối khóa
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-primary/25 bg-primary/8 p-3.5 text-xs leading-relaxed text-foreground">
                    <p className="font-bold text-primary">Cần đăng nhập để vào học</p>
                    <p className="mt-1 text-muted-foreground">
                      Em có thể xem trước toàn bộ mục lục khóa học bên dưới. Đăng nhập (hoặc đăng ký
                      miễn phí không cần email) để mở nội dung bài giảng, làm bài tập tương tác và
                      nhận chứng chỉ.
                    </p>
                  </div>
                  <Link
                    href={
                      nextLesson
                        ? `/login?next=${encodeURIComponent(`/learn/${course.slug}/${nextLesson.slug}`)}`
                        : `/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`
                    }
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg gradient-primary px-4 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Đăng nhập để bắt đầu học
                  </Link>
                  <Link
                    href={
                      nextLesson
                        ? `/register?next=${encodeURIComponent(`/learn/${course.slug}/${nextLesson.slug}`)}`
                        : "/register"
                    }
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    <UserPlus className="h-4 w-4 text-primary" aria-hidden="true" />
                    Đăng ký tài khoản miễn phí
                  </Link>
                </>
              )}

              <div className="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Award className="h-4 w-4 text-warning" aria-hidden="true" />
                  Điều kiện nhận Chứng chỉ điện tử (QR)
                </p>
                <ul className="list-disc space-y-1 pl-4 tabular-nums">
                  <li>Hoàn thành tối thiểu {course.cert_min_lesson_percent}% số bài học trong khóa</li>
                  <li>Đạt từ {course.cert_min_test_percent}% trở lên ở Bài Test cuối khóa</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Syllabus */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">Mục lục chương trình học</h2>
          {modules.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Khóa học đang được giáo viên xây dựng cấu trúc chương mục.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {modules.map((mod, idx) => {
                const modLessons = lessons.filter((l) => l.module_id === mod.id);
                return (
                  <Card key={mod.id}>
                    <CardContent className="space-y-3 pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-2xs font-bold uppercase tracking-wider text-primary">
                            Phần {idx + 1}
                          </p>
                          <h3 className="text-base font-bold text-foreground">{mod.title}</h3>
                          {mod.description && (
                            <p className="mt-0.5 text-xs text-muted-foreground">{mod.description}</p>
                          )}
                        </div>
                        <Badge variant="outline" className="text-2xs tabular-nums">
                          {modLessons.length} bài học
                        </Badge>
                      </div>

                      {modLessons.length === 0 ? (
                        <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs italic text-muted-foreground">
                          Đang cập nhật bài giảng chi tiết cho chủ đề này...
                        </p>
                      ) : (
                        <div className="divide-y divide-border rounded-xl border border-border">
                          {modLessons.map((lesson) => {
                            const done = completedSet.has(lesson.id);
                            const lessonHref = `/learn/${course.slug}/${lesson.slug}`;
                            const targetHref = profile
                              ? lessonHref
                              : `/login?next=${encodeURIComponent(lessonHref)}`;

                            return (
                              <Link
                                key={lesson.id}
                                href={targetHref}
                                className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                              >
                                <div className="flex min-w-0 items-start gap-3">
                                  {profile ? (
                                    done ? (
                                      <CheckCircle2
                                        className="mt-0.5 h-4 w-4 shrink-0 text-success-text"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <BookOpen
                                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                                        aria-hidden="true"
                                      />
                                    )
                                  ) : (
                                    <Lock
                                      className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground">
                                      {lesson.title}
                                    </p>
                                    {lesson.summary && (
                                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                        {lesson.summary}
                                      </p>
                                    )}
                                    {lesson.has_enrichment && (
                                      <Badge variant="warning" className="mt-1 gap-1 text-2xs sm:hidden">
                                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                                        Mở rộng
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                  {lesson.has_enrichment && (
                                    <Badge
                                      variant="warning"
                                      className="hidden gap-1 text-2xs sm:inline-flex"
                                    >
                                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                                      Mở rộng
                                    </Badge>
                                  )}
                                  <span className="text-xs tabular-nums text-muted-foreground">
                                    {lesson.estimated_minutes} phút
                                  </span>
                                  {!profile && (
                                    <span className="hidden text-2xs font-semibold text-primary sm:inline">
                                      Đăng nhập →
                                    </span>
                                  )}
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <PublicFooter
        caption="N-learning — Kho học liệu tự học Tin học THCS"
        hasMobileBottomNav={Boolean(profile)}
      />
    </div>
  );
}
