import { getCurrentProfile } from "@/lib/supabase/auth";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("DanhSachHocSinh");

  sheet.columns = [
    { header: "Mã HS (để trống = tự sinh)", key: "student_code", width: 26 },
    { header: "Họ và tên (*)", key: "full_name", width: 28 },
    { header: "Lớp (*)", key: "class_name", width: 12 },
    { header: "Ngày sinh (dd/mm/yyyy)", key: "dob", width: 22 },
    { header: "Mật khẩu ban đầu (để trống = tự sinh)", key: "password", width: 34 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4F46E5" },
  };

  sheet.addRow({
    student_code: "HS260001",
    full_name: "Nguyễn Minh An",
    class_name: "6A1",
    dob: "15/08/2014",
    password: "",
  });
  sheet.addRow({
    student_code: "",
    full_name: "Trần Bảo Châu",
    class_name: "6A1",
    dob: "22/03/2014",
    password: "",
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="mau-nhap-hoc-sinh-n-learning.xlsx"',
    },
  });
}
