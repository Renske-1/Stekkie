import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "danger";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-gradient-to-b from-accent to-accent-dark text-white shadow-sm hover:shadow-md hover:brightness-105 active:scale-[0.98]",
  secondary: "border border-border bg-surface text-foreground hover:bg-black/5 active:scale-[0.98]",
  danger: "border border-border text-danger hover:bg-danger/10",
};

export default function Button({
  variant = "primary",
  className = "",
  ...rest
}: { variant?: Variant } & ComponentProps<"button">) {
  return (
    <button
      className={`rounded-full px-5 py-2 text-sm font-medium transition disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    />
  );
}
