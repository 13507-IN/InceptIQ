import * as React from "react";
import { cn } from "../../lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  side = 'top',
  className
}) => {
  const [isVisible, setIsVisible] = React.useState(false);

  const positionStyles = {
    top: "-top-2 left-1/2 -translate-x-1/2 -translate-y-full mb-1",
    bottom: "-bottom-2 left-1/2 -translate-x-1/2 translate-y-full mt-1",
    left: "top-1/2 -left-2 -translate-x-full -translate-y-1/2 mr-1",
    right: "top-1/2 -right-2 translate-x-full -translate-y-1/2 ml-1"
  };

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              "absolute z-50 pointer-events-none whitespace-nowrap rounded-lg border border-white/10 bg-[#080e22] px-2.5 py-1 text-xs text-sand-200 shadow-xl backdrop-blur-md",
              positionStyles[side],
              className
            )}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export { Tooltip };
