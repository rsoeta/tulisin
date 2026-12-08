'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { useTypography } from '@/hooks/useTypography';
import { MotionLevel } from '@/lib/typography';

export interface MotionContextValue {
  motionLevel: MotionLevel;
  isFull: boolean;
  isReduced: boolean;
  isOff: boolean;
  iosEase: readonly [number, number, number, number];
  spring: { type: 'spring'; stiffness: number; damping: number };
}

const IOS_EASE: readonly [number, number, number, number] = [0.22, 1, 0.36, 1];
const IOS_SPRING = { type: 'spring' as const, stiffness: 300, damping: 30 };

const MotionSettingsContext = createContext<MotionContextValue>({
  motionLevel: 'full',
  isFull: true,
  isReduced: false,
  isOff: false,
  iosEase: IOS_EASE,
  spring: IOS_SPRING,
});

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useTypography();
  const [systemPrefersReduced, setSystemPrefersReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveMotion: MotionLevel = useMemo(() => {
    if (settings.motionLevel === 'off') return 'off';
    if (settings.motionLevel === 'reduced' || systemPrefersReduced) {
      return 'reduced';
    }
    return 'full';
  }, [settings.motionLevel, systemPrefersReduced]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.motion = effectiveMotion;
    }
  }, [effectiveMotion]);

  const value = useMemo<MotionContextValue>(
    () => ({
      motionLevel: effectiveMotion,
      isFull: effectiveMotion === 'full',
      isReduced: effectiveMotion === 'reduced',
      isOff: effectiveMotion === 'off',
      iosEase: IOS_EASE,
      spring: IOS_SPRING,
    }),
    [effectiveMotion]
  );

  return (
    <MotionSettingsContext.Provider value={value}>
      <MotionConfig reducedMotion={effectiveMotion === 'off' ? 'always' : 'never'}>
        {children}
      </MotionConfig>
    </MotionSettingsContext.Provider>
  );
}

export function useMotionSettings(): MotionContextValue {
  return useContext(MotionSettingsContext);
}
