"use client";

import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Button, Card, CardContent, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { PILLAR_LABELS, type CoursePillar, type ShowcaseItem } from "@/types/database";
import { Award, Download, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function ShowcaseClient({ items }: { items: ShowcaseItem[] }) {
  const [pillar, setPillar] = useState<string>("all");

  const filtered = pillar === "all" ? items : items.filter((it) => it.pillar === pillar);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Sparkles className="h-6 w-6 text-warning" />
            Góc Sản phẩm tiêu biểu (Showcase)
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tuyển tập những sản phẩm Word, Excel, PowerPoint và Python xuất sắc do thầy/cô tuyển
            chọn để cả trường cùng tham khảo và học hỏi.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={pillar === "all" ? "default" : "outline"}
          onClick={() => setPillar("all")}
        >
          Tất cả ({items.length})
        </Button>
        {(Object.keys(PILLAR_LABELS) as CoursePillar[]).map((k) => (
          <Button
            key={k}
            type="button"
            size="sm"
            variant={pillar === k ? "default" : "outline"}
            onClick={() => setPillar(k)}
          >
            {PILLAR_LABELS[k]}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="Chưa có sản phẩm nào được ghim lên Showcase"
              description="Hãy hoàn thành thật chỉn chu bài thực hành để được thầy/cô chọn trưng bày tại đây nhé!"
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col border-warning/30">
              <CardContent className="flex flex-1 flex-col gap-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge variant="outline" className="text-2xs">
                    {item.pillar_name}
                  </Badge>
                  {item.teacher_score !== null && (
                    <Badge variant="success" className="gap-1 text-2xs">
                      <Award className="h-3 w-3" />
                      {item.teacher_score}/10
                    </Badge>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-foreground">{item.assignment_title}</h2>
                  <Link
                    href={`/learn/${item.course_slug}/${item.lesson_slug}`}
                    className="mt-0.5 block text-xs text-primary hover:underline"
                  >
                    {item.course_title} · {item.lesson_title}
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-foreground">{item.student_name}</span>
                  {item.class_name && (
                    <span className="text-muted-foreground">· Lớp {item.class_name}</span>
                  )}
                  <TitleBadge name={item.title_name} color={item.title_color} />
                </div>

                {item.showcase_note && (
                  <p className="rounded-lg border border-warning/25 bg-warning/10 p-2.5 text-xs italic text-foreground">
                    &ldquo;{item.showcase_note}&rdquo;
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                  <span className="text-2xs text-muted-foreground">
                    {formatDate(item.showcased_at)}
                  </span>
                  <a
                    href={item.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Xem sản phẩm
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
