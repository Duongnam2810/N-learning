import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function AuthBrand({
  className,
  title,
  subtitle,
}: {
  className?: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className={cn("space-y-2 text-center", className)}>
      <Link href="/" aria-label="N-learning" className="inline-flex">
        <LogoMark />
      </Link>
      {title && <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>}
      {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
