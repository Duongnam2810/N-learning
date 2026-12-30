/**
 * Script khởi tạo duy nhất tài khoản Admin đầu tiên cho N-learning.
 * Chạy: yarn seed:admin
 * Có thể tùy chỉnh qua biến môi trường:
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_FULL_NAME, ADMIN_EMAIL
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local");
  process.exit(1);
}

const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "Admin@123456";
const fullName = process.env.ADMIN_FULL_NAME || "Quản trị viên N-learning";
const contactEmail = process.env.ADMIN_EMAIL || null;
const authEmail = `${username}@internal.n-learning.local`;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: school, error: schoolErr } = await supabase
    .from("schools")
    .select("id, name, code")
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (schoolErr || !school) {
    console.error("Không tìm thấy bản ghi trong bảng schools. Hãy chạy các file SQL migration (0001 & 0002) trước!");
    console.error(schoolErr?.message);
    process.exit(1);
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, username, role")
    .eq("school_id", school.id)
    .eq("username", username)
    .maybeSingle();

  if (existingProfile) {
    console.log(`Tài khoản '${username}' đã tồn tại (role: ${existingProfile.role}). Không tạo trùng.`);
    return;
  }

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    app_metadata: { role: "admin", school_id: school.id },
    user_metadata: { full_name: fullName, username },
  });

  if (createErr || !created.user) {
    console.error("Lỗi tạo tài khoản trong Supabase Auth:", createErr?.message);
    process.exit(1);
  }

  const { error: profileErr } = await supabase.from("profiles").insert({
    id: created.user.id,
    school_id: school.id,
    role: "admin",
    status: "active",
    username,
    auth_email: authEmail,
    full_name: fullName,
    contact_email: contactEmail,
    must_change_password: true,
  });

  if (profileErr) {
    await supabase.auth.admin.deleteUser(created.user.id);
    console.error("Lỗi tạo hồ sơ trong bảng profiles:", profileErr.message);
    process.exit(1);
  }

  console.log("==================================================");
  console.log("Đã tạo tài khoản Admin đầu tiên thành công!");
  console.log(`Trường học : ${school.name} (${school.code})`);
  console.log(`Đăng nhập  : ${username}`);
  console.log(`Mật khẩu   : ${password}`);
  console.log("Lưu ý: Hệ thống sẽ yêu cầu đổi mật khẩu ngay lần đăng nhập đầu tiên.");
  console.log("==================================================");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
