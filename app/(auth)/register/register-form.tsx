"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input, Select } from "@/components/ui";
import { AlertCircle, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { registerAction, type RegisterState } from "./actions";

const initialState: RegisterState = {};

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-6">
      <AuthBrand
        title="Tạo tài khoản tự học"
        subtitle="Đăng ký nhanh bằng Tên đăng nhập & Mật khẩu — không bắt buộc có email riêng"
      />

      <Card className="shadow-dropdown">
        <CardContent className="pt-6">
          {state.error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={nextPath} />

            {/* Required Credentials */}
            <div className="space-y-3.5">
              <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Thông tin tài khoản
              </p>
              <Input
                name="full_name"
                label="Họ và tên học sinh"
                placeholder="Ví dụ: Nguyễn Minh Anh"
                autoComplete="name"
                required
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  name="username"
                  label="Tên đăng nhập"
                  placeholder="minhanh_6a"
                  hint="Viết liền không dấu, từ 3 ký tự"
                  autoComplete="username"
                  required
                />
                <Select
                  name="grade_level"
                  label="Khối lớp hiện tại"
                  defaultValue="6"
                  options={[
                    { value: "6", label: "Lớp 6" },
                    { value: "7", label: "Lớp 7" },
                    { value: "8", label: "Lớp 8" },
                    { value: "9", label: "Lớp 9" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  label="Mật khẩu"
                  placeholder="Ít nhất 6 ký tự"
                  autoComplete="new-password"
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
                <Input
                  name="confirm_password"
                  type={showPassword ? "text" : "password"}
                  label="Nhập lại mật khẩu"
                  placeholder="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {/* Optional School / Contact info */}
            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/35 p-3.5">
              <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
                2. Tùy chọn (có thể bổ sung sau)
              </p>
              <Input
                name="join_code"
                label="Mã lớp của thầy/cô"
                placeholder="Ví dụ: 6A1-X9K2 — bỏ trống nếu tự học"
                hint="Học sinh trong trường nhập mã lớp để nộp bài thực hành & thi đua lớp."
              />
              <Input
                name="contact_email"
                type="email"
                label="Email liên hệ"
                placeholder="Bỏ trống nếu em chưa có email"
                autoComplete="email"
              />
            </div>

            <Button type="submit" size="lg" className="w-full" isLoading={isPending}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Đăng ký & Vào học ngay
            </Button>
          </form>

          <div className="mt-4 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Đã có tài khoản?{" "}
            <Link
              href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng nhập ngay
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
