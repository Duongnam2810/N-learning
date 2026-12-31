import { Badge, Card, CardContent, EmptyState } from "@/components/ui";
import { getLevelProgress } from "@/lib/gamification";
import { getPillarTheme } from "@/lib/pillar-theme";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Announcement,
  type Course,
  type Lesson,
} from "@/types/database";
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  Megaphone,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Không gian học tập",
};

function getTodayVietnamIsoDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function StudentDashboardPage() {
  const todayVn = getTodayVietnamIsoDate();
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const [
    { data: coursesData },
    { data: lessonsData },
    { data: progressData },
    { data: passedTests },
    { data: announcementsData },
    { data: gamData },
    { data: questTemplates },
    { data: userQuests },
    { count: certCount },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("*, category:course_categories(*)")
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lessons")
      .select("id, course_id, slug, title, estimated_minutes, sort_order")
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lesson_progress")
      .select("lesson_id, course_id, is_completed, is_bookmarked, last_viewed_at")
      .eq("user_id", profile.id)
      .order("last_viewed_at", { ascending: false }),
    supabase
      .from("test_attempts")
      .select("course_id, score_percent, is_passed")
      .eq("student_id", profile.id)
      .eq("status", "submitted")
      .eq("is_passed", true),
    supabase
      .from("announcements")
      .select("*")
      .eq("is_published", true)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(4),
    supabase
      .from("student_gamification")
      .select("total_xp, current_level, current_streak")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase
      .from("daily_quest_templates")
      .select("id, code, title, target_count, xp_reward")
      .eq("school_id", profile.school_id)
      .eq("is_active", true),
    supabase
      .from("user_daily_quests")
      .select("template_id, progress_count, is_completed")
      .eq("user_id", profile.id)
      .eq("quest_date", todayVn),
    supabase
      .from("certificates")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id),
  ]);

  const userQuestMap = new Map((userQuests || []).map((uq) => [uq.template_id, uq]));
  const dailyQuests = (questTemplates || []).map((tpl) => {
    const uq = userQuestMap.get(tpl.id);
    return {
      ...tpl,
      progress_count: uq?.progress_count ?? 0,
      is_completed: Boolean(uq?.is_completed),
    };
  });

  const courses = (coursesData as Course[] | null) ?? [];
  const lessons = (lessonsData as Lesson[] | null) ?? [];
  const progress = progressData ?? [];
  const announcements = (announcementsData as Announcement[] | null) ?? [];

  const completedLessonIds = new Set(progress.filter((p) => p.is_completed).map((p) => p.lesson_id));
  const bookmarkedLessonIds = new Set(
    progress.filter((p) => p.is_bookmarked).map((p) => p.lesson_id),
  );
  const passedCourseIds = new Set((passedTests || []).map((t) => t.course_id));

  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const courseById = new Map(courses.map((c) => [c.id, c]));

  const recentProgress = progress[0] || null;
  const recentLesson = recentProgress ? lessonById.get(recentProgress.lesson_id) : null;
  const recentCourse = recentProgress ? courseById.get(recentProgress.course_id) : null;

  const bookmarkedItems = Array.from(bookmarkedLessonIds)
    .map((lid) => {
      const lesson = lessonById.get(lid);
      const course = lesson ? courseById.get(lesson.course_id) : null;
      return lesson && course ? { lesson, course } : null;
    })
    .filter((v): v is { lesson: Lesson; course: Course } => Boolean(v))
    .slice(0, 6);

  const recommendedCourses = courses
    .filter(
      (c) =>
        !profile.grade_level || c.grade_level === null || c.grade_level === profile.grade_level,
    )
    .slice(0, 6);

  const totalXp = gamData?.total_xp ?? 0;
  const currentLevel = gamData?.current_level ?? 1;
  const currentStreak = gamData?.current_streak ?? 0;
  const lvl = getLevelProgress(totalXp, currentLevel);

  return (
    <div className="space-y-6">
      {/* Greeting, Level Progress & Quick Stats */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 gradient-primary"
        />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                {profile.class?.name
                  ? `Học sinh lớp ${profile.class.name}`
                  : profile.grade_level
                    ? `Học sinh tự do · Khối ${profile.grade_level}`
                    : "N-learning"}
              </Badge>
              {profile.student_type === "external" && (
                <Link href="/profile" className="text-xs font-semibold text-primary hover:underline">
                  Có mã lớp từ thầy/cô? Nhập ngay →
                </Link>
              )}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Chào mừng trở lại, {profile.full_name}!
            </h1>
            <p className="text-sm text-muted-foreground">
              Chọn bài học bất kỳ trong 4 trụ cột để tiếp tục hành trình tự học Tin học THCS.
            </p>

            {/* XP progress bar toward next level */}
            <div className="pt-1.5">
              <div className="mb-1 flex items-center justify-between gap-2 text-2xs font-medium tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Cấp độ {lvl.level} ({totalXp} XP)
                </span>
                <span className="text-muted-foreground">
                  Còn <strong className="text-foreground">{lvl.xpRemaining} XP</strong> lên Lv.
                  {lvl.level + 1}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`Tiến độ lên cấp ${lvl.level + 1}`}
                aria-valuenow={lvl.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full gradient-primary transition-all duration-500"
                  style={{ width: `${lvl.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-[420px]">
            <div className="rounded-xl border border-border bg-background/80 px-3 py-3 text-center">
              <p className="text-xl font-extrabold tabular-nums text-primary">Lv.{lvl.level}</p>
              <p className="mt-0.5 text-2xs font-medium tabular-nums text-muted-foreground">
                {totalXp} XP
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-3 py-3 text-center">
              <p className="inline-flex items-center justify-center gap-1 text-xl font-extrabold tabular-nums text-warning-text">
                <Flame className="h-4 w-4 text-warning" aria-hidden="true" />
                {currentStreak}
              </p>
              <p className="mt-0.5 text-2xs font-medium text-muted-foreground">Chuỗi ngày</p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-3 py-3 text-center">
              <p className="text-xl font-extrabold tabular-nums text-success-text">
                {completedLessonIds.size}
              </p>
              <p className="mt-0.5 text-2xs font-medium text-muted-foreground">Bài đã xong</p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-3 py-3 text-center">
              <p className="text-xl font-extrabold tabular-nums text-info-text">
                {certCount ?? 0}
              </p>
              <p className="mt-0.5 text-2xs font-medium text-muted-foreground">Chứng chỉ QR</p>
            </div>
          </div>
        </div>
      </div>

      {/* Continue learning banner */}
      {recentLesson && recentCourse && (
        <Card className="border-primary/35 bg-primary/8">
          <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl gradient-primary text-white shadow-xs">
                <PlayCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-2xs font-bold uppercase tracking-wider text-primary">
                  Tiếp tục bài đang học
                </p>
                <h2 className="text-base font-bold text-foreground">{recentLesson.title}</h2>
                <p className="truncate text-xs text-muted-foreground">{recentCourse.title}</p>
              </div>
            </div>
            <Link
              href={`/learn/${recentCourse.slug}/${recentLesson.slug}`}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg gradient-primary px-4 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
            >
              Học tiếp ngay
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Daily Quests */}
      {dailyQuests.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Nhiệm vụ học tập hôm nay</h2>
              <Link
                href="/leaderboard"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Xem Bảng xếp hạng →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {dailyQuests.map((q) => {
                const pct = Math.min(100, Math.round((q.progress_count / q.target_count) * 100));
                return (
                  <div
                    key={q.id}
                    className={cn(
                      "rounded-xl border p-3.5 text-xs transition-colors",
                      q.is_completed
                        ? "border-success/40 bg-success/8"
                        : "border-border bg-background",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{q.title}</span>
                      <Badge
                        variant={q.is_completed ? "success" : "primary"}
                        className="text-2xs tabular-nums"
                      >
                        +{q.xp_reward} XP
                      </Badge>
                    </div>
                    <div className="mt-2.5 space-y-1">
                      <div className="flex justify-between text-2xs tabular-nums text-muted-foreground">
                        <span className={q.is_completed ? "font-semibold text-success-text" : undefined}>
                          {q.is_completed ? "Đã hoàn thành!" : "Tiến độ"}
                        </span>
                        <span>
                          {q.progress_count}/{q.target_count}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={q.title}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-300",
                            q.is_completed ? "bg-success" : "bg-primary",
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommended Courses */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-foreground">Lộ trình khóa học dành cho em</h2>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Xem tất cả <span className="tabular-nums">{courses.length}</span> khóa học
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedCourses.map((course) => {
            const cLessons = lessons.filter((l) => l.course_id === course.id);
            const doneCount = cLessons.filter((l) => completedLessonIds.has(l.id)).length;
            const pct = cLessons.length > 0 ? Math.round((doneCount / cLessons.length) * 100) : 0;
            const nextL = cLessons.find((l) => !completedLessonIds.has(l.id)) || cLessons[0];
            const pillar = course.category?.pillar ?? "sgk_kntt";
            const theme = getPillarTheme(pillar);
            const PillarIcon = theme.icon;

            return (
              <Card
                key={course.id}
                className={cn(
                  "flex flex-col overflow-hidden transition-all duration-200 hover:shadow-dropdown",
                  theme.borderHoverClass,
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-between gap-2 px-4 py-2.5",
                    theme.bannerBgClass,
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-2xs font-semibold",
                      theme.badgeClass,
                    )}
                  >
                    <PillarIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {PILLAR_LABELS[pillar]}
                  </span>
                  <div className="flex items-center gap-1">
                    {course.grade_level ? (
                      <Badge variant="primary" className="text-2xs">
                        Lớp {course.grade_level}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-2xs">
                        {LEVEL_LABELS[course.level]}
                      </Badge>
                    )}
                    {passedCourseIds.has(course.id) && (
                      <Badge variant="success" className="gap-1 text-2xs">
                        <Award className="h-3 w-3" aria-hidden="true" />
                        Đạt
                      </Badge>
                    )}
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col gap-3 pt-4">
                  <div>
                    <h3 className="text-base font-bold leading-snug text-foreground">
                      {course.title}
                    </h3>
                    {course.subtitle && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {course.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto space-y-2.5 pt-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-2xs tabular-nums text-muted-foreground">
                        <span>
                          {doneCount}/{cLessons.length} bài hoàn thành
                        </span>
                        <span className="font-bold text-primary">{pct}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Tiến độ ${course.title}`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        href={
                          nextL
                            ? `/learn/${course.slug}/${nextL.slug}`
                            : `/courses/${course.slug}`
                        }
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary/12 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {doneCount > 0 ? "Học tiếp" : "Vào học"}
                      </Link>
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        Mục lục
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Bookmarked & Announcements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <BookMarked className="h-4 w-4 text-primary" aria-hidden="true" />
              Bài học đã lưu để ôn tập
            </h2>
            {bookmarkedItems.length === 0 ? (
              <EmptyState
                headingAs="p"
                icon={<BookMarked className="h-5 w-5" />}
                title="Chưa có bài học nào được lưu"
                description="Bấm nút 'Lưu bài' khi học để dễ dàng tìm lại các bài quan trọng."
              />
            ) : (
              <div className="divide-y divide-border rounded-xl border border-border">
                {bookmarkedItems.map(({ lesson, course }) => (
                  <Link
                    key={lesson.id}
                    href={`/learn/${course.slug}/${lesson.slug}`}
                    className="flex min-h-12 items-center justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {lesson.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{course.title}</p>
                    </div>
                    {completedLessonIds.has(lesson.id) && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success-text"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Megaphone className="h-4 w-4 text-primary" aria-hidden="true" />
              Thông báo mới nhất
            </h2>
            {announcements.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Hiện chưa có thông báo mới.
              </p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-border bg-background p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-foreground">{a.title}</p>
                      <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">
                        {formatDate(a.published_at)}
                      </span>
                    </div>
                    <div
                      className="prose prose-sm mt-1.5 max-w-none text-xs text-muted-foreground"
                      dangerouslySetInnerHTML={{
                        __html: renderRichContentWithMath(a.content_html),
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
