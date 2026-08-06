"use client";

import { motion, useReducedMotion } from "motion/react";
import { AIState, getAIStateMotion } from "./ai-core";
import { cn } from "@/lib/utils";

export interface AgentAvatarProps {
  name: string;
  /** Tiny identity accent — kept at the smallest scale per the restraint rule. */
  color?: string;
  state?: AIState;
  size?: number;
  className?: string;
  orb?: boolean;
}

/**
 * A "person" in the team — an inverted-dark circle with a white initial and a
 * subtle identity dot. Comes alive with an ink halo + orbiting dot while its
 * owner is thinking or streaming.
 */
export function AgentAvatar({
  name,
  color,
  state = "idle",
  size = 40,
  className,
}: AgentAvatarProps) {
  const reduce = useReducedMotion();
  const { active, speed } = getAIStateMotion(state);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {active && !reduce && (
        <motion.span
          className="absolute inset-0 rounded-full border border-ink"
          animate={{ scale: [1, 1.4], opacity: [0.5, 0] }}
          transition={{ duration: 1.4 / speed, repeat: Infinity, ease: "easeOut" }}
        />
      )}

      <motion.div
        className="relative grid h-full w-full place-items-center overflow-hidden rounded-full font-display font-semibold text-canvas"
        style={{ backgroundColor: "hsl(var(--surface-dark))" }}
        animate={active && !reduce ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={{
          duration: 1.6 / speed,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <span style={{ fontSize: size * 0.4 }}>{initial}</span>

        {color && (
          <span
            className="absolute bottom-0 right-0 rounded-full border border-canvas"
            style={{
              width: Math.max(7, size * 0.22),
              height: Math.max(7, size * 0.22),
              backgroundColor: color,
            }}
          />
        )}

        {active && !reduce && (
          <motion.span
            className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-canvas"
            animate={{ rotate: 360 }}
            transition={{ duration: 2.4 / speed, repeat: Infinity, ease: "linear" }}
            style={{ transformOrigin: `0 ${size / 2 - 2}px` }}
          />
        )}
      </motion.div>
    </div>
  );
}
