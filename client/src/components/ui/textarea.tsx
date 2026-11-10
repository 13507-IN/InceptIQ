import * as React from "react";
import { cn } from "../../lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[100px] w-full rounded-xl border border-white/10 bg-[#091024]/80 px-4 py-3 text-sm text-sand-100 placeholder:text-sand-400/60 shadow-inner",
          "transition-all duration-200 backdrop-blur-md resize-none",
          "focus:outline-none focus:border-sage-400/60 focus:ring-2 focus:ring-sage-400/20 focus:bg-[#0d1633]",
          "disabled:cursor-not-allowed disabled:opacity-50 leading-relaxed",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
