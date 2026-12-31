import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { getSchoolContext, requireStaff } from "@/lib/supabase/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();
  const { school } = await getSchoolContext(profile.school_id);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar role={profile.role} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header profile={profile} schoolName={school?.name || "N-learning"} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6">
          {children}
          <Footer />
        </main>
      </div>
    </div>
  );
}
