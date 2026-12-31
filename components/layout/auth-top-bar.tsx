"use client";

import { ArrowLeft, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";

export function AuthTopBar() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-4 sm:px-6">
      <Link
        href="/"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Về trang chủ
      </Link>
      <button
        type="button"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-card transition-colors hover:border-primary/40 hover:text-foreground"
        aria-label="Đổi giao diện Sáng / Tối"
      >
        <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
        <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
      </button>
    </div>
  );
}
