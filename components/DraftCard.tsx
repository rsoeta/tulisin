'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, Copy, Trash2 } from 'lucide-react';
import { getDraftStatusBadge } from '@/lib/typography';
import { DraftRecord } from '@/lib/types';
import { useMotionSettings } from './MotionProvider';

interface DraftCardProps {
  draft: DraftRecord;
  index?: number;
  onCopy?: (draft: DraftRecord) => void;
  onDelete?: (id: string) => void;
}

const BADGE_STYLE: Record<string, string> = {
  ready:
    'bg-[var(--status-ready-bg)] text-[var(--status-ready-fg)] border-[var(--status-ready-border)]',
  polish:
    'bg-[var(--status-polish-bg)] text-[var(--status-polish-fg)] border-[var(--status-polish-border)]',
  low: 'bg-[var(--status-low-bg)] text-[var(--status-low-fg)] border-[var(--status-low-border)]',
  draft:
    'bg-[var(--status-draft-bg)] text-[var(--status-draft-fg)] border-[var(--status-draft-border)]',
};

export function DraftCard({
  draft,
  index = 0,
  onCopy,
  onDelete,
}: DraftCardProps) {
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const status = getDraftStatusBadge(draft);
  const totalScore = draft.scoreData?.skor?.total;
  const excerpt = draft.content.replace(/\s+/g, ' ').trim();
  const dateLabel = draft.updatedAt
    ? new Date(draft.updatedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      })
    : 'Baru';

  return (
    <motion.article
      initial={
        isOff ? false : isFull ? { opacity: 0, y: 12 } : { opacity: 0 }
      }
      animate={{ opacity: 1, y: 0 }}
      exit={isOff ? undefined : { opacity: 0, scale: 0.97 }}
      transition={
        isOff
          ? { duration: 0 }
          : isFull
            ? {
                duration: 0.18,
                delay: Math.min(index, 3) * 0.02,
                ease: iosEase,
              }
            : { duration: 0.15 }
      }
      className="noria-card noria-card-hover flex flex-col justify-between gap-2 p-3 sm:gap-3 sm:p-4"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_STYLE[status.kind]}`}
          >
            {status.label}
          </span>
          <div className="mono flex items-center gap-2 text-[11px] text-[var(--muted)]">
            <span>{draft.wordCount} kata</span>
            {typeof totalScore === 'number' && (
              <span>· Skor {totalScore}</span>
            )}
          </div>
        </div>

        <h3 className="font-display mt-1.5 text-[14px] font-semibold leading-snug text-[var(--ink)] sm:mt-2.5 sm:text-[15px] [overflow-wrap:anywhere]">
          {draft.title || 'Tanpa Judul'}
        </h3>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--muted)] sm:mt-1.5 sm:line-clamp-3 sm:text-sm [overflow-wrap:anywhere]">
          {excerpt || 'Isi draft masih kosong.'}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2 sm:pt-2.5">
        <span className="mono text-[11px] text-[var(--muted)]">
          {draft.style ? `${draft.style} · ` : ''}
          {dateLabel}
        </span>

        <div className="flex items-center gap-1.5">
          {onCopy && (
            <button
              type="button"
              onClick={() => onCopy(draft)}
              title="Salin draft"
              aria-label={`Salin ${draft.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface-hover)]"
            >
              <Copy size={13} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(draft.id)}
              title="Hapus draft"
              aria-label={`Hapus ${draft.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--status-low-border)] hover:bg-[var(--status-low-bg)] hover:text-[var(--status-low-fg)]"
            >
              <Trash2 size={13} />
            </button>
          )}
          <motion.div whileTap={isFull ? { scale: 0.96 } : undefined}>
            <Link
              href={`/tulis?draftId=${encodeURIComponent(draft.id)}`}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:px-2.5 sm:text-xs"
            >
              <span>Buka</span>
              <ArrowUpRight size={13} />
            </Link>
          </motion.div>
        </div>
      </div>
    </motion.article>
  );
}
