'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Sparkles } from 'lucide-react';
import { RepurposeData } from '@/lib/types';
import { useMotionSettings } from './MotionProvider';

interface RepurposeProps {
  title: string;
  content: string;
  repurposeData: RepurposeData;
  isRepurposing: boolean;
  onRegenerateRepurpose: () => Promise<void>;
  onCopyText: (text: string, label: string) => void;
}

const PLATFORMS = ['Facebook', 'Threads', 'WhatsApp', 'Instagram'] as const;
type Platform = (typeof PLATFORMS)[number];

export function Repurpose({
  title,
  content,
  repurposeData,
  isRepurposing,
  onRegenerateRepurpose,
  onCopyText,
}: RepurposeProps) {
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const [platform, setPlatform] = useState<Platform>('Facebook');

  const previewText =
    platform === 'Facebook'
      ? repurposeData.facebook || `${title}\n\n${content}`
      : platform === 'Threads'
        ? repurposeData.threads
        : platform === 'WhatsApp'
          ? repurposeData.whatsapp
          : repurposeData.instagram;

  return (
    <section className="noria-card p-3 sm:p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
            Repurpose Multi-Platform
          </h3>
          <p className="text-[11px] text-[var(--muted)] sm:text-xs">
            Sesuaikan format ke kanal lain
          </p>
        </div>

        <motion.button
          whileTap={isFull ? { scale: 0.96 } : undefined}
          type="button"
          disabled={isRepurposing || !content.trim()}
          onClick={onRegenerateRepurpose}
          className="inline-flex min-h-[28px] items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--accent-soft-ink)] disabled:opacity-50 sm:px-2.5 sm:text-xs"
        >
          <Sparkles size={12} />
          {isRepurposing ? 'Membuat…' : 'Segarkan AI'}
        </motion.button>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5">
        {PLATFORMS.map((item) => {
          const active = platform === item;
          return (
            <button
              type="button"
              key={item}
              onClick={() => setPlatform(item)}
              className={`relative min-h-[28px] rounded-lg px-2 py-1 text-[11px] font-semibold leading-tight transition-colors sm:px-2.5 sm:text-xs ${
                active
                  ? 'text-[var(--accent-fg)]'
                  : 'border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {active &&
                (isFull ? (
                  <motion.span
                    layoutId="repurpose-platform-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                  />
                ) : (
                  <span className="absolute inset-0 rounded-lg bg-[var(--accent)]" />
                ))}
              <span className="relative z-10">{item}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={platform}
          initial={isOff ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={isOff ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: isOff ? 0 : 0.16, ease: iosEase }}
          className="mt-2.5 min-h-[120px] whitespace-pre-wrap rounded-lg border border-[var(--line)] bg-[var(--bg)] p-2.5 text-[13px] leading-relaxed text-[var(--ink)] sm:mt-3 sm:min-h-[140px] sm:rounded-xl sm:p-3 sm:text-sm [overflow-wrap:anywhere]"
        >
          {previewText || 'Belum ada konten repurpose untuk platform ini.'}
        </motion.p>
      </AnimatePresence>

      <motion.button
        whileTap={isFull ? { scale: 0.96 } : undefined}
        type="button"
        onClick={() => onCopyText(previewText, `Versi ${platform} tersalin.`)}
        className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--bg)] hover:opacity-90 sm:mt-3 sm:rounded-xl sm:px-3.5 sm:text-sm"
      >
        <Copy size={14} /> Salin {platform}
      </motion.button>
    </section>
  );
}
