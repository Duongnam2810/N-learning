import { BrandCredit } from "@/components/layout/footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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
      .select("id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, sort_order, is_published")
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

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar schoolName={school?.name} profile={profile} />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh mục khóa học
        </Link>

        {/* Course Header */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{PILLAR_LABELS[pillar]}</Badge>
              {course.grade_level ? (
                <Badge variant="primary">Lớp {course.grade_level}</Badge>
              ) : (
                <Badge variant="secondary">{LEVEL_LABELS[course.level]}</Badge>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" />
                {orderedLessons.length} bài học
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                ~{course.estimated_hours} giờ học
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{course.title}</h1>
            {course.subtitle && <p className="text-base text-muted-foreground">{course.subtitle}</p>}

            {course.description_html && (
              <div
                className="prose prose-sm max-w-none rounded-xl border border-border bg-card p-5 dark:prose-invert"
                dangerouslySetInnerHTML={{
                  __html: renderRichContentWithMath(course.description_html),
                }}
              />
            )}
          </div>

          {/* CTA & Certificate Card */}
          <Card className="h-fit">
            <CardContent className="space-y-4 pt-6">
              {profile ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>Tiến độ hoàn thành</span>
                      <span className="text-primary">
                        {completedSet.size}/{orderedLessons.length} bài ({completedPct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${completedPct}%` }}
                      />
                    </div>
                  </div>

                  {nextLesson ? (
                    <Link
                      href={`/learn/${course.slug}/${nextLesson.slug}`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg gradient-primary px-4 text-sm font-semibold text-white hover:opacity-95"
                    >
                      {completedSet.size > 0 ? "Tiếp tục học" : "Bắt đầu học ngay"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <p className="rounded-lg bg-muted p-3 text-center text-xs text-muted-foreground">
                      Giáo viên đang cập nhật bài học cho khóa này.
                    </p>
                  )}

                  {hasPublishedFinalTest && (
                    <Link
                      href={`/learn/${course.slug}/test`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 text-sm font-semibold text-primary hover:bg-primary/10"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      Làm Bài Test cuối khóa
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs leading-relaxed text-foreground">
                    <p className="font-semibold text-primary">Cần đăng nhập để vào học</p>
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
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg gradient-primary px-4 text-sm font-semibold text-white hover:opacity-95"
                  >
                    <LogIn className="h-4 w-4" />
                    Đăng nhập để bắt đầu học
                  </Link>
                  <Link
                    href={
                      nextLesson
                        ? `/register?next=${encodeURIComponent(`/learn/${course.slug}/${nextLesson.slug}`)}`
                        : "/register"
                    }
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    <UserPlus className="h-4 w-4 text-primary" />
                    Đăng ký tài khoản miễn phí
                  </Link>
                </>
              )}

              <div className="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Award className="h-4 w-4 text-warning" />
                  Điều kiện nhận Chứng chỉ điện tử (QR)
                </p>
                <ul className="list-disc space-y-1 pl-4">
                  <li>Hoàn thành tối thiểu {course.cert_min_lesson_percent}% số bài học trong khóa</li>
                  <li>Đạt từ {course.cert_min_test_percent}% trở lên ở Bài Test cuối khóa</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Syllabus */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Mục lục chương trình học</h2>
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
                          <p className="text-2xs font-semibold uppercase tracking-wider text-primary">
                            Phần {idx + 1}
                          </p>
                          <h3 className="text-base font-semibold text-foreground">{mod.title}</h3>
                          {mod.description && (
                            <p className="mt-0.5 text-xs text-muted-foreground">{mod.description}</p>
                          )}
                        </div>
                        <Badge variant="outline" className="text-2xs">
                          {modLessons.length} bài học
                        </Badge>
                      </div>

                      {modLessons.length === 0 ? (
                        <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs italic text-muted-foreground">
                          Đang cập nhật bài giảng chi tiết cho chủ đề này...
                        </p>
                      ) : (
                        <div className="divide-y divide-border rounded-lg border border-border">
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
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                              >
                                <div className="flex min-w-0 items-start gap-3">
                                  {profile ? (
                                    done ? (
                                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                                    ) : (
                                      <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    )
                                  ) : (
                                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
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
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                  {lesson.has_enrichment && (
                                    <Badge variant="warning" className="hidden gap-1 text-2xs sm:inline-flex">
                                      <Sparkles className="h-3 w-3" />
                                      Mở rộng
                                    </Badge>
                                  )}
                                  <span className="text-xs text-muted-foreground">
                                    {lesson.estimated_minutes} phút
                                  </span>
                                  {!profile && (
                                    <span className="hidden text-2xs font-medium text-primary sm:inline">
                                      Đăng nhập để học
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

      <footer className="border-t border-border/80 bg-card py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <span>N-learning — Kho học liệu tự học Tin học THCS</span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
