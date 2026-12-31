"use server";

import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LeaderboardEntry } from "@/types/database";

export async function fetchLeaderboardAction(
  scope: "class" | "grade" | "global",
  period: "week" | "all_time",
  gradeLevel?: number,
) {
  await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("get_leaderboard", {
    p_scope: scope,
    p_period: period,
    p_grade_level: gradeLevel ?? null,
    p_limit: 50,
  });

  if (error) return { error: error.message };
  return {
    data: data as {
      scope: string;
      period: string;
      grade_level: number;
      entries: LeaderboardEntry[];
      my_rank: LeaderboardEntry | null;
    },
  };
}
