import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Ollama-style buttons. Every interactive surface is a pill (`rounded-full`).
 * Primary = pure black; secondary = hairline outline; onDark = white on the
 * inverted dark surface; ghost = transparent.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all focus-ring disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98] select-none",
  {
    variants: {
      variant: {
        default:
          "bg-ink text-canvas h-9 px-5 text-sm hover:bg-[hsl(0_0%_4%)]",
        secondary:
          "bg-canvas text-ink border border-hairline-strong h-9 px-5 text-sm hover:bg-surface-soft",
        outline:
          "bg-transparent text-ink border border-hairline-strong h-9 px-5 text-sm hover:bg-surface-soft",
        ghost:
          "bg-transparent text-charcoal h-9 px-4 text-sm hover:bg-surface-soft hover:text-ink",
        onDark:
          "bg-canvas text-ink h-9 px-5 text-sm hover:bg-white/90",
        destructive:
          "bg-ink text-canvas h-9 px-5 text-sm hover:bg-[hsl(0_0%_4%)]",
        link: "text-ink underline underline-offset-4 h-auto px-0 hover:text-charcoal",
      },
      size: {
        default: "h-9",
        sm: "h-8 px-4 text-[13px]",
        lg: "h-11 px-7 text-[15px]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { buttonVariants };
