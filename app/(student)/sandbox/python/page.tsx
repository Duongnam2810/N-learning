import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PythonSavedSnippet } from "@/types/database";
import type { Metadata } from "next";
import { PythonSandboxClient } from "./sandbox-client";

export const metadata: Metadata = {
  title: "Python Sandbox & Đồ họa Turtle",
};

export default async function PythonSandboxPage() {
  const [profile, supabase] = await Promise.all([
    requireLearnerOrStaff(),
    createSupabaseServerClient(),
  ]);

  const { data } = await supabase
    .from("python_saved_snippets")
    .select("*")
    .eq("user_id", profile.id)
    .order("updated_at", { ascending: false })
    .limit(50);

  return (
    <PythonSandboxClient initialSnippets={(data as PythonSavedSnippet[] | null) ?? []} />
  );
}
