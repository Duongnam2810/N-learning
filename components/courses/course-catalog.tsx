"use client";

import { Badge, Button, Card, CardContent, EmptyState, Input, Select } from "@/components/ui";
import { getPillarTheme } from "@/lib/pillar-theme";
import { cn } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Course,
  type CourseCategory,
} from "@/types/database";
import { ArrowRight, BookOpen, Clock, Layers, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

interface CourseCatalogProps {
  categories: CourseCategory[];
  courses: Course[];
  lessonCounts: Record<string, number>;
  completedCounts: Record<string, number>;
  isLoggedIn: boolean;
  initialPillar: string;
  initialGrade: string;
  initialLevel: string;
  initialQuery: string;
}

export function CourseCatalog({
  categories,
  courses,
  lessonCounts,
  completedCounts,
  isLoggedIn,
  initialPillar,
  initialGrade,
  initialLevel,
  initialQuery,
}: CourseCatalogProps) {
  const [pillarSlug, setPillarSlug] = useState(initialPillar);
  const [gradeFilter, setGradeFilter] = useState(initialGrade);
  const [levelFilter, setLevelFilter] = useState(initialLevel);
  const [query, setQuery] = useState(initialQuery);

  const hasActiveFilters =
    pillarSlug !== "all" || gradeFilter !== "all" || levelFilter !== "all" || query.trim() !== "";

  function resetFilters() {
    setPillarSlug("all");
    setGradeFilter("all");
    setLevelFilter("all");
    setQuery("");
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (pillarSlug !== "all" && course.category?.slug !== pillarSlug) return false;
      if (gradeFilter !== "all" && String(course.grade_level ?? "") !== gradeFilter) return false;
      if (levelFilter !== "all" && course.level !== levelFilter) return false;
      if (q) {
        const hay =
          `${course.title} ${course.subtitle || ""} ${course.track_tag || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, pillarSlug, gradeFilter, levelFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Kho khóa học Tin học THCS
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chọn lộ trình phù hợp trong 4 trụ cột — xem trước mục lục và vào học tương tác ngay.
          </p>
        </div>
        {hasActiveFilters && (
          <Button type="button" size="sm" variant="outline" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa bộ lọc ({filtered.length}/{courses.length})
          </Button>
        )}
      </div>

      {/* Pillar Tabs — horizontal scroll on phones, wrap on desktop, pillar-colored active pills */}
      <div
        role="tablist"
        aria-label="Lọc theo 4 trụ cột khóa học"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap"
      >
        <button
          type="button"
          role="tab"
          aria-selected={pillarSlug === "all"}
          onClick={() => setPillarSlug("all")}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-9",
            pillarSlug === "all"
              ? "border-primary bg-primary text-primary-foreground shadow-xs"
              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
          )}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Tất cả <span className="tabular-nums">({courses.length})</span>
        </button>
        {categories.map((cat) => {
          const theme = getPillarTheme(cat.pillar);
          const Icon = theme.icon;
          const count = courses.filter((c) => c.category_id === cat.id).length;
          const isSelected = pillarSlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setPillarSlug(cat.slug)}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-9",
                isSelected
                  ? cn(theme.activeTabClass, "shadow-xs")
                  : cn("border-border bg-card text-muted-foreground hover:text-foreground", theme.borderHoverClass),
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {cat.name} <span className="tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-card sm:grid-cols-3">
        <Input
          label="Tìm kiếm khóa học"
          placeholder="Nhập tên khóa, Python, Excel, Lớp 6..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          icon={<Search className="h-4 w-4" />}
        />
        <Select
          label="Khối lớp (dành cho SGK KNTT)"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          options={[
            { value: "all", label: "Tất cả khối lớp" },
            { value: "6", label: "Lớp 6" },
            { value: "7", label: "Lớp 7" },
            { value: "8", label: "Lớp 8" },
            { value: "9", label: "Lớp 9" },
          ]}
        />
        <Select
          label="Cấp độ"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          options={[
            { value: "all", label: "Mọi cấp độ" },
            { value: "basic", label: "Cơ bản" },
            { value: "intermediate", label: "Trung cấp" },
            { value: "advanced", label: "Nâng cao" },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          headingAs="h2"
          icon={<BookOpen className="h-6 w-6" />}
          title="Không tìm thấy khóa học phù hợp"
          description="Thử xóa bớt bộ lọc hoặc đổi từ khóa tìm kiếm để xem toàn bộ kho học liệu."
          action={hasActiveFilters ? { label: "Xóa tất cả bộ lọc", onClick: resetFilters } : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const totalLessons = lessonCounts[course.id] || 0;
            const doneLessons = completedCounts[course.id] || 0;
            const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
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
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-2xs font-semibold",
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

                  <CardContent className="flex flex-1 flex-col gap-3 pt-4">
                    <div>
                      <h2 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {course.title}
                      </h2>
                      {course.subtitle && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {course.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto space-y-2.5 pt-2">
                      <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          {totalLessons} bài học
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />~
                          {course.estimated_hours} giờ
                        </span>
                      </div>

                      {isLoggedIn && totalLessons > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-2xs tabular-nums text-muted-foreground">
                            <span>Tiến độ của em</span>
                            <span className="font-semibold text-primary">
                              {doneLessons}/{totalLessons} ({pct}%)
                            </span>
                          </div>
                          <div
                            role="progressbar"
                            aria-label={`Tiến độ khóa ${course.title}`}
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
                      )}

                      <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs font-semibold text-primary">
                        <span>{isLoggedIn ? "Vào học / Xem mục lục" : "Xem mục lục khóa học"}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
