import React, { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";

interface CircularProgressRingProps {
  /** Progress value from 0 to 100 */
  progress: number;
  /** Size of the SVG ring in pixels */
  size?: number;
  /** Stroke thickness in pixels */
  strokeWidth?: number;
  /** Animate smoothly from 0 -> progress on mount (ideal for newly completed card items) */
  animateFromZeroOnMount?: boolean;
  /** Optional status label shown next to the ring */
  label?: string;
  /** Optional className */
  className?: string;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  progress,
  size = 40,
  strokeWidth = 3.5,
  animateFromZeroOnMount = false,
  label,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const clampedTarget = Math.max(0, Math.min(100, Math.round(progress)));
  const [displayValue, setDisplayValue] = useState<number>(
    animateFromZeroOnMount ? 0 : clampedTarget
  );
  const currentRef = useRef<number>(animateFromZeroOnMount ? 0 : clampedTarget);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = clampedTarget;
    if (startVal === endVal) return;

    const duration = endVal === 100 ? 420 : 280;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clampedTarget]);

  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (displayValue / 100) * circumference;
  const isComplete = displayValue >= 100;
  const fontSize = size >= 44 ? "text-[11px]" : size >= 34 ? "text-[10px]" : "text-[9px]";

  return (
    <div
      className={`inline-flex items-center gap-2 shrink-0 ${className}`}
      role="progressbar"
      aria-valuenow={displayValue}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ? `${label} ${displayValue}%` : `${displayValue}%`}
    >
      <motion.div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
        animate={isComplete ? { scale: [1, 1.09, 1] } : { scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`cpr_active_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`cpr_done_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Subtle background track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />

          {/* Progress arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={
              isComplete ? `url(#cpr_done_${uid})` : `url(#cpr_active_${uid})`
            }
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <span
          className={`absolute inset-0 flex items-center justify-center font-mono tabular-nums font-bold leading-none ${fontSize} ${
            isComplete ? "text-emerald-700" : "text-blue-700"
          }`}
        >
          {displayValue}%
        </span>
      </motion.div>

      {label && (
        <span
          className={`text-xs font-medium whitespace-nowrap ${
            isComplete ? "text-emerald-700" : "text-blue-700"
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
};
