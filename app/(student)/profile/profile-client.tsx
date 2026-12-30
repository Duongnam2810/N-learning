"use client";

import { joinClassByCodeAction } from "@/app/(student)/learn/actions";
import { Badge, Button, Card, CardContent, Input } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { Award, KeyRound, School, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

interface AttemptRow {
  id: string;
  attempt_number: number;
  score_percent: number;
  is_passed: boolean;
  submitted_at: string | null;
  course_title: string;
  course_slug: string;
}

export function ProfileClient({
  profile,
  completedCount,
  attempts,
}: {
  profile: Profile;
  completedCount: number;
  attempts: AttemptRow[];
}) {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleJoinClass(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    startTransition(async () => {
      const res = await joinClassByCodeAction(joinCode.trim());
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.data?.joined) {
        toast.success(`Đã tham gia thành công lớp ${res.data.class_name}!`);
        setJoinCode("");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hồ sơ học tập</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý thông tin tài khoản, tham gia lớp học và theo dõi kết quả Bài Test cuối khóa.
          </p>
        </div>
        <Link
          href="/change-password"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
        >
          <KeyRound className="h-4 w-4 text-primary" />
          Đổi mật khẩu
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <User className="h-4 w-4 text-primary" />
              Thông tin cá nhân
            </h2>
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Họ và tên</p>
                <p className="font-semibold">{profile.full_name}</p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Tên đăng nhập</p>
                <p className="font-mono font-semibold">@{profile.username}</p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Nhóm tài khoản</p>
                <div className="mt-1">
                  {profile.role !== "student" ? (
                    <Badge variant="primary">Giáo viên / Quản trị</Badge>
                  ) : profile.student_type === "school" ? (
                    <Badge variant="success">
                      Học sinh trường — Lớp {profile.class?.name || "Đã gắn lớp"}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Học sinh tự do</Badge>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Khối lớp / Bài học đã hoàn thành</p>
                <p className="font-semibold">
                  {profile.grade_level ? `Lớp ${profile.grade_level}` : "—"} · {completedCount} bài
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {profile.role === "student" && (
          <Card>
            <CardContent className="space-y-3 pt-6">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <School className="h-4 w-4 text-primary" />
                Tham gia lớp bằng Mã lớp
              </h2>
              <p className="text-xs text-muted-foreground">
                {profile.class?.name
                  ? `Em đang thuộc lớp ${profile.class.name}. Nếu chuyển lớp mới, hãy nhập mã lớp do thầy/cô cung cấp.`
                  : "Nếu em là học sinh trong trường, hãy nhập Mã lớp do thầy/cô cung cấp để vào danh sách lớp và nộp bài thực hành."}
              </p>
              <form onSubmit={handleJoinClass} className="space-y-3">
                <Input
                  label="Mã lớp"
                  placeholder="Ví dụ: 6A1-K9M2"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-full" isLoading={isPending}>
                  Xác nhận tham gia lớp
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Certificates & Titles Phase 3 preview */}
      <Card className="border-warning/30 bg-warning/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 text-warning" />
            <div>
              <h2 className="text-sm font-bold">Kho Chứng chỉ QR, Huy hiệu & Danh hiệu</h2>
              <p className="text-xs text-muted-foreground">
                Chứng chỉ điện tử tải PDF/PNG, Huy hiệu và chọn Danh hiệu hiển thị cạnh tên sẽ mở
                khóa tự động từ dữ liệu học tập của em ở Giai đoạn 3.
              </p>
            </div>
          </div>
          <Badge variant="warning" className="text-2xs">
            Sẵn sàng ở Giai đoạn 3
          </Badge>
        </CardContent>
      </Card>

      {/* Final test attempts */}
      <Card>
        <CardContent className="space-y-3 pt-6">
          <h2 className="text-base font-bold">Lịch sử Bài Test cuối khóa</h2>
          {attempts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Em chưa hoàn thành Bài Test cuối khóa nào.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Khóa học</th>
                    <th>Lần làm</th>
                    <th>Điểm số</th>
                    <th>Kết quả</th>
                    <th>Thời gian nộp</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link
                          href={`/learn/${a.course_slug}/test`}
                          className="font-medium text-primary hover:underline"
                        >
                          {a.course_title}
                        </Link>
                      </td>
                      <td>#{a.attempt_number}</td>
                      <td className="font-semibold">{a.score_percent}%</td>
                      <td>
                        <Badge variant={a.is_passed ? "success" : "warning"}>
                          {a.is_passed ? "Đạt ≥80%" : "Chưa đạt"}
                        </Badge>
                      </td>
                      <td>{formatDate(a.submitted_at, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
