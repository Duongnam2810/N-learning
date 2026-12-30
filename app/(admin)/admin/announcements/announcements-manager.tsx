"use client";

import { Badge, Button, Card, CardContent, Checkbox, Input, Select, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { Announcement, SchoolClass } from "@/types/database";
import { Pin, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createAnnouncementAction, deleteAnnouncementAction } from "./actions";

const SCOPE_LABELS = {
  public: "Công khai (Trang chủ)",
  school: "Toàn trường",
  grade: "Theo khối",
  class: "Theo lớp",
};

export function AnnouncementsManager({
  announcements,
  classes,
  isAdmin,
}: {
  announcements: Announcement[];
  classes: SchoolClass[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [scope, setScope] = useState(isAdmin ? "public" : "class");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await createAnnouncementAction(fd);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã đăng thông báo!");
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <h2 className="mb-4 text-base font-bold">Tạo thông báo mới</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="md:col-span-2">
                <Input name="title" label="Tiêu đề thông báo (*)" required />
              </div>
              <Select
                name="target_scope"
                label="Phạm vi hiển thị"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                options={
                  isAdmin
                    ? [
                        { value: "public", label: "Công khai (Trang chủ)" },
                        { value: "school", label: "Toàn trường" },
                        { value: "grade", label: "Theo khối lớp" },
                        { value: "class", label: "Theo lớp cụ thể" },
                      ]
                    : [{ value: "class", label: "Theo lớp cụ thể" }]
                }
              />
            </div>

            {scope === "grade" && (
              <Select
                name="target_grade"
                label="Chọn khối"
                defaultValue="6"
                options={[
                  { value: "6", label: "Khối 6" },
                  { value: "7", label: "Khối 7" },
                  { value: "8", label: "Khối 8" },
                  { value: "9", label: "Khối 9" },
                ]}
              />
            )}

            {scope === "class" && (
              <Select name="target_class_id" label="Chọn lớp">
                <option value="">-- Chọn lớp --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.name}
                  </option>
                ))}
              </Select>
            )}

            <Textarea
              name="content_html"
              label="Nội dung thông báo (*)"
              rows={3}
              required
              placeholder="Nhập nội dung thông báo cho học sinh..."
            />

            <Checkbox name="is_pinned" label="Ghim thông báo lên đầu" />

            <Button type="submit" isLoading={isPending}>
              <Plus className="h-4 w-4" />
              Đăng thông báo
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {announcements.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-start justify-between gap-3 py-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {a.is_pinned && (
                    <Badge variant="warning" className="gap-1 text-2xs">
                      <Pin className="h-3 w-3" /> Ghim
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-2xs">
                    {SCOPE_LABELS[a.target_scope]}
                  </Badge>
                  <span className="text-2xs text-muted-foreground">
                    {formatDate(a.published_at, true)}
                  </span>
                </div>
                <h3 className="text-sm font-bold">{a.title}</h3>
                <p className="text-xs text-muted-foreground">
                  {a.content_html.replace(/<[^>]+>/g, " ")}
                </p>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Xóa thông báo"
                disabled={isPending}
                onClick={() => {
                  if (!confirm("Xóa thông báo này?")) return;
                  startTransition(async () => {
                    await deleteAnnouncementAction(a.id);
                    router.refresh();
                  });
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
