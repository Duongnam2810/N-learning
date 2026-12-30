"use client";

import { Badge, Button, Card, CardContent, Checkbox, Input, Select, Textarea } from "@/components/ui";
import {
  LEVEL_LABELS,
  PILLAR_LABELS,
  type Course,
  type CourseCategory,
  type CourseLevel,
} from "@/types/database";
import { BookOpen, Edit3, Eye, EyeOff, FolderKanban, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteCourseAction, saveCourseAction, toggleCoursePublishAction } from "./actions";

export function CoursesManager({
  categories,
  courses,
  moduleCounts,
  lessonCounts,
}: {
  categories: CourseCategory[];
  courses: Course[];
  moduleCounts: Record<string, number>;
  lessonCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [filterCat, setFilterCat] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [isPending, startTransition] = useTransition();

  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [descriptionHtml, setDescriptionHtml] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [level, setLevel] = useState<CourseLevel>("basic");
  const [estimatedHours, setEstimatedHours] = useState("6");
  const [certMinLesson, setCertMinLesson] = useState("80");
  const [certMinTest, setCertMinTest] = useState("80");
  const [isPublished, setIsPublished] = useState(true);

  function openCreate() {
    setEditing(null);
    setCategoryId(categories[0]?.id || "");
    setTitle("");
    setSlug("");
    setSubtitle("");
    setDescriptionHtml("");
    setGradeLevel("");
    setLevel("basic");
    setEstimatedHours("6");
    setCertMinLesson("80");
    setCertMinTest("80");
    setIsPublished(true);
    setFormOpen(true);
  }

  function openEdit(c: Course) {
    setEditing(c);
    setCategoryId(c.category_id);
    setTitle(c.title);
    setSlug(c.slug);
    setSubtitle(c.subtitle || "");
    setDescriptionHtml(c.description_html || "");
    setGradeLevel(c.grade_level ? String(c.grade_level) : "");
    setLevel(c.level);
    setEstimatedHours(String(c.estimated_hours));
    setCertMinLesson(String(c.cert_min_lesson_percent));
    setCertMinTest(String(c.cert_min_test_percent));
    setIsPublished(c.is_published);
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveCourseAction({
        id: editing?.id,
        category_id: categoryId,
        title,
        slug: slug || undefined,
        subtitle,
        description_html: descriptionHtml,
        grade_level: gradeLevel ? Number(gradeLevel) : null,
        level,
        estimated_hours: Number(estimatedHours) || 4,
        cert_min_lesson_percent: Number(certMinLesson) || 80,
        cert_min_test_percent: Number(certMinTest) || 80,
        is_published: isPublished,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(editing ? "Đã cập nhật khóa học" : "Đã tạo khóa học mới");
      setFormOpen(false);
      router.refresh();
    });
  }

  const filtered =
    filterCat === "all" ? courses : courses.filter((c) => c.category_id === filterCat);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={filterCat === "all" ? "default" : "outline"}
            onClick={() => setFilterCat("all")}
          >
            Tất cả ({courses.length})
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.id}
              type="button"
              size="sm"
              variant={filterCat === cat.id ? "default" : "outline"}
              onClick={() => setFilterCat(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tạo khóa học mới
        </Button>
      </div>

      {formOpen && (
        <Card className="border-primary/40">
          <CardContent className="pt-6">
            <h2 className="mb-4 text-base font-bold">
              {editing ? `Chỉnh sửa: ${editing.title}` : "Tạo khóa học mới"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Select
                  label="Trụ cột học liệu"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                />
                <Input
                  label="Tên khóa học"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
                <Input
                  label="Đường dẫn slug (tự tạo nếu để trống)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="vd: python-co-ban"
                />
                <Input
                  label="Mô tả ngắn (subtitle)"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                <Select
                  label="Khối lớp (tùy chọn)"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  options={[
                    { value: "", label: "Mọi khối (6–9)" },
                    { value: "6", label: "Lớp 6" },
                    { value: "7", label: "Lớp 7" },
                    { value: "8", label: "Lớp 8" },
                    { value: "9", label: "Lớp 9" },
                  ]}
                />
                <Select
                  label="Cấp độ"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as CourseLevel)}
                  options={[
                    { value: "basic", label: "Cơ bản" },
                    { value: "intermediate", label: "Trung cấp" },
                    { value: "advanced", label: "Nâng cao" },
                  ]}
                />
                <Input
                  label="Thời lượng (giờ)"
                  type="number"
                  step="0.5"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                />
                <Input
                  label="Chứng chỉ: % bài học"
                  type="number"
                  value={certMinLesson}
                  onChange={(e) => setCertMinLesson(e.target.value)}
                />
                <Input
                  label="Chứng chỉ: % Test"
                  type="number"
                  value={certMinTest}
                  onChange={(e) => setCertMinTest(e.target.value)}
                />
              </div>

              <Textarea
                label="Mô tả chi tiết khóa học (hỗ trợ HTML đơn giản)"
                rows={3}
                value={descriptionHtml}
                onChange={(e) => setDescriptionHtml(e.target.value)}
              />

              <Checkbox
                label="Xuất bản công khai trên danh mục /courses"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />

              <div className="flex items-center gap-2">
                <Button type="submit" isLoading={isPending}>
                  {editing ? "Lưu thay đổi" : "Tạo khóa học"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Hủy
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const pillar = course.category?.pillar ?? "sgk_kntt";
          return (
            <Card key={course.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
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
                  <Badge variant={course.is_published ? "success" : "warning"} className="text-2xs">
                    {course.is_published ? "Đang mở" : "Nháp"}
                  </Badge>
                </div>

                <div>
                  <h2 className="text-base font-bold text-foreground">{course.title}</h2>
                  {course.subtitle && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {course.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>{moduleCounts[course.id] || 0} chương</span>
                  <span>{lessonCounts[course.id] || 0} bài học</span>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                  <Link
                    href={`/admin/courses/${course.id}`}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg gradient-primary px-3 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <FolderKanban className="h-3.5 w-3.5" />
                    Soạn nội dung & Test
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="Sửa thông tin khóa học"
                    onClick={() => openEdit(course)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={course.is_published ? "Ẩn khóa học" : "Xuất bản khóa học"}
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await toggleCoursePublishAction(course.id, !course.is_published);
                        if (res.error) toast.error(res.error);
                        else {
                          toast.success(course.is_published ? "Đã chuyển sang Nháp" : "Đã xuất bản");
                          router.refresh();
                        }
                      })
                    }
                  >
                    {course.is_published ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="Xóa khóa học"
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm(`Xóa khóa học "${course.title}" và toàn bộ bài giảng bên trong?`)) return;
                      startTransition(async () => {
                        const res = await deleteCourseAction(course.id);
                        if (res.error) toast.error(res.error);
                        else {
                          toast.success("Đã xóa khóa học");
                          router.refresh();
                        }
                      });
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            <BookOpen className="mx-auto mb-2 h-6 w-6 opacity-50" />
            Chưa có khóa học nào trong mục này.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
