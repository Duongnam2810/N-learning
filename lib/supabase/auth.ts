import type { Profile, School } from "@/types/database";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "./server";

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*, class:classes!profiles_class_id_fkey(id, name, grade_level, join_code)")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;
  return data as Profile;
});

export async function requireAuth(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.status !== "active") {
    redirect("/login?error=locked");
  }
  return profile;
}

export async function requireStudent(): Promise<Profile> {
  const profile = await requireAuth();
  if (profile.must_change_password) {
    redirect("/change-password");
  }
  if (profile.role !== "student") {
    redirect("/admin");
  }
  return profile;
}

export async function requireLearnerOrStaff(): Promise<Profile> {
  const profile = await requireAuth();
  if (profile.must_change_password) {
    redirect("/change-password");
  }
  return profile;
}

export async function requireStaff(): Promise<Profile> {
  const profile = await requireAuth();
  if (profile.must_change_password) {
    redirect("/change-password");
  }
  if (profile.role !== "teacher" && profile.role !== "admin") {
    redirect("/dashboard");
  }
  return profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireStaff();
  if (profile.role !== "admin") {
    redirect("/admin");
  }
  return profile;
}

export const getSchoolContext = cache(async (schoolId: string): Promise<{ school: School | null }> => {
  const supabase = await createSupabaseServerClient();
  const { data: school } = await supabase
    .from("schools")
    .select("*")
    .eq("id", schoolId)
    .maybeSingle();

  return {
    school: (school as School | null) ?? null,
  };
});

export const getDefaultSchool = cache(async (): Promise<School | null> => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("schools")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (data as School | null) ?? null;
});
