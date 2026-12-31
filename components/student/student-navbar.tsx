"use client";

import { logoutAction } from "@/app/(auth)/login/actions";
import { TitleBadge } from "@/components/gamification/title-badge";
import { LogoMark } from "@/components/ui/logo";
import { studentMobileNavItems, studentNavItems } from "@/config/navigation";
import { cn, getInitials } from "@/lib/utils";
import type { Profile, TitleColorToken } from "@/types/database";
import {
  Bell,
  ChevronDown,
  Flame,
  GraduationCap,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface StudentNavbarProps {
  profile: Profile;
  totalXp: number;
  currentLevel: number;
  currentStreak: number;
  equippedTitleName: string | null;
  equippedTitleColor: TitleColorToken | null;
  unreadNotificationsCount: number;
}

function isNavActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/courses") return pathname === "/courses" || pathname.startsWith("/courses/") || pathname.startsWith("/learn/");
  return pathname === href || pathname.startsWith(`${href}/`);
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const subtitle =
    profile.role !== "student"
      ? "Chế độ xem bài giảng"
      : profile.class?.name
        ? `Lớp ${profile.class.name}`
        : profile.grade_level
          ? `Khối ${profile.grade_level} · Tự do`
          : "Học sinh tự học";

  const shortName = profile.full_name.trim().split(/\s+/).slice(-2).join(" ");

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Left: Brand + 5 core nav items */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-5">
            <Link href="/dashboard" aria-label="N-learning Trang học tập" className="min-w-0 shrink-0">
              <LogoMark subtitle={subtitle} />
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu học sinh">
              {studentNavItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                      active
                        ? "bg-primary/12 text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {item.title}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Gamification pill, Bell, Theme, Account Dropdown */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {profile.role !== "student" ? (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 sm:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Quản trị
              </Link>
            ) : (
              <Link
                href="/leaderboard"
                title={`Chuỗi ${currentStreak} ngày · Cấp độ ${currentLevel} (${totalXp} XP)`}
                className="hidden items-center gap-2 rounded-full border border-border bg-background/80 px-2.5 py-1 text-2xs font-semibold transition-colors hover:border-primary/40 md:inline-flex"
              >
                <span className="inline-flex items-center gap-1 tabular-nums text-warning-text">
                  <Flame className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  {currentStreak}
                </span>
                <span className="h-3 w-px bg-border" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 tabular-nums text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Lv.{currentLevel} · {totalXp} XP
                </span>
              </Link>
            )}

            {/* Notification Bell */}
            <Link
              href="/notifications"
              aria-label={
                unreadNotificationsCount > 0
                  ? `Thông báo (${unreadNotificationsCount} chưa đọc)`
                  : "Thông báo"
              }
              className={cn(
                "relative flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground sm:h-9 sm:w-9",
                pathname.startsWith("/notifications") && "border-primary/40 bg-primary/10 text-primary",
              )}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-2xs font-bold tabular-nums text-white shadow-xs">
                  {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                </span>
              )}
            </Link>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground sm:h-9 sm:w-9"
              aria-label="Đổi giao diện Sáng / Tối"
            >
              <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
              <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
            </button>

            {/* Account dropdown (Desktop) */}
            <div ref={menuRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Menu tài khoản"
                className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md gradient-primary text-2xs font-bold text-white">
                  {getInitials(profile.full_name)}
                </span>
                <span className="max-w-[96px] truncate">{shortName}</span>
                {equippedTitleName && (
                  <TitleBadge
                    name={equippedTitleName}
                    color={equippedTitleColor}
                    className="hidden xl:inline-flex"
                  />
                )}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-muted-foreground transition-transform duration-150",
                    menuOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-card p-1.5 shadow-dropdown animate-fade-in-down"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-foreground">{profile.full_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      @{profile.username} · {subtitle}
                    </p>
                    {equippedTitleName && (
                      <div className="mt-1.5">
                        <TitleBadge name={equippedTitleName} color={equippedTitleColor} />
                      </div>
                    )}
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      <GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" />
                      Hồ sơ, Huy hiệu & Chứng chỉ QR
                    </Link>
                    <Link
                      href="/change-password"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      Đổi mật khẩu
                    </Link>
                    {profile.role !== "student" && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        Quay lại trang Quản trị
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-border pt-1">
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-destructive-text transition-colors hover:bg-destructive/10"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Đăng xuất
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-foreground lg:hidden"
              aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-down Drawer with backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 mt-16 border-b border-border bg-card px-4 py-4 shadow-modal animate-fade-in-down">
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-border bg-background p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-primary text-sm font-bold text-white">
                {getInitials(profile.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{profile.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
              </div>
              {profile.role === "student" && (
                <div className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
                  <span className="inline-flex items-center gap-1 text-2xs font-bold text-warning-text">
                    <Flame className="h-3 w-3 text-warning" aria-hidden="true" />
                    {currentStreak} ngày
                  </span>
                  <span className="text-2xs font-bold text-primary">
                    Lv.{currentLevel} · {totalXp} XP
                  </span>
                </div>
              )}
            </div>

            {equippedTitleName && (
              <div className="mb-3">
                <TitleBadge name={equippedTitleName} color={equippedTitleColor} />
              </div>
            )}

            <div className="flex flex-col gap-1">
              {studentNavItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active ? "bg-primary/12 text-primary" : "text-foreground hover:bg-accent",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.title}
                  </Link>
                );
              })}

              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/profile")
                    ? "bg-primary/12 text-primary"
                    : "text-foreground hover:bg-accent",
                )}
              >
                <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
                Hồ sơ & Chứng chỉ QR
              </Link>

              <Link
                href="/change-password"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
              >
                <KeyRound className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                Đổi mật khẩu
              </Link>

              {profile.role !== "student" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/10"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Quay lại trang Quản trị
                </Link>
              )}

              <div className="mt-2 border-t border-border pt-2">
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 text-sm font-semibold text-destructive-text hover:bg-destructive/15"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Đăng xuất tài khoản
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (thumb-friendly >= 48px targets) */}
      <nav
        aria-label="Điều hướng nhanh điện thoại"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/90 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {studentMobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-2xs font-medium transition-colors",
                  active ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-b-full bg-primary"
                  />
                )}
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{item.title}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
