import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LeaderboardEntry } from "@/types/database";
import type { Metadata } from "next";
import { LeaderboardClient } from "./leaderboard-client";

export const metadata: Metadata = {
  title: "Bảng xếp hạng thi đua",
};

export default async function LeaderboardPage() {
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const initialScope: "class" | "global" = profile.class_id ? "class" : "global";
  const { data } = await supabase.rpc("get_leaderboard", {
    p_scope: initialScope,
    p_period: "week",
    p_grade_level: profile.grade_level ?? 6,
    p_limit: 50,
  });

  const payload = (data as {
    entries?: LeaderboardEntry[];
    my_rank?: LeaderboardEntry | null;
  } | null) ?? {};

  return (
    <LeaderboardClient
      profile={profile}
      initialScope={initialScope}
      initialEntries={payload.entries ?? []}
      initialMyRank={payload.my_rank ?? null}
    />
  );
}
