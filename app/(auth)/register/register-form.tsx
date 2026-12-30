"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input, Select } from "@/components/ui";
import { AlertCircle, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type RegisterState } from "./actions";

const initialState: RegisterState = {};

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);

  return (
    <div className="space-y-6">
      <AuthBrand
        title="Tạo tài khoản tự học"
        subtitle="Đăng ký nhanh bằng Tên đăng nhập & Mật khẩu — không bắt buộc có email riêng"
      />

      <Card>
        <CardContent className="pt-6">
          {state.error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={formAction} className="space-y-3.5">
            <input type="hidden" name="next" value={nextPath} />
            <Input
              name="full_name"
              label="Họ và tên học sinh"
              placeholder="Ví dụ: Nguyễn Minh Anh"
              required
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                name="username"
                label="Tên đăng nhập"
                placeholder="minhanh_6a"
                hint="Viết liền không dấu, từ 3 ký tự"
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
                type="password"
                label="Mật khẩu"
                placeholder="Ít nhất 6 ký tự"
                autoComplete="new-password"
                required
              />
              <Input
                name="confirm_password"
                type="password"
                label="Nhập lại mật khẩu"
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                required
              />
            </div>

            <Input
              name="join_code"
              label="Mã lớp của thầy/cô (không bắt buộc)"
              placeholder="Ví dụ: 6A1-X9K2 — bỏ trống nếu tự học bên ngoài"
              hint="Học sinh trong trường nhập mã lớp để gắn vào danh sách lớp và nộp bài thực hành."
            />

            <Input
              name="contact_email"
              type="email"
              label="Email liên hệ (không bắt buộc)"
              placeholder="Có thể bỏ trống nếu em chưa có email"
            />

            <Button type="submit" className="w-full" isLoading={isPending}>
              <UserPlus className="h-4 w-4" />
              Đăng ký & Vào học ngay
            </Button>
          </form>

          <div className="mt-4 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Đã có tài khoản?{" "}
            <Link
              href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập ngay
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
