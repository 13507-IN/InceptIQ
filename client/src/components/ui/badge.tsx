import * as React from "react";
import { cn } from "../../lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning' | 'sage' | 'amber' | 'blue' | 'purple';
}

const badgeVariants: Record<string, string> = {
  default: "bg-sage-500/15 text-sage-300 border-sage-500/30",
  secondary: "bg-ink-800/80 text-sand-300 border-sand-100/15",
  outline: "text-sand-200 border-sand-200/30 bg-transparent",
  destructive: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  success: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  sage: "bg-sage-500/20 text-sage-200 border-sage-400/40 shadow-sm shadow-sage-500/10",
  amber: "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/10",
  blue: "bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-sm shadow-blue-500/10",
  purple: "bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-sm shadow-purple-500/10",
};

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors",
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
