'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { useMotionSettings } from './MotionProvider';

let lastRenderedPathname: string | null = null;

export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const { isFull, isOff, iosEase } = useMotionSettings();

  useEffect(() => {
    if (
      lastRenderedPathname !== null &&
      lastRenderedPathname !== pathname &&
      typeof window !== 'undefined'
    ) {
      window.scrollTo(0, 0);
    }
    lastRenderedPathname = pathname;
  }, [pathname]);

  if (isOff) {
    return (
      <div key={pathname} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      key={pathname}
      className={className}
      initial={
        isFull ? { opacity: 0, y: 8, scale: 0.995 } : { opacity: 0 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        isFull
          ? { duration: 0.18, ease: iosEase }
          : { duration: 0.14, ease: 'easeOut' }
      }
    >
      {children}
    </motion.div>
  );
}
