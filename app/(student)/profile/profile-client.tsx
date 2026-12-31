"use client";

import { joinClassByCodeAction } from "@/app/(student)/learn/actions";
import { equipTitleAction } from "@/app/(student)/phase3-actions";
import {
  downloadCertificatePdf,
  downloadCertificatePng,
} from "@/components/certificates/certificate-exporter";
import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Button, Card, CardContent, Input } from "@/components/ui";
import { getLevelProgress } from "@/lib/gamification";
import { formatDate } from "@/lib/utils";
import type {
  CertificateRecord,
  GamificationBadge,
  GamificationTitle,
  Profile,
  SubmissionStatus,
} from "@/types/database";
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FileUp,
  Flame,
  KeyRound,
  Lock,
  Medal,
  School,
  Sparkles,
  User,
} from "lucide-react";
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

export interface ProfileSubmissionRow {
  id: string;
  assignment_title: string;
  version_number: number;
  file_url: string;
  file_name: string;
  status: SubmissionStatus;
  teacher_score: number | null;
  teacher_feedback: string | null;
  is_showcased: boolean;
  created_at: string;
}

const SUB_STATUS: Record<
  SubmissionStatus,
  { label: string; variant: "warning" | "destructive" | "success" }
> = {
  submitted: { label: "Chờ chấm", variant: "warning" },
  needs_revision: { label: "Cần sửa lại", variant: "destructive" },
  approved: { label: "Đã duyệt đạt", variant: "success" },
};

export function ProfileClient({
  profile,
  completedCount,
  totalXp,
  currentLevel,
  currentStreak,
  equippedTitleId,
  titles,
  unlockedTitleIds,
  badges,
  unlockedBadgeIds,
  certificates,
  submissions,
  attempts,
}: {
  profile: Profile;
  completedCount: number;
  totalXp: number;
  currentLevel: number;
  currentStreak: number;
  equippedTitleId: string | null;
  titles: GamificationTitle[];
  unlockedTitleIds: string[];
  badges: GamificationBadge[];
  unlockedBadgeIds: string[];
  certificates: CertificateRecord[];
  submissions: ProfileSubmissionRow[];
  attempts: AttemptRow[];
}) {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [exportingCertId, setExportingCertId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unlockedTitleSet = new Set(unlockedTitleIds);
  const unlockedBadgeSet = new Set(unlockedBadgeIds);
  const activeTitle = titles.find((t) => t.id === equippedTitleId) || null;
  const lvl = getLevelProgress(totalXp, currentLevel);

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

  function handleEquipTitle(titleId: string | null) {
    startTransition(async () => {
      const res = await equipTitleAction(titleId);
      if (res.error) toast.error(res.error);
      else {
        toast.success(titleId ? "Đã trang bị danh hiệu hiển thị!" : "Đã tháo danh hiệu");
        router.refresh();
      }
    });
  }

  async function handleExport(cert: CertificateRecord, format: "png" | "pdf") {
    setExportingCertId(`${cert.id}-${format}`);
    try {
      if (format === "png") await downloadCertificatePng(cert);
      else await downloadCertificatePdf(cert);
      toast.success(`Đã xuất chứng chỉ dạng ${format.toUpperCase()} kèm mã QR!`);
    } catch {
      toast.error("Không thể tạo tệp chứng chỉ");
    } finally {
      setExportingCertId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Hồ sơ & Thành tích học tập</h1>
            {activeTitle && (
              <TitleBadge name={activeTitle.name} color={activeTitle.color_token} />
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Quản lý tài khoản, chọn Danh hiệu hiển thị, tải Chứng chỉ QR và xem lịch sử thực hành.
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

      {/* Info + Join Class */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <User className="h-4 w-4 text-primary" />
              Thông tin & Chỉ số học tập
            </h2>
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Họ và tên</p>
                <p className="font-semibold">{profile.full_name}</p>
                <p className="font-mono text-2xs text-muted-foreground">@{profile.username}</p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-2xs text-muted-foreground">Nhóm học sinh</p>
                <div className="mt-1">
                  {profile.role !== "student" ? (
                    <Badge variant="primary">Giáo viên / Quản trị</Badge>
                  ) : profile.student_type === "school" ? (
                    <Badge variant="success">
                      Học sinh trường — Lớp {profile.class?.name || "Đã gắn lớp"}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Học sinh tự do · Khối {profile.grade_level}</Badge>
                  )}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-2xs text-muted-foreground">Kinh nghiệm &amp; Cấp độ</p>
                <p className="mt-0.5 flex items-center gap-1.5 font-bold tabular-nums text-primary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Level {lvl.level} · {totalXp} XP
                </p>
                <div className="mt-2 space-y-1">
                  <div
                    role="progressbar"
                    aria-label="Tiến độ XP lên cấp tiếp theo"
                    aria-valuenow={lvl.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full gradient-primary"
                      style={{ width: `${lvl.progressPercent}%` }}
                    />
                  </div>
                  <p className="text-2xs tabular-nums text-muted-foreground">
                    Còn {lvl.xpRemaining} XP lên Lv.{lvl.level + 1}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-2xs text-muted-foreground">Chuỗi ngày &amp; Bài đã hoàn thành</p>
                <p className="mt-1 flex items-center gap-2 font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-warning-text">
                    <Flame className="h-4 w-4 text-warning" aria-hidden="true" /> {currentStreak} ngày
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-success-text">{completedCount} bài</span>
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
                  ? `Em đang thuộc lớp ${profile.class.name}. Nhập mã mới nếu chuyển lớp.`
                  : "Nhập Mã lớp do thầy/cô cung cấp để mở quyền nộp bài thực hành & thi đua trong lớp."}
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

      {/* Electronic Certificates */}
      <Card className="border-warning/35">
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Award className="h-5 w-5 text-warning" />
              Kho Chứng chỉ điện tử QR ({certificates.length})
            </h2>
            <span className="text-2xs text-muted-foreground">
              Tự động cấp khi hoàn thành ≥ 80% bài học & ≥ 80% Bài Test cuối khóa
            </span>
          </div>

          {certificates.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
              Chưa có chứng chỉ nào. Hoàn thành ≥ 80% bài học và đạt ≥ 80% Bài Test cuối khóa để
              nhận chứng chỉ PDF/PNG kèm mã QR xác thực!
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="space-y-3 rounded-xl border border-warning/40 bg-warning/5 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="warning" className="text-2xs">
                        {cert.pillar_name}
                      </Badge>
                      <h3 className="mt-1 text-base font-bold text-foreground">
                        {cert.course_title}
                      </h3>
                      <p className="mt-0.5 break-all font-mono text-2xs text-muted-foreground">
                        Mã QR: <strong className="text-foreground">{cert.verification_code}</strong>{" "}
                        · Cấp ngày {formatDate(cert.issued_at)}
                      </p>
                    </div>
                    <Badge variant="success" className="text-2xs tabular-nums">
                      Test {cert.final_test_score}%
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      isLoading={exportingCertId === `${cert.id}-pdf`}
                      onClick={() => handleExport(cert, "pdf")}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Tải PDF
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={exportingCertId === `${cert.id}-png`}
                      onClick={() => handleExport(cert, "png")}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Tải PNG
                    </Button>
                    <Link
                      href={`/verify/${encodeURIComponent(cert.verification_code)}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary transition-colors hover:bg-accent sm:h-8"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Link xác thực QR
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Titles & Badges */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Sparkles className="h-4 w-4 text-primary" />
              Danh hiệu hiển thị cạnh tên ({unlockedTitleIds.length}/{titles.length})
            </h2>
            <div className="space-y-2">
              {titles.map((t) => {
                const unlocked = unlockedTitleSet.has(t.id);
                const equipped = equippedTitleId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs ${
                      equipped
                        ? "border-primary bg-primary/5"
                        : unlocked
                          ? "border-border bg-background"
                          : "border-border/60 bg-muted/30 opacity-65"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <TitleBadge name={t.name} color={t.color_token} />
                        {!unlocked && <Lock className="h-3 w-3 text-muted-foreground" />}
                      </div>
                      {t.description && (
                        <p className="mt-1 text-2xs text-muted-foreground">{t.description}</p>
                      )}
                    </div>
                    {unlocked && (
                      <Button
                        type="button"
                        size="sm"
                        variant={equipped ? "outline" : "default"}
                        disabled={isPending}
                        onClick={() => handleEquipTitle(equipped ? null : t.id)}
                      >
                        {equipped ? "Tháo ra" : "Đeo danh hiệu"}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Medal className="h-4 w-4 text-warning" />
              Kho Huy hiệu thành tích ({unlockedBadgeIds.length}/{badges.length})
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {badges.map((b) => {
                const unlocked = unlockedBadgeSet.has(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-lg border p-3 text-xs ${
                      unlocked
                        ? "border-success/40 bg-success/5"
                        : "border-border/60 bg-muted/30 opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-foreground">{b.name}</span>
                      {unlocked ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      )}
                    </div>
                    {b.description && (
                      <p className="mt-1 text-2xs text-muted-foreground">{b.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Practice submissions history */}
      {submissions.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <FileUp className="h-4 w-4 text-info" />
              Lịch sử sản phẩm thực hành đã nộp
            </h2>
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Bài thực hành</th>
                    <th>Tệp đã nộp</th>
                    <th>Trạng thái</th>
                    <th>Điểm</th>
                    <th>Nhận xét GV</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.id}>
                      <td className="font-medium">
                        {s.assignment_title} (v{s.version_number})
                      </td>
                      <td>
                        <a
                          href={s.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          {s.file_name}
                        </a>
                      </td>
                      <td>
                        <Badge variant={SUB_STATUS[s.status].variant}>
                          {SUB_STATUS[s.status].label}
                        </Badge>
                      </td>
                      <td className="font-semibold">
                        {s.teacher_score !== null ? `${s.teacher_score}/10` : "—"}
                      </td>
                      <td className="max-w-xs truncate text-xs text-muted-foreground">
                        {s.teacher_feedback || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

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
