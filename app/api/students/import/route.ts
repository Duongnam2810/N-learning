import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { generateRandomPassword, removeVietnameseTones } from "@/lib/utils";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

function parseDob(raw: unknown): string | null {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  const str = String(raw).trim();
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) return str;
  return null;
}

function inferGradeFromClassName(className: string): number {
  const m = className.match(/^([6-9])/);
  return m ? Number(m[1]) : 6;
}

export async function POST(req: Request) {
  const staff = await getCurrentProfile();
  if (!staff || (staff.role !== "teacher" && staff.role !== "admin")) {
    return NextResponse.json({ error: "Không có quyền import học sinh" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Vui lòng chọn file Excel (.xlsx)" }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File Excel tối đa 5MB" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return NextResponse.json({ error: "File Excel không có trang tính nào" }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { data: existingClasses } = await admin
      .from("classes")
      .select("id, name, grade_level")
      .eq("school_id", staff.school_id);

    const classMap = new Map<string, { id: string; name: string; grade_level: number }>();
    for (const c of existingClasses || []) {
      classMap.set(c.name.trim().toUpperCase(), c);
    }

    // Count current students to generate sequential HS26xxxx codes cleanly
    const { count: currentStudentCount } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", staff.school_id)
      .eq("role", "student");

    let seq = (currentStudentCount || 0) + 1;
    const year2 = String(new Date().getFullYear()).slice(-2);

    const createdAccounts: Array<{
      row: number;
      student_code: string;
      full_name: string;
      class_name: string;
      username: string;
      password: string;
    }> = [];
    const errors: Array<{ row: number; reason: string }> = [];

    const totalRows = Math.min(sheet.rowCount, 501);
    for (let r = 2; r <= totalRows; r++) {
      const row = sheet.getRow(r);
      const rawCode = String(row.getCell(1).text || "").trim();
      const fullName = String(row.getCell(2).text || "").trim();
      const rawClassName = String(row.getCell(3).text || "").trim();
      const dob = parseDob(row.getCell(4).value);
      const rawPassword = String(row.getCell(5).text || "").trim();

      if (!fullName && !rawClassName && !rawCode) continue;
      if (!fullName || !rawClassName) {
        errors.push({ row: r, reason: "Thiếu Họ và tên hoặc Tên lớp" });
        continue;
      }

      const classKey = rawClassName.toUpperCase();
      let cls = classMap.get(classKey);
      if (!cls) {
        const gradeLevel = inferGradeFromClassName(rawClassName);
        const joinCode = `${classKey.replace(/[^A-Z0-9]/g, "").slice(0, 4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const { data: newCls, error: clsErr } = await admin
          .from("classes")
          .insert({
            school_id: staff.school_id,
            name: rawClassName,
            grade_level: gradeLevel,
            join_code: joinCode,
          })
          .select("id, name, grade_level")
          .single();

        if (clsErr || !newCls) {
          errors.push({ row: r, reason: `Không tạo được lớp ${rawClassName}: ${clsErr?.message}` });
          continue;
        }
        cls = newCls;
        classMap.set(classKey, cls);
      }

      const studentCode = (rawCode || `HS${year2}${String(seq++).padStart(4, "0")}`).toUpperCase();
      const username =
        removeVietnameseTones(studentCode)
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, "") || `hs${year2}${seq}`;
      const authEmail = `${username}.${staff.school_id.slice(0, 6)}@internal.n-learning.local`;
      const password = rawPassword.length >= 6 ? rawPassword : generateRandomPassword(8);

      const { data: authCreated, error: authErr } = await admin.auth.admin.createUser({
        email: authEmail,
        password,
        email_confirm: true,
        app_metadata: { role: "student", school_id: staff.school_id },
        user_metadata: { full_name: fullName, username },
      });

      if (authErr || !authCreated.user) {
        errors.push({
          row: r,
          reason: `Mã ${studentCode} (${fullName}): ${authErr?.message || "Trùng tài khoản"}`,
        });
        continue;
      }

      const { error: profErr } = await admin.from("profiles").insert({
        id: authCreated.user.id,
        school_id: staff.school_id,
        role: "student",
        student_type: "school",
        status: "active",
        username,
        auth_email: authEmail,
        student_code: studentCode,
        full_name: fullName,
        date_of_birth: dob,
        class_id: cls.id,
        grade_level: cls.grade_level,
        must_change_password: true,
      });

      if (profErr) {
        await admin.auth.admin.deleteUser(authCreated.user.id);
        errors.push({ row: r, reason: `Lỗi lưu hồ sơ ${fullName}: ${profErr.message}` });
        continue;
      }

      createdAccounts.push({
        row: r,
        student_code: studentCode,
        full_name: fullName,
        class_name: cls.name,
        username,
        password,
      });
    }

    await admin.from("audit_logs").insert({
      school_id: staff.school_id,
      actor_id: staff.id,
      actor_role: staff.role,
      action: "excel.import_students",
      entity_type: "profile",
      metadata_json: {
        created_count: createdAccounts.length,
        error_count: errors.length,
      },
    });

    return NextResponse.json({
      created: createdAccounts,
      errors,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi xử lý file Excel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
