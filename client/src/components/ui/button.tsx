import * as React from "react";
import { cn } from "../../lib/utils";
import { motion, HTMLMotionProps } from "framer-motion";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: 'default' | 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'sage' | 'amber' | 'glow';
  size?: 'default' | 'sm' | 'md' | 'lg' | 'icon';
}

const variantStyles: Record<string, string> = {
  default: "bg-sage-500 hover:bg-sage-600 text-ink-900 font-semibold shadow-md shadow-sage-500/20 border border-sage-400/40",
  primary: "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-blue-500/20 border border-blue-400/30",
  secondary: "bg-ink-800/80 hover:bg-ink-700/80 text-sand-100 border border-sand-100/15 shadow-sm hover:border-sand-100/30 backdrop-blur-md",
  outline: "bg-transparent border border-sand-200/30 text-sand-100 hover:bg-sand-100/10 hover:border-sand-200/60",
  ghost: "bg-transparent hover:bg-sand-100/10 text-sand-300 hover:text-sand-100 border-transparent",
  destructive: "bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/20 border border-rose-500/30",
  sage: "bg-sage-500/15 hover:bg-sage-500/25 text-sage-300 border border-sage-500/40 hover:border-sage-400",
  amber: "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 hover:border-amber-400",
  glow: "bg-gradient-to-r from-sage-500 via-sand-200 to-sage-400 text-ink-900 font-bold shadow-lg shadow-sage-500/30 hover:shadow-sage-500/50 hover:scale-[1.02] transition-transform",
};

const sizeStyles: Record<string, string> = {
  default: "h-10 px-4 py-2 text-sm",
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-10 px-4 py-2 text-sm",
  lg: "h-12 px-6 text-base rounded-xl",
  icon: "h-10 w-10 p-0 rounded-xl",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, children, ...props }, ref) => {
    const combinedClassName = cn(
      "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-200",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a122a]",
      "disabled:pointer-events-none disabled:opacity-50 select-none",
      variantStyles[variant] || variantStyles.default,
      sizeStyles[size] || sizeStyles.default,
      className
    );

    if (asChild) {
      return (
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={combinedClassName}
        >
          {children}
        </motion.div>
      );
    }

    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={combinedClassName}
        ref={ref}
        {...props as any}
      >
        {children}
      </motion.button>
    );
  }
);
Button.displayName = "Button";

export { Button };