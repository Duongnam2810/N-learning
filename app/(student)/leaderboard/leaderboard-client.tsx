"use client";

import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Button, Card, CardContent, Select } from "@/components/ui";
import type { LeaderboardEntry, Profile } from "@/types/database";
import { Flame, Medal, Sparkles, Trophy } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Trophy className="h-6 w-6 text-warning" />
            Bảng xếp hạng thi đua tự học
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tích lũy XP trung thực qua bài học, bài tập tương tác, lập trình Python, sản phẩm thực
            hành và Test cuối khóa.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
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
        <div className="flex flex-wrap gap-1.5">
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
            className="w-36"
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
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary text-sm font-bold text-white">
                #{myRank.rank_pos}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-foreground">
                    Thứ hạng của em: {myRank.full_name}
                  </span>
                  <TitleBadge name={myRank.title_name} color={myRank.title_color} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Lv.{myRank.current_level} · Chuỗi {myRank.current_streak} ngày
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-primary">{myRank.score_xp} XP</p>
              <p className="text-2xs text-muted-foreground">
                {period === "week" ? "XP tuần này" : "Tổng XP"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Leaderboard Table */}
      <Card>
        <CardContent className="pt-6">
          {entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Chưa có dữ liệu xếp hạng trong phạm vi này.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="w-16">Hạng</th>
                    <th>Học sinh & Danh hiệu</th>
                    <th>Lớp / Khối</th>
                    <th>Cấp độ</th>
                    <th>Chuỗi ngày</th>
                    <th className="text-right">
                      {period === "week" ? "XP Tuần này" : "Tổng XP"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const isMe = entry.user_id === profile.id;
                    return (
                      <tr
                        key={entry.user_id}
                        className={isMe ? "bg-primary/10 font-semibold" : undefined}
                      >
                        <td>
                          {entry.rank_pos <= 3 ? (
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                                entry.rank_pos === 1
                                  ? "bg-warning/20 text-warning"
                                  : entry.rank_pos === 2
                                    ? "bg-muted text-foreground"
                                    : "bg-info/15 text-info"
                              }`}
                            >
                              <Medal className="h-4 w-4" />
                            </span>
                          ) : (
                            <span className="font-mono text-xs text-muted-foreground">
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
                        </td>
                        <td className="text-xs text-muted-foreground">
                          {entry.class_name
                            ? `Lớp ${entry.class_name}`
                            : entry.grade_level
                              ? `Khối ${entry.grade_level} (Tự do)`
                              : "Tự do"}
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                            <Sparkles className="h-3 w-3" />
                            Lv.{entry.current_level}
                          </span>
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
                            <Flame className="h-3 w-3" />
                            {entry.current_streak}
                          </span>
                        </td>
                        <td className="text-right font-mono text-sm font-bold text-foreground">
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
