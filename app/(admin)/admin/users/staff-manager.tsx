"use client";

import { Badge, Button, Card, CardContent, Input, Select } from "@/components/ui";
import { ROLE_LABELS } from "@/config/navigation";
import { formatDate } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createStaffAction } from "./actions";

export function StaffManager({ staffList }: { staffList: Profile[] }) {
  const router = useRouter();
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await createStaffAction(fd);
      if (!res.ok || !res.data) {
        toast.error(res.error || "Không tạo được tài khoản");
        return;
      }
      setCreated(res.data);
      toast.success("Đã tạo tài khoản giáo viên / quản trị!");
      form.reset();
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {created && (
        <div className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
          Tài khoản vừa tạo: <code className="font-mono font-bold">{created.username}</code> · Mật
          khẩu tạm: <code className="font-mono font-bold">{created.password}</code> (yêu cầu đổi lần
          đầu).
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          <h2 className="mb-3 text-base font-bold">Thêm tài khoản Giáo viên / Admin</h2>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <Input name="full_name" label="Họ và tên (*)" required />
            <Input name="username" label="Tên đăng nhập (*)" placeholder="gv_tinhoc" required />
            <Select
              name="role"
              label="Vai trò"
              defaultValue="teacher"
              options={[
                { value: "teacher", label: "Giáo viên" },
                { value: "admin", label: "Quản trị viên" },
              ]}
            />
            <Input name="contact_email" type="email" label="Email (tùy chọn)" />
            <Button type="submit" isLoading={isPending}>
              <Plus className="h-4 w-4" />
              Tạo tài khoản
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="data-table w-full text-left text-sm">
              <thead>
                <tr>
                  <th>Họ và tên</th>
                  <th>Tên đăng nhập</th>
                  <th>Vai trò</th>
                  <th>Email</th>
                  <th>Đăng nhập gần nhất</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((s) => (
                  <tr key={s.id}>
                    <td className="font-medium">{s.full_name}</td>
                    <td className="font-mono text-xs">@{s.username}</td>
                    <td>
                      <Badge variant={s.role === "admin" ? "primary" : "secondary"}>
                        {ROLE_LABELS[s.role]}
                      </Badge>
                    </td>
                    <td className="text-xs text-muted-foreground">{s.contact_email || "—"}</td>
                    <td className="text-xs text-muted-foreground">
                      {formatDate(s.last_login_at, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
