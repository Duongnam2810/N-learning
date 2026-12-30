import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Question } from "@/types/database";
import type { Metadata } from "next";
import { QuestionsManager } from "./questions-manager";

export const metadata: Metadata = {
  title: "Ngân hàng câu hỏi",
};

export default async function AdminQuestionsPage() {
  const [staff, supabase] = await Promise.all([requireStaff(), createSupabaseServerClient()]);

  const { data } = await supabase
    .from("questions")
    .select("*")
    .eq("school_id", staff.school_id)
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ngân hàng câu hỏi tương tác"
        description="Soạn và quản lý đầy đủ 7 dạng bài tập (4 dạng GDPT 2018 + kéo thả ghép cặp, kéo thả sắp xếp, điền từ/công thức) dùng cho bài học và Test cuối khóa."
      />
      <QuestionsManager questions={(data as Question[] | null) ?? []} />
    </div>
  );
}
