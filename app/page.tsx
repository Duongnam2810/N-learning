import { BrandCredit } from "@/components/layout/footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { renderRichContentWithMath } from "@/lib/sanitize";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Announcement,
  type Course,
  type CourseCategory,
  type CoursePillar,
} from "@/types/database";
import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Megaphone,
  Sparkles,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kho học liệu tự học Tin học THCS (Lớp 6–9)",
};

const PILLAR_ICONS: Record<CoursePillar, typeof BookOpen> = {
  sgk_kntt: BookOpen,
  python: Code2,
  ai_for_students: Sparkles,
  office_skills: FileSpreadsheet,
};

const PILLAR_STYLES: Record<CoursePillar, string> = {
  sgk_kntt: "bg-primary/10 text-primary border-primary/20",
  python: "bg-success/10 text-success border-success/20",
  ai_for_students: "bg-warning/10 text-warning border-warning/20",
  office_skills: "bg-info/10 text-info border-info/20",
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
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/80 bg-gradient-to-b from-primary/5 via-background to-background">
          <div className="mx-auto max-w-6xl px-4 py-14 lg:py-20">
            <div className="max-w-3xl space-y-5">
              <Badge variant="primary" className="gap-1.5 px-3 py-1">
                <GraduationCap className="h-3.5 w-3.5" />
                Nền tảng tự học Tin học THCS — Lớp 6 đến Lớp 9
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Tự học vững kiến thức trên lớp, bứt phá{" "}
                <span className="text-primary">Python, AI & Tin học văn phòng</span>
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                Kho học liệu tương tác bám sát bộ SGK <strong>Kết nối tri thức với cuộc sống</strong>{" "}
                (tích hợp mở rộng nâng cao), kết hợp bài tập kéo thả – điền từ xen kẽ ngay trong bài,
                lập trình Python, AI ứng dụng và dự án thực hành Word, Excel, PowerPoint.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/courses"
                  className="inline-flex h-11 items-center gap-2 rounded-lg gradient-primary px-5 text-sm font-semibold text-white shadow-sm hover:opacity-95"
                >
                  <Layers className="h-4 w-4" />
                  Khám phá kho khóa học
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!profile ? (
                  <Link
                    href="/register"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    <UserPlus className="h-4 w-4 text-primary" />
                    Đăng ký miễn phí (không cần email)
                  </Link>
                ) : (
                  <Link
                    href={profile.role === "student" ? "/dashboard" : "/admin"}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    Tiếp tục học tập
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4 Course Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">4 Trụ cột học liệu cốt lõi</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Lộ trình rõ ràng từ chương trình chính khóa SGK 6–9 đến các kỹ năng số chuyên sâu.
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Xem toàn bộ khóa học
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catList.map((cat) => {
              const Icon = PILLAR_ICONS[cat.pillar] || BookOpen;
              return (
                <Link key={cat.id} href={`/courses?pillar=${cat.slug}`} className="group block">
                  <Card className="h-full transition-all hover:border-primary/40 hover:shadow-dropdown">
                    <CardContent className="flex h-full flex-col gap-3 pt-5">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${PILLAR_STYLES[cat.pillar]}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-semibold text-foreground group-hover:text-primary">
                        {cat.name}
                      </h3>
                      <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
                        {cat.short_description}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                        Xem lộ trình <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Courses */}
        <section className="border-y border-border/80 bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Khóa học nổi bật</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Xem trước mục lục chi tiết từng khóa — đăng nhập để bắt đầu học và tích lũy chứng chỉ.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Lọc theo khối & cấp độ <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {courseList.map((course) => {
                const pillar = course.category?.pillar ?? "sgk_kntt";
                return (
                  <Link key={course.id} href={`/courses/${course.slug}`} className="group block">
                    <Card className="flex h-full flex-col transition-all hover:border-primary/40 hover:shadow-dropdown">
                      <CardContent className="flex flex-1 flex-col gap-2.5 pt-5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="text-2xs">
                            {PILLAR_LABELS[pillar]}
                          </Badge>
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
                        <h3 className="line-clamp-2 text-base font-semibold group-hover:text-primary">
                          {course.title}
                        </h3>
                        {course.subtitle && (
                          <p className="line-clamp-2 flex-1 text-xs text-muted-foreground">
                            {course.subtitle}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5 text-warning" />
                            Có chứng chỉ
                          </span>
                          <span className="font-medium text-primary">Xem mục lục →</span>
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
          <section className="mx-auto max-w-6xl px-4 py-12">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
              <Megaphone className="h-5 w-5 text-primary" />
              Thông báo từ giáo viên
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {announcementList.map((a) => (
                <Card key={a.id}>
                  <CardContent className="space-y-2 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-foreground">{a.title}</h3>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDate(a.published_at)}
                      </span>
                    </div>
                    <div
                      className="prose prose-sm max-w-none text-muted-foreground dark:prose-invert"
                      dangerouslySetInnerHTML={{ __html: renderRichContentWithMath(a.content_html) }}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border/80 bg-card py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <span>
            {school?.name || "N-learning"} — Kho học liệu tự học Tin học THCS (Lớp 6–9)
          </span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
