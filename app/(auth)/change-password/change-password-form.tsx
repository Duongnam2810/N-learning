"use client";

import { AuthBrand } from "@/components/layout/auth-brand";
import { Button, Card, CardContent, Input } from "@/components/ui";
import { AlertCircle, KeyRound } from "lucide-react";
import { useActionState } from "react";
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

  return (
    <div className="space-y-6">
      <AuthBrand
        title={mustChange ? "Đổi mật khẩu lần đầu" : "Đổi mật khẩu tài khoản"}
        subtitle={
          mustChange
            ? `Xin chào ${fullName}! Vui lòng tạo mật khẩu riêng của bạn trước khi vào học.`
            : `Cập nhật mật khẩu bảo vệ tài khoản cho ${fullName}.`
        }
      />

      <Card>
        <CardContent className="pt-6">
          {state.error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <Input
              name="newPassword"
              type="password"
              label="Mật khẩu mới"
              placeholder="Ít nhất 6 ký tự..."
              autoComplete="new-password"
              required
            />
            <Input
              name="confirmPassword"
              type="password"
              label="Xác nhận mật khẩu mới"
              placeholder="Nhập lại mật khẩu mới..."
              autoComplete="new-password"
              required
            />
            <Button type="submit" className="w-full" isLoading={isPending}>
              <KeyRound className="h-4 w-4" />
              Lưu mật khẩu mới
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
