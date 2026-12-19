'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useMotionSettings } from './MotionProvider';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  index?: number;
  Icon?: React.ComponentType<{ size?: number; className?: string }>;
}

export function StatCard({
  label,
  value,
  hint,
  index = 0,
  Icon,
}: StatCardProps) {
  const { isFull, isOff, iosEase } = useMotionSettings();

  return (
    <motion.div
      initial={
        isOff
          ? false
          : isFull
            ? { opacity: 0, y: 14, scale: 0.98 }
            : { opacity: 0 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        isOff
          ? { duration: 0 }
          : isFull
            ? { duration: 0.18, delay: Math.min(index, 3) * 0.02, ease: iosEase }
            : { duration: 0.15 }
      }
      className="noria-card noria-card-hover p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
        <span className="truncate text-[11px] font-semibold text-[var(--muted)] sm:text-xs">
          {label}
        </span>
        {Icon && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--muted)] sm:h-7 sm:w-7">
            <Icon size={13} />
          </span>
        )}
      </div>
      <p className="font-display mt-1.5 text-[20px] font-semibold leading-none text-[var(--ink)] sm:mt-2.5 sm:text-[28px]">
        {value}
      </p>
      {hint && (
        <p className="mono mt-1 truncate text-[10px] text-[var(--muted)] sm:mt-2 sm:text-[11px]">
          {hint}
        </p>
      )}
    </motion.div>
  );
}
