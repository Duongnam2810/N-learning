import { AuthTopBar } from "@/components/layout/auth-top-bar";
import { BrandCredit } from "@/components/layout/footer";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      {/* Subtle educational dot grid & top soft glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-edu-grid opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-primary/8 to-transparent"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <AuthTopBar />
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="flex justify-center px-4 pb-5 text-center">
          <BrandCredit />
        </footer>
      </div>
    </div>
  );
}
