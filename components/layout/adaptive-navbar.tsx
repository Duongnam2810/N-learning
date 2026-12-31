import { BrandCredit } from "@/components/layout/footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { StudentNavbar } from "@/components/student/student-navbar";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { Profile, TitleColorToken } from "@/types/database";

/**
 * Keeps authenticated learners inside the unified StudentNavbar when browsing
 * `/courses` or `/courses/[courseSlug]`, while visitors see PublicNavbar.
 */
export async function AdaptiveNavbar({
  profile,
  schoolName,
}: {
  profile: Profile | null;
  schoolName?: string;
}) {
  if (!profile) {
    return <PublicNavbar schoolName={schoolName} profile={null} />;
  }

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
    <StudentNavbar
      profile={profile}
      totalXp={gamData?.total_xp ?? 0}
      currentLevel={gamData?.current_level ?? 1}
      currentStreak={gamData?.current_streak ?? 0}
      equippedTitleName={titleObj?.name ?? null}
      equippedTitleColor={titleObj?.color_token ?? null}
      unreadNotificationsCount={unreadCount ?? 0}
    />
  );
}

export function PublicFooter({
  caption,
  hasMobileBottomNav = false,
}: {
  caption: string;
  hasMobileBottomNav?: boolean;
}) {
  return (
    <footer
      className={cn(
        "border-t border-border/80 bg-card pt-5",
        hasMobileBottomNav ? "pb-24 lg:pb-5" : "pb-6",
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
        <span>{caption}</span>
        <BrandCredit />
      </div>
    </footer>
  );
}
