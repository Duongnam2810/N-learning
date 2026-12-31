import { PublicFooter } from "@/components/layout/adaptive-navbar";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { getPillarTheme } from "@/lib/pillar-theme";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Announcement,
  type Course,
  type CourseCategory,
} from "@/types/database";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  GraduationCap,
  Layers,
  Megaphone,
  Play,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kho học liệu tự học Tin học THCS (Lớp 6–9)",
};

export default async function HomePage() {
  const [profile, school, supabase] = await Promise.all([
    getCurrentProfile(),
    getDefaultSchool(),
    createSupabaseServerClient(),
  ]);

  const [{ data: categories }, { data: courses }, { data: announcements }] = await Promise.all([
    supabase.from("course_categories").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("courses")
      .select("*, category:course_categories(*)")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .limit(8),
    supabase
      .from("announcements")
      .select("*")
      .eq("target_scope", "public")
      .eq("is_published", true)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(4),
  ]);

  const catList = (categories as CourseCategory[] | null) ?? [];
  const courseList = (courses as Course[] | null) ?? [];
  const announcementList = (announcements as Announcement[] | null) ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar schoolName={school?.name} profile={profile} />

      <main className="flex-1">
        {/* Hero — balanced 2-column desktop layout with interactive UI preview */}
        <section className="relative overflow-hidden border-b border-border/80 bg-gradient-to-b from-primary/6 via-background to-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-edu-grid opacity-55 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]"
          />
          <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
              <div className="space-y-5 lg:col-span-7">
                <Badge variant="primary" className="gap-1.5 px-3 py-1">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  Nền tảng tự học Tin học THCS — Lớp 6 đến Lớp 9
                </Badge>

                <h1 className="text-3xl font-extrabold leading-[1.18] tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                  Tự học vững kiến thức trên lớp, bứt phá{" "}
                  <span className="text-primary">Python, AI &amp; Tin học văn phòng</span>
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Kho học liệu tương tác bám sát bộ SGK{" "}
                  <strong className="font-semibold text-foreground">
                    Kết nối tri thức với cuộc sống
                  </strong>{" "}
                  (tích hợp mở rộng nâng cao), kết hợp bài tập kéo thả – điền từ xen kẽ ngay trong
                  bài, lập trình Python, AI ứng dụng và dự án thực hành Word, Excel, PowerPoint.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/courses"
                    className="inline-flex h-11 items-center gap-2 rounded-lg gradient-primary px-5 text-sm font-semibold text-white shadow-card transition-all hover:opacity-95"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    Khám phá kho khóa học
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {!profile ? (
                    <Link
                      href="/register"
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-card transition-colors hover:border-primary/40 hover:bg-accent"
                    >
                      <UserPlus className="h-4 w-4 text-primary" aria-hidden="true" />
                      Đăng ký miễn phí
                    </Link>
                  ) : (
                    <Link
                      href={profile.role === "student" ? "/dashboard" : "/admin"}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-card transition-colors hover:border-primary/40 hover:bg-accent"
                    >
                      Tiếp tục học tập
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Quick value proof strip */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden="true" />
                    Không bắt buộc email
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden="true" />
                    Chạy Python &amp; Turtle trên trình duyệt
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden="true" />
                    Chứng chỉ điện tử QR
                  </span>
                </div>
              </div>

              {/* Right visual preview card (zero heavy images, light & dark aware) */}
              <div className="lg:col-span-5">
                <div className="relative rounded-2xl border border-border bg-card p-4 shadow-dropdown sm:p-5">
                  <div className="mb-3.5 flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pillar-python/15 text-pillar-python-text">
                        <Code2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-foreground">Python Sandbox &amp; Turtle</p>
                        <p className="text-2xs text-muted-foreground">Chạy trực tiếp · Chấm test tự động</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-2xs font-semibold text-success-text">
                      <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      Trực tuyến
                    </span>
                  </div>

                  {/* Mini Code + Turtle visual split */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="rounded-xl border border-border bg-slate-950 p-3 font-mono text-2xs leading-relaxed text-slate-200 sm:col-span-7">
                      <p className="text-slate-400"># Vẽ ngôi sao 5 cánh</p>
                      <p>
                        <span className="text-indigo-400">import</span> turtle
                      </p>
                      <p>t = turtle.Turtle()</p>
                      <p>
                        <span className="text-indigo-400">for</span> _ <span className="text-indigo-400">in</span>{" "}
                        <span className="text-emerald-400">range</span>(5):
                      </p>
                      <p className="pl-3">t.forward(120)</p>
                      <p className="pl-3">t.right(144)</p>
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-muted/45 p-3 sm:col-span-5">
                      <svg
                        viewBox="0 0 120 120"
                        className="h-24 w-24 text-primary"
                        role="img"
                        aria-label="Minh họa đồ họa Turtle hình ngôi sao 5 cánh"
                      >
                        <polygon
                          points="60,12 73,44 108,46 80,68 89,102 60,82 31,102 40,68 12,46 47,44"
                          fill="currentColor"
                          fillOpacity="0.16"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="mt-1 text-2xs font-medium text-muted-foreground">
                        Turtle Canvas
                      </span>
                    </div>
                  </div>

                  {/* Mini feature pills at bottom of preview */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pillar-ai/15 text-pillar-ai-text">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold tabular-nums text-foreground">
                          8 dạng bài tập
                        </p>
                        <p className="truncate text-2xs text-muted-foreground">Kéo thả · Điền từ · Code</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pillar-office/15 text-pillar-office-text">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-foreground">Chứng chỉ QR</p>
                        <p className="truncate text-2xs text-muted-foreground">Xuất PDF/PNG xác thực</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Course Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                4 Trụ cột học liệu cốt lõi
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Lộ trình rõ ràng từ chương trình chính khóa SGK 6–9 đến các kỹ năng số chuyên sâu.
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Xem toàn bộ khóa học
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catList.map((cat) => {
              const theme = getPillarTheme(cat.pillar);
              const Icon = theme.icon;
              return (
                <Link key={cat.id} href={`/courses?pillar=${cat.slug}`} className="group block">
                  <Card
                    className={cn(
                      "h-full overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-dropdown",
                      theme.borderHoverClass,
                    )}
                  >
                    <div className={cn("h-1.5 w-full", theme.topBarClass)} />
                    <CardContent className="flex h-full flex-col gap-3 pt-5">
                      <div
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-xl border",
                          theme.iconBoxClass,
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-bold text-foreground transition-colors group-hover:text-primary">
                        {cat.name}
                      </h3>
                      <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
                        {cat.short_description}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        Xem lộ trình{" "}
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Courses */}
        <section className="border-y border-border/80 bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Khóa học nổi bật
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Xem trước mục lục chi tiết từng khóa — đăng nhập để bắt đầu học và tích lũy chứng
                  chỉ.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                Lọc theo khối &amp; cấp độ <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courseList.map((course) => {
                const pillar = course.category?.pillar ?? "sgk_kntt";
                const theme = getPillarTheme(pillar);
                const PillarIcon = theme.icon;

                return (
                  <Link key={course.id} href={`/courses/${course.slug}`} className="group block">
                    <Card
                      className={cn(
                        "flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-dropdown",
                        theme.borderHoverClass,
                      )}
                    >
                      {/* Pillar Accent Banner */}
                      <div
                        className={cn(
                          "flex items-center justify-between gap-2 px-4 py-2.5",
                          theme.bannerBgClass,
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-2xs font-semibold",
                            theme.badgeClass,
                          )}
                        >
                          <PillarIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {PILLAR_LABELS[pillar]}
                        </span>
                        {course.grade_level ? (
                          <Badge variant="primary" className="text-2xs">
                            Lớp {course.grade_level}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-2xs">
                            {LEVEL_LABELS[course.level]}
                          </Badge>
                        )}
                      </div>

                      <CardContent className="flex flex-1 flex-col gap-2.5 pt-4">
                        <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                          {course.title}
                        </h3>
                        {course.subtitle && (
                          <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                            {course.subtitle}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium text-warning-text">
                            <Award className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                            Chứng chỉ QR
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-primary">
                            Mục lục
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Public Announcements */}
        {announcementList.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-foreground">
              <Megaphone className="h-5 w-5 text-primary" aria-hidden="true" />
              Thông báo từ giáo viên
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {announcementList.map((a) => (
                <Card key={a.id}>
                  <CardContent className="space-y-2 pt-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-foreground">{a.title}</h3>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatDate(a.published_at)}
                      </span>
                    </div>
                    <div
                      className="prose prose-sm max-w-none text-muted-foreground"
                      dangerouslySetInnerHTML={{
                        __html: renderRichContentWithMath(a.content_html),
                      }}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      <PublicFooter
        caption={`${school?.name || "N-learning"} — Kho học liệu tự học Tin học THCS (Lớp 6–9)`}
      />
    </div>
  );
}
