import { cn } from "@/lib/utils";
import { useId } from "react";

// Shared look for every text-like control (Input, Select, Textarea)
// Uses text-base on mobile (>=16px) to avoid iOS Safari auto-zoom, scaling to text-sm on sm+
export const fieldClass = cn(
  "w-full rounded-lg border border-input bg-card text-base shadow-card transition-colors sm:text-sm",
  "placeholder:text-muted-foreground hover:border-muted-foreground/50",
  "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

export function fieldId(id: string | undefined, label: string | undefined) {
  return id || label?.toLowerCase().replace(/\s+/g, "-");
}

interface FieldProps {
  id?: string;
  label?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

// Label + control + error/hint stack used by all form primitives
export function Field({ id, label, error, hint, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium leading-none text-foreground">
          {label}
        </label>
      )}
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive-text">
          {error}
        </p>
      )}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function Input({
  className,
  label,
  error,
  hint,
  id,
  icon,
  rightElement,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <Field id={inputId} label={label} error={error} hint={hint}>
      <div className="relative">
        {icon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            {icon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={cn(
            fieldClass,
            "flex h-10 px-3 py-1.5 sm:h-9",
            icon && "pl-9",
            rightElement && "pr-10",
            error && "border-destructive focus-visible:ring-destructive/30",
            className,
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
    </Field>
  );
}
