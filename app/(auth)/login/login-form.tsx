"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input } from "@/components/ui";
import { AlertCircle, ArrowLeft, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({ nextPath, errorCode }: { nextPath: string; errorCode: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  const bannerError =
    state.error ||
    (errorCode === "locked"
      ? "Tài khoản đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên."
      : "");

  return (
    <div className="space-y-6">
      <AuthBrand
        title="Đăng nhập N-learning"
        subtitle="Vào học bài giảng tương tác, thực hành Python, lưu tiến độ và nhận chứng chỉ QR"
      />

      <Card className="shadow-dropdown">
        <CardContent className="pt-6">
          {bannerError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{bannerError}</span>
            </div>
          )}

          {nextPath && nextPath.startsWith("/learn") && !bannerError && (
            <div className="mb-4 rounded-lg border border-primary/25 bg-primary/8 p-3 text-xs leading-relaxed text-primary">
              Vui lòng đăng nhập để mở nội dung bài học và lưu lại tiến độ tự học của em.
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={nextPath} />
            <Input
              name="identifier"
              label="Tên đăng nhập / Mã học sinh / Email"
              placeholder="Ví dụ: hs260001 hoặc minh_6a"
              autoComplete="username"
              required
            />
            <Input
              name="password"
              type={showPassword ? "text" : "password"}
              label="Mật khẩu"
              placeholder="Nhập mật khẩu..."
              autoComplete="current-password"
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <Button type="submit" size="lg" className="w-full" isLoading={isPending}>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Đăng nhập
            </Button>
          </form>

          <div className="mt-5 space-y-3 border-t border-border pt-4 text-center text-sm">
            <p className="text-xs text-muted-foreground">Chưa có tài khoản học tập?</p>
            <Link
              href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/8 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Đăng ký miễn phí (không cần email)
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Quay lại xem danh mục khóa học
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
