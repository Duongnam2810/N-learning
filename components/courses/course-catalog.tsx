"use client";

import { Badge, Card, CardContent, EmptyState, Input, Select } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Course,
  type CourseCategory,
  type CoursePillar,
} from "@/types/database";
import { ArrowRight, BookOpen, Clock, Code2, FileSpreadsheet, Layers, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

const PILLAR_ICONS: Record<CoursePillar, typeof BookOpen> = {
  sgk_kntt: BookOpen,
  python: Code2,
  ai_for_students: Sparkles,
  office_skills: FileSpreadsheet,
};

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (pillarSlug !== "all" && course.category?.slug !== pillarSlug) return false;
      if (gradeFilter !== "all" && String(course.grade_level ?? "") !== gradeFilter) return false;
      if (levelFilter !== "all" && course.level !== levelFilter) return false;
      if (q) {
        const hay = `${course.title} ${course.subtitle || ""} ${course.track_tag || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, pillarSlug, gradeFilter, levelFilter, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Kho khóa học Tin học THCS</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Chọn lộ trình phù hợp — xem trước mục lục công khai và đăng nhập để vào học tương tác.
        </p>
      </div>

      {/* Pillar Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPillarSlug("all")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            pillarSlug === "all"
              ? "border-primary bg-primary text-white"
              : "border-border bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          <Layers className="h-3.5 w-3.5" />
          Tất cả ({courses.length})
        </button>
        {categories.map((cat) => {
          const Icon = PILLAR_ICONS[cat.pillar] || BookOpen;
          const count = courses.filter((c) => c.category_id === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setPillarSlug(cat.slug)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                pillarSlug === cat.slug
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-card sm:grid-cols-3">
        <div className="relative">
          <Input
            label="Tìm kiếm khóa học"
            placeholder="Nhập tên khóa, Python, Excel, Lớp 6..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
        </div>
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
          icon={<BookOpen className="h-6 w-6" />}
          title="Không tìm thấy khóa học phù hợp"
          description="Thử xóa bớt bộ lọc hoặc đổi từ khóa tìm kiếm."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const totalLessons = lessonCounts[course.id] || 0;
            const doneLessons = completedCounts[course.id] || 0;
            const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
            const pillar = course.category?.pillar ?? "sgk_kntt";

            return (
              <Link key={course.id} href={`/courses/${course.slug}`} className="group block">
                <Card className="flex h-full flex-col transition-all hover:border-primary/40 hover:shadow-dropdown">
                  <CardContent className="flex flex-1 flex-col gap-3 pt-5">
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

                    <div>
                      <h2 className="text-lg font-semibold text-foreground group-hover:text-primary">
                        {course.title}
                      </h2>
                      {course.subtitle && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {course.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto space-y-2.5 pt-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {totalLessons} bài học
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          ~{course.estimated_hours} giờ
                        </span>
                      </div>

                      {isLoggedIn && totalLessons > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-2xs text-muted-foreground">
                            <span>Tiến độ của em</span>
                            <span className="font-semibold text-primary">
                              {doneLessons}/{totalLessons} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs font-medium text-primary">
                        <span>{isLoggedIn ? "Vào học / Xem mục lục" : "Xem mục lục khóa học"}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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
