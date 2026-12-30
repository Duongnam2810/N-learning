"use client";

import { logoutAction } from "@/app/(auth)/login/actions";
import { ROLE_LABELS } from "@/config/navigation";
import { cn, getInitials } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { ChevronDown, Globe, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function UserMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

  return (
    <div ref={rootRef} className="relative ml-1">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Mở menu tài khoản"
        className="flex h-9 items-center gap-2 rounded-xl border border-border/80 bg-background px-1 shadow-card transition-colors hover:border-primary/30 hover:bg-primary/5 sm:px-2.5"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg gradient-primary text-2xs font-bold text-white">
          {getInitials(profile.full_name)}
        </span>
        <span className="hidden text-left md:block">
          <span className="block max-w-[140px] truncate text-xs font-semibold leading-none">
            {profile.full_name}
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-2xs text-muted-foreground">
            <ShieldCheck className="h-3 w-3 text-success" />
            {ROLE_LABELS[profile.role]}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "hidden h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 sm:block",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu tài khoản"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-border bg-card p-1.5 shadow-dropdown"
        >
          <div className="border-b border-border px-2.5 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold">{profile.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">@{profile.username}</p>
          </div>
          <div className="py-1">
            <Link href="/courses" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <Globe className="h-4 w-4 text-muted-foreground" />
              Xem kho khóa học
            </Link>
            <Link
              href="/change-password"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <KeyRound className="h-4 w-4 text-muted-foreground" />
              Đổi mật khẩu
            </Link>
          </div>
          <div className="border-t border-border pt-1">
            <form action={logoutAction}>
              <button
                type="submit"
                role="menuitem"
                className={cn(itemClass, "text-destructive hover:bg-destructive/10")}
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
