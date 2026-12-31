"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input } from "@/components/ui";
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { changePasswordAction, type ChangePasswordState } from "./actions";

const initialState: ChangePasswordState = {};

export function ChangePasswordForm({
  mustChange,
  fullName,
}: {
  mustChange: boolean;
  fullName: string;
}) {
  const [state, formAction, isPending] = useActionState(changePasswordAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-6">
      <AuthBrand
        title={mustChange ? "Đổi mật khẩu lần đầu" : "Đổi mật khẩu tài khoản"}
        subtitle={
          mustChange
            ? `Xin chào ${fullName}! Vui lòng tạo mật khẩu riêng của em trước khi vào học.`
            : `Cập nhật mật khẩu bảo vệ tài khoản cho ${fullName}.`
        }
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
            <Input
              name="newPassword"
              type={showPassword ? "text" : "password"}
              label="Mật khẩu mới"
              placeholder="Ít nhất 6 ký tự..."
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
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              label="Xác nhận mật khẩu mới"
              placeholder="Nhập lại mật khẩu mới..."
              autoComplete="new-password"
              required
            />
            <Button type="submit" size="lg" className="w-full" isLoading={isPending}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Lưu mật khẩu mới
            </Button>
          </form>

          {!mustChange && (
            <div className="mt-4 border-t border-border pt-4 text-center">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Quay lại Hồ sơ cá nhân
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
