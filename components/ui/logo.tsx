import { cn } from "@/lib/utils";
import { GraduationCap } from "lucide-react";

interface LogoMarkProps {
  className?: string;
  showWordmark?: boolean;
  subtitle?: string;
}

export function LogoMark({
  className,
  showWordmark = true,
  subtitle = "Tin học THCS",
}: LogoMarkProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-primary text-white shadow-sm">
        <GraduationCap className="h-5 w-5" />
      </span>
      {showWordmark && (
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-none text-foreground">N-learning</p>
          <p className="mt-1 truncate text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
