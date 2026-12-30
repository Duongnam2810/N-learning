import { BrandCredit } from "@/components/layout/footer";
import { StudentNavbar } from "@/components/student/student-navbar";
import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireLearnerOrStaff();
  const supabase = await createSupabaseServerClient();

  const [{ count: completedCount }, { count: unreadCount }] = await Promise.all([
    supabase
      .from("lesson_progress")
      .select("lesson_id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("is_completed", true),
    supabase
      .from("user_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("is_read", false),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <StudentNavbar
        profile={profile}
        completedLessonsCount={completedCount ?? 0}
        unreadNotificationsCount={unreadCount ?? 0}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-border/80 py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <span>N-learning — Kho học liệu tự học Tin học THCS (Lớp 6–9)</span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
