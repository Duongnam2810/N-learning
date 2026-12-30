"use client";

import { Badge, Button, Card, CardContent, Input, Select } from "@/components/ui";
import type { Profile, SchoolClass } from "@/types/database";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createClassAction, deleteClassAction, toggleTeacherClassAction } from "./actions";

export function ClassesManager({
  classes,
  teachers,
  teacherAssignments,
  isAdmin,
}: {
  classes: SchoolClass[];
  teachers: Array<Pick<Profile, "id" | "full_name" | "username" | "role">>;
  teacherAssignments: Array<{ teacher_id: string; class_id: string }>;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [gradeFilter, setGradeFilter] = useState("all");
  const [isPending, startTransition] = useTransition();

  const filtered =
    gradeFilter === "all"
      ? classes
      : classes.filter((c) => String(c.grade_level) === gradeFilter);

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await createClassAction(fd);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã tạo lớp học mới");
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <h2 className="mb-3 text-base font-bold">Thêm lớp học mới</h2>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <Input name="name" label="Tên lớp (*)" placeholder="Ví dụ: 6A1" required />
            <Select
              name="grade_level"
              label="Khối lớp (*)"
              defaultValue="6"
              options={[
                { value: "6", label: "Khối 6" },
                { value: "7", label: "Khối 7" },
                { value: "8", label: "Khối 8" },
                { value: "9", label: "Khối 9" },
              ]}
            />
            <Input
              name="homeroom_teacher_name"
              label="Giáo viên chủ nhiệm (tùy chọn)"
              placeholder="Cô Nguyễn Thị B"
            />
            <Button type="submit" isLoading={isPending}>
              <Plus className="h-4 w-4" />
              Tạo lớp
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {["all", "6", "7", "8", "9"].map((g) => (
          <Button
            key={g}
            type="button"
            size="sm"
            variant={gradeFilter === g ? "default" : "outline"}
            onClick={() => setGradeFilter(g)}
          >
            {g === "all" ? `Tất cả (${classes.length})` : `Khối ${g}`}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((cls) => {
          const assignedIds = new Set(
            teacherAssignments.filter((a) => a.class_id === cls.id).map((a) => a.teacher_id),
          );
          return (
            <Card key={cls.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="primary" className="text-2xs">
                      Khối {cls.grade_level}
                    </Badge>
                    <h3 className="mt-1 text-lg font-bold">Lớp {cls.name}</h3>
                    {cls.homeroom_teacher_name && (
                      <p className="text-xs text-muted-foreground">
                        GVCN: {cls.homeroom_teacher_name}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Xóa lớp ${cls.name}`}
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm(`Xóa lớp ${cls.name}?`)) return;
                      startTransition(async () => {
                        const res = await deleteClassAction(cls.id);
                        if (res.error) toast.error(res.error);
                        else router.refresh();
                      });
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                  <span>
                    Mã lớp:{" "}
                    <strong className="font-mono text-primary">{cls.join_code}</strong>
                  </span>
                  <button
                    type="button"
                    aria-label="Sao chép mã lớp"
                    onClick={() => {
                      navigator.clipboard?.writeText(cls.join_code);
                      toast.success(`Đã sao chép mã lớp ${cls.join_code}`);
                    }}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Chép
                  </button>
                </div>

                {isAdmin && teachers.length > 0 && (
                  <div className="space-y-1.5 border-t border-border pt-2.5">
                    <p className="text-2xs font-semibold uppercase text-muted-foreground">
                      Giáo viên phụ trách
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {teachers.map((t) => {
                        const checked = assignedIds.has(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await toggleTeacherClassAction(t.id, cls.id, !checked);
                                router.refresh();
                              })
                            }
                            className={`rounded-md border px-2 py-1 text-2xs font-medium transition-colors ${
                              checked
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {t.full_name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
