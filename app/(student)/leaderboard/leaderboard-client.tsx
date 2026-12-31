"use client";

import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Button, Card, CardContent, Select } from "@/components/ui";
import { cn, getInitials } from "@/lib/utils";
import type { LeaderboardEntry, Profile } from "@/types/database";
import { Crown, Flame, Medal, Sparkles, Trophy } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { fetchLeaderboardAction } from "./actions";

export function LeaderboardClient({
  profile,
  initialScope,
  initialEntries,
  initialMyRank,
}: {
  profile: Profile;
  initialScope: "class" | "global";
  initialEntries: LeaderboardEntry[];
  initialMyRank: LeaderboardEntry | null;
}) {
  const [scope, setScope] = useState<"class" | "grade" | "global">(initialScope);
  const [period, setPeriod] = useState<"week" | "all_time">("week");
  const [grade, setGrade] = useState<number>(profile.grade_level ?? 6);
  const [entries, setEntries] = useState<LeaderboardEntry[]>(initialEntries);
  const [myRank, setMyRank] = useState<LeaderboardEntry | null>(initialMyRank);
  const [isPending, startTransition] = useTransition();

  function reload(
    nextScope: "class" | "grade" | "global",
    nextPeriod: "week" | "all_time",
    nextGrade: number,
  ) {
    setScope(nextScope);
    setPeriod(nextPeriod);
    setGrade(nextGrade);
    startTransition(async () => {
      const res = await fetchLeaderboardAction(nextScope, nextPeriod, nextGrade);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data) {
        setEntries(res.data.entries || []);
        setMyRank(res.data.my_rank || null);
      }
    });
  }

  const topThree = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground">
            <Trophy className="h-6 w-6 text-warning" aria-hidden="true" />
            Bảng xếp hạng thi đua tự học
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tích lũy XP trung thực qua bài học, bài tập tương tác, lập trình Python, sản phẩm thực
            hành và Test cuối khóa.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-card">
          <Button
            type="button"
            size="sm"
            variant={period === "week" ? "default" : "ghost"}
            disabled={isPending}
            onClick={() => reload(scope, "week", grade)}
          >
            Tuần này
          </Button>
          <Button
            type="button"
            size="sm"
            variant={period === "all_time" ? "default" : "ghost"}
            disabled={isPending}
            onClick={() => reload(scope, "all_time", grade)}
          >
            Tổng tích lũy
          </Button>
        </div>
      </div>

      {/* Scope controls */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {profile.class_id && (
            <Button
              type="button"
              size="sm"
              variant={scope === "class" ? "default" : "outline"}
              disabled={isPending}
              onClick={() => reload("class", period, grade)}
            >
              Lớp của tôi ({profile.class?.name})
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={scope === "grade" ? "default" : "outline"}
            disabled={isPending}
            onClick={() => reload("grade", period, grade)}
          >
            Theo Khối lớp
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === "global" ? "default" : "outline"}
            disabled={isPending}
            onClick={() => reload("global", period, grade)}
          >
            Toàn hệ thống
          </Button>
        </div>

        {scope === "grade" && (
          <Select
            aria-label="Chọn khối lớp"
            value={String(grade)}
            onChange={(e) => reload("grade", period, Number(e.target.value))}
            containerClassName="w-36"
            options={[
              { value: "6", label: "Khối 6" },
              { value: "7", label: "Khối 7" },
              { value: "8", label: "Khối 8" },
              { value: "9", label: "Khối 9" },
            ]}
          />
        )}
      </div>

      {/* My Rank pinned card */}
      {myRank && (
        <Card className="border-primary/40 bg-primary/8">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl gradient-primary text-sm font-extrabold tabular-nums text-white shadow-xs">
                #{myRank.rank_pos}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-foreground">
                    Thứ hạng của em: {myRank.full_name}
                  </span>
                  <TitleBadge name={myRank.title_name} color={myRank.title_color} />
                </div>
                <p className="text-xs tabular-nums text-muted-foreground">
                  Lv.{myRank.current_level} · Chuỗi {myRank.current_streak} ngày
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-xl font-extrabold text-primary">{myRank.score_xp} XP</p>
              <p className="text-2xs text-muted-foreground">
                {period === "week" ? "XP tuần này" : "Tổng XP"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top 3 Visual Podium */}
      {topThree.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-1 gap-3.5 transition-opacity md:grid-cols-3 md:items-end",
            isPending && "opacity-60",
          )}
        >
          {topThree.map((entry) => {
            const isFirst = entry.rank_pos === 1;
            const isSecond = entry.rank_pos === 2;
            const isMe = entry.user_id === profile.id;

            const orderClass = isFirst
              ? "md:order-2"
              : isSecond
                ? "md:order-1"
                : "md:order-3";

            const cardAccent = isFirst
              ? "border-warning/50 bg-gradient-to-b from-warning/12 to-card md:pb-2"
              : isSecond
                ? "border-primary/35 bg-gradient-to-b from-primary/8 to-card"
                : "border-info/35 bg-gradient-to-b from-info/8 to-card";

            const badgeColor = isFirst
              ? "bg-warning/20 text-warning-text border-warning/40"
              : isSecond
                ? "bg-primary/15 text-primary border-primary/30"
                : "bg-info/15 text-info-text border-info/30";

            return (
              <Card key={entry.user_id} className={cn("overflow-hidden", orderClass, cardAccent)}>
                <CardContent className="flex flex-col items-center gap-2.5 pt-5 text-center">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-2xs font-bold tabular-nums",
                        badgeColor,
                      )}
                    >
                      {isFirst ? (
                        <Crown className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                      ) : (
                        <Medal className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Hạng #{entry.rank_pos}
                    </span>
                    {isMe && (
                      <Badge variant="primary" className="text-2xs">
                        Bạn
                      </Badge>
                    )}
                  </div>

                  <span
                    className={cn(
                      "flex items-center justify-center rounded-2xl font-extrabold text-white shadow-card",
                      isFirst ? "h-14 w-14 gradient-warning text-lg" : "h-12 w-12 gradient-primary text-sm",
                    )}
                  >
                    {getInitials(entry.full_name)}
                  </span>

                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-bold text-foreground">{entry.full_name}</p>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      <TitleBadge name={entry.title_name} color={entry.title_color} />
                    </div>
                    <p className="text-2xs text-muted-foreground">
                      {entry.class_name
                        ? `Lớp ${entry.class_name}`
                        : entry.grade_level
                          ? `Khối ${entry.grade_level} (Tự do)`
                          : "Tự do"}
                    </p>
                  </div>

                  <div className="mt-1 flex w-full items-center justify-between rounded-xl border border-border/80 bg-card/80 px-3 py-2 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-warning-text">
                      <Flame className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                      {entry.current_streak}d
                    </span>
                    <span className="font-extrabold text-primary">{entry.score_xp} XP</span>
                    <span className="font-semibold text-muted-foreground">
                      Lv.{entry.current_level}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard Table (clean on mobile without cramped horizontal scroll) */}
      <Card className={cn("transition-opacity", isPending && "opacity-60")}>
        <CardContent className="p-0">
          {entries.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-muted-foreground">
              Chưa có dữ liệu xếp hạng trong phạm vi này.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr>
                    <th className="w-14">Hạng</th>
                    <th>Học sinh &amp; Danh hiệu</th>
                    <th className="hidden sm:table-cell">Lớp / Khối</th>
                    <th className="hidden md:table-cell">Cấp độ</th>
                    <th className="hidden sm:table-cell">Chuỗi ngày</th>
                    <th className="!text-right">
                      {period === "week" ? "XP Tuần" : "Tổng XP"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const isMe = entry.user_id === profile.id;
                    const groupLabel = entry.class_name
                      ? `Lớp ${entry.class_name}`
                      : entry.grade_level
                        ? `Khối ${entry.grade_level} (Tự do)`
                        : "Tự do";

                    return (
                      <tr
                        key={entry.user_id}
                        className={isMe ? "bg-primary/10 font-semibold" : undefined}
                      >
                        <td className="tabular-nums">
                          {entry.rank_pos <= 3 ? (
                            <span
                              className={cn(
                                "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                                entry.rank_pos === 1
                                  ? "bg-warning/20 text-warning-text"
                                  : entry.rank_pos === 2
                                    ? "bg-primary/15 text-primary"
                                    : "bg-info/15 text-info-text",
                              )}
                            >
                              <Medal className="h-4 w-4" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="font-mono text-xs font-semibold text-muted-foreground">
                              #{entry.rank_pos}
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-foreground">
                              {entry.full_name}
                            </span>
                            {isMe && (
                              <Badge variant="primary" className="text-2xs">
                                Bạn
                              </Badge>
                            )}
                            <TitleBadge name={entry.title_name} color={entry.title_color} />
                          </div>
                          {/* Compact mobile metadata subtitle */}
                          <p className="mt-0.5 text-2xs tabular-nums text-muted-foreground sm:hidden">
                            {groupLabel} · Lv.{entry.current_level} · {entry.current_streak} ngày
                          </p>
                        </td>
                        <td className="hidden text-xs text-muted-foreground sm:table-cell">
                          {groupLabel}
                        </td>
                        <td className="hidden tabular-nums md:table-cell">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Lv.{entry.current_level}
                          </span>
                        </td>
                        <td className="hidden tabular-nums sm:table-cell">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning-text">
                            <Flame className="h-3 w-3 text-warning" aria-hidden="true" />
                            {entry.current_streak}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-right font-mono text-sm font-extrabold tabular-nums text-foreground">
                          {entry.score_xp} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
