"use client";

import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Card, CardContent, EmptyState } from "@/components/ui";
import { getPillarTheme } from "@/lib/pillar-theme";
import { cn, formatDate } from "@/lib/utils";
import { PILLAR_LABELS, type CoursePillar, type ShowcaseItem } from "@/types/database";
import { Award, Download, Layers, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function ShowcaseClient({ items }: { items: ShowcaseItem[] }) {
  const [pillar, setPillar] = useState<string>("all");

  const filtered = pillar === "all" ? items : items.filter((it) => it.pillar === pillar);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground">
            <Sparkles className="h-6 w-6 text-warning" aria-hidden="true" />
            Góc Sản phẩm tiêu biểu (Showcase)
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tuyển tập những sản phẩm Word, Excel, PowerPoint và Python xuất sắc do thầy/cô tuyển
            chọn để cả trường cùng tham khảo và học hỏi.
          </p>
        </div>
      </div>

      {/* Pillar filter bar with per-pillar counts */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">
        <button
          type="button"
          onClick={() => setPillar("all")}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-9",
            pillar === "all"
              ? "border-primary bg-primary text-primary-foreground shadow-xs"
              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
          )}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Tất cả <span className="tabular-nums">({items.length})</span>
        </button>
        {(Object.keys(PILLAR_LABELS) as CoursePillar[]).map((k) => {
          const theme = getPillarTheme(k);
          const Icon = theme.icon;
          const count = items.filter((it) => it.pillar === k).length;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setPillar(k)}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-9",
                pillar === k
                  ? cn(theme.activeTabClass, "shadow-xs")
                  : cn(
                      "border-border bg-card text-muted-foreground hover:text-foreground",
                      theme.borderHoverClass,
                    ),
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {PILLAR_LABELS[k]} <span className="tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              headingAs="h2"
              icon={<Sparkles className="h-6 w-6" />}
              title="Chưa có sản phẩm nào được ghim lên Showcase"
              description="Hãy hoàn thành thật chỉn chu bài thực hành để được thầy/cô chọn trưng bày tại đây nhé!"
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const theme = getPillarTheme(item.pillar);
            const PillarIcon = theme.icon;
            return (
              <Card
                key={item.id}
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
                    {item.pillar_name}
                  </span>
                  {item.teacher_score !== null && (
                    <Badge variant="success" className="gap-1 text-2xs tabular-nums">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      {item.teacher_score}/10
                    </Badge>
                  )}
                </div>

                <CardContent className="flex flex-1 flex-col gap-3 pt-4">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{item.assignment_title}</h2>
                    <Link
                      href={`/learn/${item.course_slug}/${item.lesson_slug}`}
                      className="mt-0.5 block text-xs font-medium text-primary hover:underline"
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
                    <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs italic leading-relaxed text-foreground">
                      &ldquo;{item.showcase_note}&rdquo;
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                    <span className="text-2xs tabular-nums text-muted-foreground">
                      {formatDate(item.showcased_at)}
                    </span>
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Xem sản phẩm
                    </a>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
