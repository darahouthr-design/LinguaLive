import React from "react";
import { HTMLMotionProps, motion } from "motion/react";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MotionButton: React.FC<HTMLMotionProps<"button">> = ({
  children,
  className = "",
  disabled,
  ...props
}) => {
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1, scale: 1.01 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
      disabled={disabled}
      className={`touch-manipulation select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};

interface MotionCardProps extends HTMLMotionProps<"div"> {
  delay?: number;
}

export const MotionCard: React.FC<MotionCardProps> = ({
  children,
  delay = 0,
  className = "",
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay, ease: EASE_OUT_EXPO }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};

interface MotionListItemProps extends HTMLMotionProps<"div"> {
  index?: number;
}

export const MotionListItem: React.FC<MotionListItemProps> = ({
  children,
  index = 0,
  className = "",
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      whileHover={{ y: -1 }}
      transition={{
        duration: 0.2,
        delay: Math.min(index * 0.03, 0.24),
        ease: EASE_OUT_EXPO,
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};
