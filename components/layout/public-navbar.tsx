"use client";

import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import {
  ArrowRight,
  BookOpen,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function PublicNavbar({
  schoolName,
  profile,
}: {
  schoolName?: string;
  profile: Profile | null;
}) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/" aria-label="N-learning Trang chủ" className="min-w-0">
              <LogoMark subtitle={schoolName || "Tin học THCS 6–9"} />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng công khai">
              <Link
                href="/"
                aria-current={pathname === "/" ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/"
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                Trang chủ
              </Link>
              <Link
                href="/courses"
                aria-current={pathname.startsWith("/courses") ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/courses")
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Kho khóa học
              </Link>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/35 hover:text-foreground sm:h-9 sm:w-9"
              aria-label="Đổi giao diện Sáng / Tối"
            >
              <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
              <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
            </button>

            {profile ? (
              <Link
                href={profile.role === "student" ? "/dashboard" : "/admin"}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg gradient-primary px-3.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 sm:h-9"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {profile.role === "student" ? "Vào học ngay" : "Trang quản trị"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent sm:h-9"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden xs:inline sm:inline">Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg gradient-primary px-3.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 sm:inline-flex"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Đăng ký miễn phí
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-foreground md:hidden"
              aria-label={open ? "Đóng menu" : "Mở menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 mt-16 border-b border-border bg-card px-4 py-4 shadow-modal animate-fade-in-down">
            <div className="flex flex-col gap-1.5">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/" ? "bg-primary/12 text-primary" : "text-foreground hover:bg-accent",
                )}
              >
                Trang chủ
              </Link>
              <Link
                href="/courses"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/courses")
                    ? "bg-primary/12 text-primary"
                    : "text-foreground hover:bg-accent",
                )}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Kho khóa học
              </Link>
              {!profile && (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-sm font-semibold text-foreground"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg gradient-primary text-sm font-semibold text-white"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
