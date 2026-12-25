import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps extends Omit<ComponentProps<typeof Input>, "id" | "onChange"> {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  wrapperClassName?: string;
  onChange: (value: string) => void;
}

/** Label, input, help and error of one checkout field. 16px text keeps iOS from zooming in. */
const Field = ({ id, label, error, hint, wrapperClassName, onChange, className, ...input }: FieldProps) => {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={wrapperClassName}>
      <Label htmlFor={id} className="font-body text-[15px] font-semibold text-brown-dark">{label}</Label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={cn("mt-1.5 h-[3.25rem] px-4 font-body text-base md:text-base", error && "border-destructive", className)}
        {...input}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 font-body text-[15px] text-destructive">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 font-body text-[15px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
};

export default Field;
