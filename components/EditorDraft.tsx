'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Copy, Save, Sparkles, Trash2 } from 'lucide-react';
import {
  DraftRecord,
  POLES_ACTIONS,
  PolesAction,
  countWords,
} from '@/lib/types';
import { useMotionSettings } from './MotionProvider';

interface EditorDraftProps {
  drafts: DraftRecord[];
  activeDraftId: string;
  title: string;
  content: string;
  style: string;
  altTitles: string[];
  revealKey?: number;
  isGenerating?: boolean;
  isPolishing: PolesAction | null;
  isSaving: boolean;
  onSelectDraft: (draft: DraftRecord) => void;
  onDeleteDraft: (id: string) => Promise<void>;
  onChangeTitle: (nextTitle: string) => void;
  onChangeContent: (nextContent: string) => void;
  onPolish: (action: PolesAction) => Promise<void>;
  onCopyDraft: () => void;
  onSaveDraft: () => Promise<void>;
  onNextToJadwal: () => void;
}

export function EditorDraft({
  drafts,
  activeDraftId,
  title,
  content,
  style,
  altTitles,
  revealKey = 0,
  isGenerating = false,
  isPolishing,
  isSaving,
  onSelectDraft,
  onDeleteDraft,
  onChangeTitle,
  onChangeContent,
  onPolish,
  onCopyDraft,
  onSaveDraft,
  onNextToJadwal,
}: EditorDraftProps) {
  const { isFull, isOff, iosEase } = useMotionSettings();
  const wordCount = countWords(content);

  return (
    <div className="noria-card p-3 sm:p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5 sm:gap-2.5 sm:pb-3">
        <div>
          <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
            Editor Draft
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
            Target 300–500 kata · struktur hook 2 kalimat, cerita, pelajaran, CTA.
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {style && (
            <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)] sm:px-3 sm:py-1 sm:text-xs">
              {style}
            </span>
          )}
          <span className="mono rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-soft-ink)] sm:px-3 sm:py-1 sm:text-xs">
            {wordCount} kata
          </span>
        </div>
      </div>

      {drafts.length > 0 && (
        <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 sm:mt-4 sm:rounded-2xl sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="mono text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:text-[11px]">
              Draft Tersimpan ({drafts.length})
            </span>
            {activeDraftId && drafts.some((d) => d.id === activeDraftId) && (
              <button
                type="button"
                onClick={() => onDeleteDraft(activeDraftId)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--status-low-fg)] sm:px-2.5 sm:text-xs"
              >
                <Trash2 size={12} /> Hapus
              </button>
            )}
          </div>
          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5 sm:pb-1">
            {drafts.map((d) => (
              <button
                type="button"
                key={d.id}
                onClick={() => onSelectDraft(d)}
                className={`min-h-[28px] shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold leading-tight transition-colors sm:px-2.5 sm:text-xs ${
                  d.id === activeDraftId
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                {d.title.slice(0, 30)}
                {d.title.length > 30 ? '…' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {isGenerating ? (
        <div
          className="mt-5 space-y-4"
          aria-busy="true"
          aria-label="Menulis draft"
        >
          <div className="skeleton h-11 w-full" />
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-[340px] w-full" />
          <p className="mono text-center text-xs text-[var(--muted)]">
            Sedang menyusun draft dengan Gemini 3.5-flash-lite…
          </p>
        </div>
      ) : (
        <motion.div
          key={revealKey}
          initial={
            revealKey > 0 && !isOff
              ? isFull
                ? { opacity: 0, y: 6 }
                : { opacity: 0 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: isOff ? 0 : 0.18, ease: iosEase }}
        >
          <label
            htmlFor="editor-main-title"
            className="mt-3 block text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:mt-4 sm:text-xs"
          >
            Judul utama
          </label>
          <input
            id="editor-main-title"
            value={title}
            maxLength={200}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="Tulis judul artikel di sini…"
            className="font-display mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[14px] font-semibold text-[var(--ink)] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-[15px]"
          />

          {altTitles.length > 0 && (
            <div className="mt-2.5 sm:mt-3">
              <p className="mono mb-1 text-[10px] text-[var(--muted)] sm:mb-1.5 sm:text-[11px]">
                Alternatif judul (klik untuk ganti):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {altTitles.map((alt, idx) => (
                  <button
                    type="button"
                    key={`${alt}-${idx}`}
                    onClick={() => onChangeTitle(alt)}
                    className="min-h-[28px] rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-left text-[11px] font-medium leading-tight text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:px-2.5 sm:text-xs [overflow-wrap:anywhere]"
                  >
                    {alt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label
            htmlFor="editor-main-content"
            className="mt-3 block text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:mt-4 sm:text-xs"
          >
            Isi draft
          </label>
          <div className="relative mt-1 sm:mt-1.5">
            {isPolishing && (
              <div className="ios-glass absolute inset-0 z-10 flex flex-col justify-center gap-2.5 rounded-xl p-4 sm:gap-3 sm:rounded-2xl sm:p-5">
                <div className="skeleton h-4 w-4/5" />
                <div className="skeleton h-4 w-full" />
                <div className="skeleton h-4 w-5/6" />
                <div className="skeleton h-4 w-2/3" />
                <p className="mono pt-2 text-center text-xs font-semibold text-[var(--accent)]">
                  Memoles ({isPolishing}) via Gemini…
                </p>
              </div>
            )}
            <textarea
              id="editor-main-content"
              value={content}
              maxLength={20000}
              onChange={(e) => onChangeContent(e.target.value)}
              placeholder="Tulis atau edit draft artikelmu di sini…"
              className="editor min-h-[260px] w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 text-[var(--ink)] sm:min-h-[380px] sm:rounded-xl sm:p-4"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] sm:mt-2.5">
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              onClick={onCopyDraft}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:gap-1.5 sm:px-2.5 sm:text-xs"
            >
              <Copy size={12} /> Salin Draft
            </motion.button>
            <span className="mono text-[10px] sm:text-[11px]">
              Diperbarui real-time · {wordCount} kata
            </span>
          </div>

          <div className="mt-3 border-t border-[var(--line)] pt-3 sm:mt-4 sm:pt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)] sm:text-xs">
              <Sparkles size={13} /> Poles Draft (via Gemini)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {POLES_ACTIONS.map((action) => (
                <motion.button
                  whileTap={isFull ? { scale: 0.96 } : undefined}
                  type="button"
                  key={action}
                  disabled={isPolishing !== null || !content.trim()}
                  onClick={() => onPolish(action)}
                  className="min-h-[28px] rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-50 sm:px-2.5 sm:text-xs"
                >
                  {isPolishing === action ? `${action}…` : action}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-2.5">
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              disabled={isSaving}
              onClick={onSaveDraft}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-50 sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              <Save size={14} />
              {isSaving ? 'Menyimpan…' : 'Simpan Draft'}
            </motion.button>
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              onClick={onNextToJadwal}
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              Lanjut ke Jadwal →
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
