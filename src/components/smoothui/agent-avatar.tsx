"use client";

import { motion, useReducedMotion } from "motion/react";
import { AIState, getAIStateMotion } from "./ai-core";
import { cn } from "@/lib/utils";

export interface AgentAvatarProps {
  name: string;
  color: string;
  state?: AIState;
  size?: number;
  className?: string;
  /** Render the orb variant (concentric pulsing) instead of the initial. */
  orb?: boolean;
}

/**
 * SmoothUI "Agent Avatar" — a colored identity mark that comes alive while its
 * owner is thinking or streaming: a breathing halo + orbiting dot.
 */
export function AgentAvatar({
  name,
  color,
  state = "idle",
  size = 40,
  className,
  orb = false,
}: AgentAvatarProps) {
  const reduce = useReducedMotion();
  const { active, speed } = getAIStateMotion(state);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {/* Active halo */}
      {active && !reduce && (
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{ border: `2px solid ${color}` }}
          animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
          transition={{
            duration: 1.4 / speed,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      )}

      <motion.div
        className="relative grid h-full w-full place-items-center overflow-hidden rounded-full font-semibold text-white shadow-inner"
        style={{
          background: `radial-gradient(120% 120% at 30% 20%, ${color}, ${shade(color, -30)})`,
          boxShadow: active
            ? `0 0 0 2px ${color}55, 0 6px 18px ${color}40`
            : "inset 0 0 12px rgba(0,0,0,0.25)",
        }}
        animate={
          active && !reduce
            ? { scale: [1, 1.04, 1] }
            : { scale: 1 }
        }
        transition={{
          duration: 1.6 / speed,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        {/* Orbiting dot while active */}
        {active && !reduce && (
          <motion.span
            className="absolute h-1.5 w-1.5 rounded-full bg-white"
            style={{ top: "50%", left: "50%" }}
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2 / speed, repeat: Infinity, ease: "linear" }}
          >
            <span
              className="absolute block h-1.5 w-1.5 rounded-full bg-white"
              style={{ transform: `translateX(${size / 2 - 3}px)` }}
            />
          </motion.span>
        )}

        {orb ? (
          <Orb color={color} active={active} reduce={reduce} />
        ) : (
          <span style={{ fontSize: size * 0.4 }}>{initial}</span>
        )}
      </motion.div>
    </div>
  );
}

function Orb({
  color,
  active,
  reduce,
}: {
  color: string;
  active: boolean;
  reduce: boolean | null;
}) {
  return (
    <motion.div
      className="h-1/2 w-1/2 rounded-full bg-white/90"
      animate={
        active && !reduce
          ? { scale: [1, 0.7, 1], borderRadius: ["50%", "40% 60% 60% 40%", "50%"] }
          : { scale: 1 }
      }
      transition={{ duration: 1.4, repeat: active ? Infinity : 0, ease: "easeInOut" }}
      style={{ boxShadow: `0 0 12px ${color}` }}
    />
  );
}

/** Darken/lighten a hex color by an integer percent (negative = darker). */
function shade(hex: string, percent: number): string {
  const n = hex.replace("#", "");
  if (n.length !== 6) return hex;
  const num = parseInt(n, 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.max(0, Math.min(255, (num >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
