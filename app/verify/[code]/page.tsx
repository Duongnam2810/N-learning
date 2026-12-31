import { AdaptiveNavbar, PublicFooter } from "@/components/layout/adaptive-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Award, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Xác thực chứng chỉ QR",
};

interface VerifiedCertificatePayload {
  valid: boolean;
  verification_code?: string;
  student_full_name?: string;
  course_title?: string;
  pillar_name?: string;
  school_name?: string;
  issuer_name?: string;
  completion_percent?: number;
  final_test_score?: number;
  issued_at?: string;
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [{ code }, profile, school, supabase] = await Promise.all([
    params,
    getCurrentProfile(),
    getDefaultSchool(),
    createSupabaseServerClient(),
  ]);

  const decodedCode = decodeURIComponent(code).trim();
  const { data } = await supabase.rpc("verify_certificate", { p_code: decodedCode });
  const result = (data as VerifiedCertificatePayload | null) ?? { valid: false };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AdaptiveNavbar schoolName={school?.name} profile={profile} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-10 sm:px-6">
        <Card
          className={`w-full shadow-dropdown ${
            result.valid ? "border-success/50" : "border-destructive/40"
          }`}
        >
          <CardContent className="space-y-5 py-8">
            <div className="text-center">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                  result.valid
                    ? "bg-success/15 text-success-text"
                    : "bg-destructive/12 text-destructive-text"
                }`}
              >
                {result.valid ? (
                  <Award className="h-7 w-7" aria-hidden="true" />
                ) : (
                  <XCircle className="h-7 w-7" aria-hidden="true" />
                )}
              </div>

              <div className="mt-3">
                {result.valid ? (
                  <Badge variant="success" className="gap-1.5 px-3 py-1">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    CHỨNG CHỈ HỢP LỆ &amp; ĐÃ XÁC THỰC
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="gap-1.5 px-3 py-1">
                    KHÔNG TÌM THẤY MÃ CHỨNG CHỈ
                  </Badge>
                )}
              </div>
            </div>

            {result.valid ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/35 p-5 text-center">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Chứng nhận học sinh
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold text-primary">
                    {result.student_full_name}
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">Đã hoàn thành khóa học:</p>
                  <p className="mt-0.5 text-lg font-bold text-foreground">{result.course_title}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-2xs text-muted-foreground">Mã xác thực QR</p>
                    <p className="break-all font-mono font-bold text-foreground">
                      {result.verification_code}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-2xs text-muted-foreground">Ngày cấp</p>
                    <p className="font-semibold tabular-nums text-foreground">
                      {formatDate(result.issued_at)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-2xs text-muted-foreground">Đơn vị cấp</p>
                    <p className="font-semibold text-foreground">{result.school_name}</p>
                    <p className="text-2xs text-muted-foreground">{result.issuer_name}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-2xs text-muted-foreground">Thành tích đạt được</p>
                    <p className="flex items-start gap-1.5 font-semibold tabular-nums text-success-text">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {result.completion_percent}% bài học · {result.final_test_score}% Test cuối
                        khóa
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-center">
                <h1 className="break-words text-xl font-bold text-foreground">
                  Mã chứng chỉ &ldquo;<span className="break-all">{decodedCode}</span>&rdquo; không
                  tồn tại
                </h1>
                <p className="text-sm text-muted-foreground">
                  Vui lòng kiểm tra lại đường dẫn mã QR hoặc liên hệ giáo viên Tin học của nhà
                  trường để đối chiếu.
                </p>
              </div>
            )}

            <div className="pt-2 text-center">
              <Link
                href="/courses"
                className="inline-flex h-11 items-center rounded-lg gradient-primary px-5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
              >
                Khám phá các khóa học trên N-learning
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <PublicFooter
        caption="N-learning — Cổng xác thực Chứng chỉ công khai"
        hasMobileBottomNav={Boolean(profile)}
      />
    </div>
  );
}
