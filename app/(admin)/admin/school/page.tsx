import { PageHeader } from "@/components/layout/page-header";
import { getSchoolContext, requireAdmin } from "@/lib/supabase/auth";
import type { Metadata } from "next";
import { SchoolForm } from "./school-form";

export const metadata: Metadata = {
  title: "Cài đặt trường học",
};

export default async function AdminSchoolPage() {
  const admin = await requireAdmin();
  const { school } = await getSchoolContext(admin.school_id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cài đặt trường học & Chứng chỉ"
        description="Cấu hình thông tin đơn vị hiển thị trên trang chủ, tên đơn vị ký chứng chỉ và quyền tự đăng ký của học sinh bên ngoài."
      />
      {school && <SchoolForm school={school} />}
    </div>
  );
}
