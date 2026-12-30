import { BrandCredit } from "@/components/layout/footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Card, CardContent } from "@/components/ui";
import { getCurrentProfile, getDefaultSchool } from "@/lib/supabase/auth";
import { Award, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Xác thực chứng chỉ",
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [{ code }, profile, school] = await Promise.all([
    params,
    getCurrentProfile(),
    getDefaultSchool(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar schoolName={school?.name} profile={profile} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-12">
        <Card className="w-full">
          <CardContent className="space-y-4 py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Award className="h-6 w-6" />
            </div>
            <Badge variant="primary" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Cổng xác thực Chứng chỉ QR — N-learning
            </Badge>
            <h1 className="text-xl font-bold">Tra cứu mã chứng chỉ: {decodeURIComponent(code)}</h1>
            <p className="text-sm text-muted-foreground">
              Hệ thống cấp và tra cứu Chứng chỉ điện tử tự động (PDF/PNG + mã QR công khai) sẽ được
              kích hoạt đầy đủ ở <strong>Giai đoạn 3</strong>. Ngay từ bây giờ, tiến độ bài học và
              kết quả Bài Test cuối khóa của học sinh đã được lưu lại làm căn cứ xét cấp chứng chỉ.
            </p>
            <div className="pt-2">
              <Link
                href="/courses"
                className="inline-flex h-10 items-center rounded-lg gradient-primary px-5 text-sm font-semibold text-white"
              >
                Khám phá các khóa học
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <footer className="border-t border-border/80 bg-card py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <span>N-learning — Xác thực chứng chỉ công khai</span>
          <BrandCredit />
        </div>
      </footer>
    </div>
  );
}
