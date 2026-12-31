"use client";

import { logoutAction } from "@/app/(auth)/login/actions";
import { TitleBadge } from "@/components/gamification/title-badge";
import { LogoMark } from "@/components/ui/logo";
import { studentNavItems } from "@/config/navigation";
import { cn, getInitials } from "@/lib/utils";
import type { Profile, TitleColorToken } from "@/types/database";
import { Flame, LogOut, Menu, Moon, ShieldCheck, Sparkles, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

interface StudentNavbarProps {
  profile: Profile;
  totalXp: number;
  currentLevel: number;
  currentStreak: number;
  equippedTitleName: string | null;
  equippedTitleColor: TitleColorToken | null;
  unreadNotificationsCount: number;
}

export function StudentNavbar({
  profile,
  totalXp,
  currentLevel,
  currentStreak,
  equippedTitleName,
  equippedTitleColor,
  unreadNotificationsCount,
}: StudentNavbarProps) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const subtitle =
    profile.role !== "student"
      ? "Chế độ xem bài giảng"
      : profile.class?.name
        ? `Lớp ${profile.class.name}`
        : profile.grade_level
          ? `Khối ${profile.grade_level} · Tự do`
          : "Học sinh tự học";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" aria-label="N-learning Trang học tập">
            <LogoMark subtitle={subtitle} />
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Menu học sinh">
            {studentNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.title}
                  {item.href === "/notifications" && unreadNotificationsCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-2xs font-bold text-white">
                      {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          {profile.role !== "student" ? (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Quản trị
            </Link>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              <span
                title="Chuỗi ngày học liên tiếp"
                className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-1 text-2xs font-semibold text-warning"
              >
                <Flame className="h-3 w-3" />
                {currentStreak}
              </span>
              <span
                title={`Cấp độ ${currentLevel}`}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-2xs font-semibold text-primary"
              >
                <Sparkles className="h-3 w-3" />
                Lv.{currentLevel} · {totalXp} XP
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
            aria-label="Đổi giao diện Sáng / Tối"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="h-4 w-4 dark:hidden" />
          </button>

          <Link
            href="/profile"
            className="hidden items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:border-primary/40 sm:flex"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md gradient-primary text-2xs font-bold text-white">
              {getInitials(profile.full_name)}
            </span>
            <span className="max-w-[96px] truncate">{profile.full_name}</span>
            {equippedTitleName && (
              <TitleBadge
                name={equippedTitleName}
                color={equippedTitleColor}
                className="hidden xl:inline-flex"
              />
            )}
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              title="Đăng xuất khỏi máy tính này"
              aria-label="Đăng xuất"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/15"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background lg:hidden"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-3 lg:hidden">
          {profile.role === "student" && (
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-border pb-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning">
                <Flame className="h-3.5 w-3.5" /> Chuỗi {currentStreak} ngày
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Lv.{currentLevel} · {totalXp} XP
              </span>
              {equippedTitleName && (
                <TitleBadge name={equippedTitleName} color={equippedTitleColor} />
              )}
            </div>
          )}
          <div className="flex flex-col gap-1">
            {studentNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium",
                    active ? "bg-primary/10 text-primary" : "text-muted-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.title}
                  </span>
                  {item.href === "/notifications" && unreadNotificationsCount > 0 && (
                    <span className="rounded-full bg-destructive px-1.5 py-0.5 text-2xs font-bold text-white">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </Link>
              );
            })}
            {profile.role !== "student" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary"
              >
                <ShieldCheck className="h-4 w-4" />
                Quay lại trang Quản trị
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
