import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Neutral pills — no semantic colors; ink/charcoal on surface-soft/canvas. */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-surface-soft text-ink border border-hairline",
        secondary: "bg-surface-soft text-charcoal",
        outline: "border border-hairline text-charcoal",
        dark: "bg-surface-dark text-canvas",
        soft: "bg-surface-soft text-charcoal",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
