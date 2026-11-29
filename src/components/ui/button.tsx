import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-on-accent hover:opacity-90 disabled:opacity-50",
  secondary:
    "border border-line-strong bg-transparent hover:bg-surface disabled:opacity-50  ",
  ghost: "bg-transparent hover:bg-surface disabled:opacity-50 ",
  danger: "bg-red-700 text-white hover:bg-red-800 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
