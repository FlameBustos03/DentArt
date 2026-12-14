import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline";
export type ButtonSize = "sm" | "md" | "lg";

export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary: "bg-[#1B7A45] text-white hover:bg-[#155F36] border border-[#155F36]",
  secondary: "bg-transparent text-white border border-lime-500/80 hover:bg-white/10",
  ghost: "bg-transparent text-ink-900 border border-black/15 hover:border-lime-800 hover:bg-mist",
  outline: "bg-transparent text-ink-900 border border-black/20 hover:border-lime-800",
};

export const buttonSizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3.5 py-2 text-xs tracking-[0.12em]",
  md: "min-h-11 px-5 py-2.5 text-sm tracking-[0.12em]",
  lg: "min-h-[52px] px-7 py-3.5 text-sm tracking-[0.12em]",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-sans font-semibold uppercase tracking-[0.06em] motion-safe:transition-[color,background-color,border-color,transform] motion-safe:duration-150 motion-safe:active:translate-y-px motion-reduce:transition-colors disabled:cursor-not-allowed disabled:bg-[#E6E6E6] disabled:text-black/50 disabled:hover:translate-y-0",
    buttonVariantClasses[variant],
    buttonSizeClasses[size],
    className,
  );
}
