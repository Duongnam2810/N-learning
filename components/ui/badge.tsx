import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/12 text-primary",
        primary: "bg-primary/12 text-primary",
        secondary: "border border-border/70 bg-accent text-accent-foreground",
        success: "bg-success/12 text-success-text",
        destructive: "bg-destructive/12 text-destructive-text",
        danger: "bg-destructive/12 text-destructive-text",
        warning: "bg-warning/15 text-warning-text",
        info: "bg-info/12 text-info-text",
        outline: "border border-border bg-card/60 text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
