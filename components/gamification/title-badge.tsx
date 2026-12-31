import { cn } from "@/lib/utils";
import type { TitleColorToken } from "@/types/database";
import { Sparkles } from "lucide-react";

const TOKEN_CLASSES: Record<TitleColorToken, string> = {
  primary: "border-primary/30 bg-primary/12 text-primary",
  success: "border-success/30 bg-success/12 text-success-text",
  warning: "border-warning/35 bg-warning/15 text-warning-text",
  info: "border-info/30 bg-info/12 text-info-text",
  secondary: "border-border bg-accent text-accent-foreground",
};

export function TitleBadge({
  name,
  color = "primary",
  className,
}: {
  name: string | null | undefined;
  color?: TitleColorToken | null;
  className?: string;
}) {
  if (!name) return null;
  const style = TOKEN_CLASSES[color || "primary"] || TOKEN_CLASSES.primary;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-2xs font-semibold",
        style,
        className,
      )}
    >
      <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
      {name}
    </span>
  );
}
