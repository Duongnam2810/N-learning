import type { NavGroup } from "@/types";
import {
  Bell,
  BookOpen,
  Code2,
  Compass,
  FileCheck2,
  FileQuestion,
  GraduationCap,
  LayoutDashboard,
  School,
  Settings,
  Sparkles,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";

export const navigation: NavGroup[] = [
  {
    label: "Tổng quan",
    items: [
      {
        title: "Bảng điều khiển",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Học liệu & Giảng dạy",
    items: [
      {
        title: "Khóa học & Bài giảng",
        href: "/admin/courses",
        icon: BookOpen,
      },
      {
        title: "Ngân hàng câu hỏi",
        href: "/admin/questions",
        icon: FileQuestion,
      },
      {
        title: "Chấm bài thực hành",
        href: "/admin/submissions",
        icon: FileCheck2,
      },
      {
        title: "Lớp học",
        href: "/admin/classes",
        icon: School,
      },
      {
        title: "Học sinh & Import Excel",
        href: "/admin/students",
        icon: Users,
      },
      {
        title: "Thông báo",
        href: "/admin/announcements",
        icon: Bell,
      },
    ],
  },
  {
    label: "Quản trị hệ thống",
    roles: ["admin"],
    items: [
      {
        title: "Tài khoản GV & Admin",
        href: "/admin/users",
        icon: UserCog,
        roles: ["admin"],
      },
      {
        title: "Cài đặt trường học",
        href: "/admin/school",
        icon: Settings,
        roles: ["admin"],
      },
    ],
  },
];

export const ROUTE_LABELS: Record<string, string> = {
  admin: "Quản trị",
  courses: "Khóa học & Bài giảng",
  questions: "Ngân hàng câu hỏi",
  classes: "Lớp học",
  students: "Học sinh",
  announcements: "Thông báo",
  submissions: "Chấm bài thực hành",
  "ai-settings": "Cài đặt AI",
  users: "Tài khoản GV & Admin",
  school: "Trường học",
  dashboard: "Không gian học tập",
  learn: "Học bài",
  test: "Test cuối khóa",
  profile: "Hồ sơ",
  notifications: "Thông báo",
  sandbox: "Sân chơi lập trình",
  python: "Python Sandbox",
  leaderboard: "Bảng xếp hạng",
  showcase: "Sản phẩm tiêu biểu",
};

export const ROLE_LABELS = {
  admin: "Quản trị viên",
  teacher: "Giáo viên",
  student: "Học sinh",
} as const;

export const studentNavItems = [
  { title: "Học tập", href: "/dashboard", icon: LayoutDashboard },
  { title: "Khóa học", href: "/courses", icon: Compass },
  { title: "Python", href: "/sandbox/python", icon: Code2 },
  { title: "Xếp hạng", href: "/leaderboard", icon: Trophy },
  { title: "Sản phẩm", href: "/showcase", icon: Sparkles },
];

export const studentMobileNavItems = [
  { title: "Học tập", href: "/dashboard", icon: LayoutDashboard },
  { title: "Khóa học", href: "/courses", icon: Compass },
  { title: "Python", href: "/sandbox/python", icon: Code2 },
  { title: "Xếp hạng", href: "/leaderboard", icon: Trophy },
  { title: "Hồ sơ", href: "/profile", icon: GraduationCap },
];
