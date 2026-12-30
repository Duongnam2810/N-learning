import type { LucideIcon } from "lucide-react";

export type UserRole = "student" | "teacher" | "admin";
export type AccountStatus = "active" | "pending" | "locked";

export interface NavItem {
  title: string;
  href: string;
  icon?: LucideIcon;
  badge?: string | number;
  disabled?: boolean;
  roles?: UserRole[];
  children?: NavItem[];
}

export interface NavGroup {
  label: string;
  roles?: UserRole[];
  items: NavItem[];
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
