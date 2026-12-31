import { PageHeader } from "@/components/layout/page-header";
import { Badge, Card, CardContent } from "@/components/ui";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import {
  ArrowRight,
  Award,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  School,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Bảng điều khiển Quản trị",
};

export default async function AdminDashboardPage() {
  const [profile, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const [
    { count: schoolStudentsCount },
    { count: externalStudentsCount },
    { count: classesCount },
    { count: coursesCount },
    { count: lessonsCount },
    { count: questionsCount },
    { count: pendingSubsCount },
    { count: certsIssuedCount },
    { data: recentAttempts },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id)
      .eq("role", "student")
      .eq("student_type", "school"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id)
      .eq("role", "student")
      .eq("student_type", "external"),
    supabase
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id)
      .eq("is_active", true),
    supabase
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id),
    supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id),
    supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id)
      .eq("is_archived", false),
    supabase
      .from("practice_submissions")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id)
      .eq("status", "submitted"),
    supabase
      .from("certificates")
      .select("id", { count: "exact", head: true })
      .eq("school_id", profile.school_id),
    supabase
      .from("test_attempts")
      .select("id, score_percent, is_passed, submitted_at, student:profiles(full_name, username), course:courses(title)")
      .eq("school_id", profile.school_id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(10),
  ]);

  const stats = [
    {
      label: "Học sinh trong trường",
      value: schoolStudentsCount ?? 0,
      sub: `${classesCount ?? 0} lớp đang hoạt động`,
      icon: Users,
      href: "/admin/students",
    },
    {
      label: "Học sinh tự do",
      value: externalStudentsCount ?? 0,
      sub: "Đăng ký tự học trực tuyến",
      icon: GraduationCap,
      href: "/admin/students",
    },
    {
      label: "Khóa học / Bài giảng",
      value: `${coursesCount ?? 0} / ${lessonsCount ?? 0}`,
      sub: `${questionsCount ?? 0} câu hỏi ngân hàng`,
      icon: School,
      href: "/admin/courses",
    },
    {
      label: "Bài thực hành chờ chấm",
      value: pendingSubsCount ?? 0,
      sub: "Nhấn để mở hàng đợi chấm",
      icon: FileCheck2,
      href: "/admin/submissions",
    },
    {
      label: "Chứng chỉ QR đã cấp",
      value: certsIssuedCount ?? 0,
      sub: "Tự động cấp & xác thực",
      icon: Award,
      href: "/admin/courses",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bảng điều khiển giảng dạy"
        description={`Xin chào ${profile.full_name} — quản lý kho học liệu 4 trụ cột, câu hỏi tương tác và tiến độ học sinh.`}
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 2xl:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="group block">
              <Card className="h-full transition-all duration-150 hover:border-primary/45 hover:shadow-dropdown">
                <CardContent className="space-y-1.5 pt-5">
                  <div className="flex items-center justify-between gap-2 text-muted-foreground">
                    <span className="text-xs font-medium leading-snug">{s.label}</span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-foreground">{s.value}</p>
                  <p className="truncate text-2xs text-muted-foreground">{s.sub}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link href="/admin/courses" className="group block">
          <Card className="h-full transition-all duration-150 hover:border-primary/45 hover:shadow-dropdown">
            <CardContent className="flex items-center justify-between gap-3 pt-5">
              <div>
                <h2 className="text-sm font-bold text-foreground group-hover:text-primary">
                  Soạn bài giảng theo khối
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Văn bản, video, iSpring HTML5, Python, file mẫu &amp; bài tập xen kẽ
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/questions" className="group block">
          <Card className="h-full transition-all duration-150 hover:border-primary/45 hover:shadow-dropdown">
            <CardContent className="flex items-center justify-between gap-3 pt-5">
              <div>
                <h2 className="text-sm font-bold text-foreground group-hover:text-primary">
                  Ngân hàng 8 dạng bài tập
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Trắc nghiệm GDPT 2018, kéo thả, sắp xếp, điền từ &amp; Python chấm test
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/students" className="group block">
          <Card className="h-full transition-all duration-150 hover:border-primary/45 hover:shadow-dropdown">
            <CardContent className="flex items-center justify-between gap-3 pt-5">
              <div>
                <h2 className="text-sm font-bold text-foreground group-hover:text-primary">
                  Import Excel học sinh
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Tạo hàng loạt tài khoản lớp &amp; xuất phiếu tài khoản CSV
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Final Test Submissions */}
      <Card>
        <CardContent className="space-y-3 pt-6">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <ClipboardCheck className="h-4 w-4 text-primary" />
            Bài Test cuối khóa nộp gần đây
          </h2>
          {!recentAttempts || recentAttempts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Chưa có học sinh nào nộp Bài Test cuối khóa.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Học sinh</th>
                    <th>Khóa học</th>
                    <th>Điểm số</th>
                    <th>Trạng thái</th>
                    <th>Thời gian nộp</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttempts.map((a) => {
                    const st = Array.isArray(a.student) ? a.student[0] : a.student;
                    const cr = Array.isArray(a.course) ? a.course[0] : a.course;
                    return (
                      <tr key={a.id}>
                        <td className="font-medium">
                          {(st as { full_name?: string } | null)?.full_name || "Học sinh"}
                        </td>
                        <td>{(cr as { title?: string } | null)?.title || "Khóa học"}</td>
                        <td className="font-semibold">{a.score_percent}%</td>
                        <td>
                          <Badge variant={a.is_passed ? "success" : "warning"}>
                            {a.is_passed ? "Đạt ≥80%" : "Chưa đạt"}
                          </Badge>
                        </td>
                        <td>{formatDate(a.submitted_at, true)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
