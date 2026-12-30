"use client";

import { Button, Card, CardContent, Checkbox, Input } from "@/components/ui";
import type { School } from "@/types/database";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { updateSchoolAction } from "./actions";

export function SchoolForm({ school }: { school: School }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateSchoolAction(fd);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã cập nhật thông tin trường học");
        router.refresh();
      }
    });
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
          <Input name="name" label="Tên trường học (*)" defaultValue={school.name} required />
          <Input
            name="platform_name"
            label="Tên nền tảng"
            defaultValue={school.platform_name}
          />
          <Input
            name="certificate_issuer_name"
            label="Tên đơn vị / giáo viên xác nhận in trên Chứng chỉ"
            defaultValue={school.certificate_issuer_name}
          />
          <Input name="address" label="Địa chỉ" defaultValue={school.address || ""} />
          <Input
            name="contact_email"
            type="email"
            label="Email liên hệ"
            defaultValue={school.contact_email || ""}
          />
          <Checkbox
            name="allow_external_register"
            label="Cho phép học sinh tự do bên ngoài đăng ký tài khoản miễn phí (không cần mã lớp)"
            defaultChecked={school.allow_external_register}
          />
          <Button type="submit" isLoading={isPending}>
            <Save className="h-4 w-4" />
            Lưu cài đặt
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
