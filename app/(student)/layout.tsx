import { BrandCredit } from "@/components/layout/footer";
import { StudentNavbar } from "@/components/student/student-navbar";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TitleColorToken } from "@/types/database";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const [{ count: unreadCount }, { data: gamData }] = await Promise.all([
    supabase
      .from("user_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("is_read", false),
    supabase
      .from("student_gamification")
      .select("total_xp, current_level, current_streak, equipped_title:titles(name, color_token)")
      .eq("user_id", profile.id)
      .maybeSingle(),
  ]);

  const titleObj = gamData?.equipped_title
    ? ((Array.isArray(gamData.equipped_title)
        ? gamData.equipped_title[0]
        : gamData.equipped_title) as { name?: string; color_token?: TitleColorToken } | null)
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <StudentNavbar
        profile={profile}
        totalXp={gamData?.total_xp ?? 0}
        currentLevel={gamData?.current_level ?? 1}
        currentStreak={gamData?.current_streak ?? 0}
        equippedTitleName={titleObj?.name ?? null}
        equippedTitleColor={titleObj?.color_token ?? null}
        unreadNotificationsCount={unreadCount ?? 0}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      <footer className="border-t border-border/80 bg-card pt-5 pb-24 lg:pb-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
          <span>N-learning — Kho học liệu tự học Tin học THCS (Lớp 6–9)</span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
