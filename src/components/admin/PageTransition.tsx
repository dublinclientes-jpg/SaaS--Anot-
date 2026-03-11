import { ReactNode } from "react";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * PageTransition — lightweight CSS-only fade-in.
 * Replaces framer-motion to avoid loading the library in the dashboard chunk.
 * The animation is defined in index.css as .animate-fade-in.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  return (
    <div className={`animate-fade-in ${className ?? ""}`}>
      {children}
    </div>
  );
}
