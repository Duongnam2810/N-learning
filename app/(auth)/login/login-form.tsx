"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input } from "@/components/ui";
import { AlertCircle, ArrowLeft, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({ nextPath, errorCode }: { nextPath: string; errorCode: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  const bannerError =
    state.error ||
    (errorCode === "locked"
      ? "Tài khoản đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên."
      : "");

  return (
    <div className="space-y-6">
      <AuthBrand
        title="Đăng nhập N-learning"
        subtitle="Đăng nhập để vào học bài, làm bài tập tương tác, lưu tiến độ và nhận chứng chỉ"
      />

      <Card>
        <CardContent className="pt-6">
          {bannerError && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{bannerError}</span>
            </div>
          )}

          {nextPath && nextPath.startsWith("/learn") && !bannerError && (
            <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-primary">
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
              type="password"
              label="Mật khẩu"
              placeholder="Nhập mật khẩu..."
              autoComplete="current-password"
              required
            />
            <Button type="submit" className="w-full" isLoading={isPending}>
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Button>
          </form>

          <div className="mt-5 space-y-3 border-t border-border pt-4 text-center text-sm">
            <p className="text-muted-foreground">
              Chưa có tài khoản học tập?
            </p>
            <Link
              href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký tài khoản miễn phí (không bắt buộc email)
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại xem danh mục khóa học
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
