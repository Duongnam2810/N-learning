import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserNotification } from "@/types/database";
import type { Metadata } from "next";
import { NotificationsList } from "./notifications-list";

export const metadata: Metadata = {
  title: "Thông báo",
};

export default async function NotificationsPage() {
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const { data } = await supabase
    .from("user_notifications")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return <NotificationsList notifications={(data as UserNotification[] | null) ?? []} />;
}
