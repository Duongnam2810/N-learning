"use client";

import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { ArrowRight, BookOpen, LayoutDashboard, LogIn, Menu, Moon, Sun, UserPlus, X } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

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

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-6">
          <Link href="/" aria-label="N-learning Trang chủ">
            <LogoMark subtitle={schoolName || "Tin học THCS 6–9"} />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng công khai">
            <Link
              href="/"
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === "/"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              Trang chủ
            </Link>
            <Link
              href="/courses"
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/courses")
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <BookOpen className="h-4 w-4" />
              Kho khóa học
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
            aria-label="Đổi giao diện Sáng / Tối"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="h-4 w-4 dark:hidden" />
          </button>

          {profile ? (
            <Link
              href={profile.role === "student" ? "/dashboard" : "/admin"}
              className="inline-flex h-9 items-center gap-2 rounded-lg gradient-primary px-3.5 text-sm font-medium text-white shadow-sm hover:opacity-95"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">
                {profile.role === "student" ? "Vào học ngay" : "Trang quản trị"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="hidden h-9 items-center gap-1.5 rounded-lg gradient-primary px-3.5 text-sm font-medium text-white shadow-sm hover:opacity-95 sm:inline-flex"
              >
                <UserPlus className="h-4 w-4" />
                Đăng ký miễn phí
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background md:hidden"
            aria-label="Mở menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-card px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Trang chủ
            </Link>
            <Link
              href="/courses"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Kho khóa học
            </Link>
            {!profile && (
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="rounded-lg gradient-primary px-3 py-2 text-center text-sm font-medium text-white"
              >
                Đăng ký tài khoản miễn phí
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
