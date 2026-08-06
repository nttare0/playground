import * as React from "react";
import { cn } from "@/lib/utils";

/** Pill text inputs with hairline borders (Ollama `text-input`). */
export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-full border border-hairline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-mute transition-colors focus-ring hover:border-[hsl(0_0%_83%)] focus:border-ink",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

/** Multi-line fields use the 12px card radius (full pills don't fit multiline). */
export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[88px] w-full rounded-xl border border-hairline bg-canvas px-4 py-3 text-sm text-ink placeholder:text-mute transition-colors focus-ring focus:border-ink",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

/** Native select styled as a pill. */
export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full appearance-none rounded-full border border-hairline bg-canvas px-4 py-2 text-sm text-ink transition-colors focus-ring focus:border-ink disabled:opacity-50",
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
