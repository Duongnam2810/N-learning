import { requireLearnerOrStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ShowcaseItem } from "@/types/database";
import type { Metadata } from "next";
import { ShowcaseClient } from "./showcase-client";

export const metadata: Metadata = {
  title: "Góc Sản phẩm tiêu biểu",
};

export default async function ShowcasePage() {
  const [, supabase] = await Promise.all([requireLearnerOrStaff(), createSupabaseServerClient()]);
  const { data } = await supabase.rpc("get_showcase_items", {
    p_pillar: "all",
    p_limit: 50,
  });

  return <ShowcaseClient items={(data as ShowcaseItem[] | null) ?? []} />;
}
