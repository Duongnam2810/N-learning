"use server";

import { requireAdmin } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateSchoolAction(formData: FormData) {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const platformName = String(formData.get("platform_name") || "N-learning").trim();
  const address = String(formData.get("address") || "").trim() || null;
  const contactEmail = String(formData.get("contact_email") || "").trim() || null;
  const issuerName = String(formData.get("certificate_issuer_name") || "").trim();
  const allowExternal = formData.get("allow_external_register") === "on";

  if (!name) return { error: "Vui lòng nhập tên trường học." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("schools")
    .update({
      name,
      platform_name: platformName || "N-learning",
      address,
      contact_email: contactEmail,
      certificate_issuer_name: issuerName || `Tổ Tin học — ${name}`,
      allow_external_register: allowExternal,
    })
    .eq("id", admin.school_id);

  if (error) return { error: error.message };
  revalidatePath("/admin/school");
  revalidatePath("/");
  return { ok: true };
}
