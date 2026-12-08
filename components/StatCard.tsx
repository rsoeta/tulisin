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
      className="noria-card noria-card-hover p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--muted)]">
          {label}
        </span>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--muted)]">
            <Icon size={15} />
          </span>
        )}
      </div>
      <p className="font-display mt-2.5 text-[24px] font-semibold leading-none text-[var(--ink)] sm:text-[28px]">
        {value}
      </p>
      {hint && (
        <p className="mono mt-2 truncate text-[11px] text-[var(--muted)]">
          {hint}
        </p>
      )}
    </motion.div>
  );
}
