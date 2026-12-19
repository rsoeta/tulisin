'use client';

import React, { useState } from 'react';
import { AnimatePresence, PanInfo, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Flame,
  Plus,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  ALLOWED_STYLES,
  DraftStyleOption,
  IdeaRecord,
} from '@/lib/types';
import { useMotionSettings } from './MotionProvider';

interface GaliIdeProps {
  ideas: IdeaRecord[];
  activeIdea: IdeaRecord | null;
  isGenerating: boolean;
  mode?: 'full' | 'compact';
  onSelectIdea: (idea: IdeaRecord | null) => void;
  onQuickCapture: (title: string) => Promise<void>;
  onUpdateIdea: (ideaId: string, patch: Partial<IdeaRecord>) => void;
  onSaveIdea: (idea: IdeaRecord) => Promise<void>;
  onGenerateDraft: (
    idea: IdeaRecord,
    chosenStyle: DraftStyleOption
  ) => Promise<void>;
  onOpenInStudio?: (idea: IdeaRecord) => void;
}

const FILTERS = [
  'Semua',
  'Ide',
  'Digali',
  'Draft',
  'Siap Posting',
  'Sudah Posting',
] as const;

export function GaliIde({
  ideas,
  activeIdea,
  isGenerating,
  mode = 'full',
  onSelectIdea,
  onQuickCapture,
  onUpdateIdea,
  onSaveIdea,
  onGenerateDraft,
  onOpenInStudio,
}: GaliIdeProps) {
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const [quickTitle, setQuickTitle] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);
  const [filter, setFilter] = useState<string>('Semua');
  const [chosenStyle, setChosenStyle] = useState<DraftStyleOption>('Otomatis');

  const filteredIdeas =
    filter === 'Semua' ? ideas : ideas.filter((item) => item.status === filter);

  async function handleCaptureSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!quickTitle.trim() || isCapturing) return;
    setIsCapturing(true);
    try {
      await onQuickCapture(quickTitle.trim());
      setQuickTitle('');
    } finally {
      setIsCapturing(false);
    }
  }

  function handleSheetDragEnd(
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) {
    if (info.offset.y > 90 || info.velocity.y > 480) {
      onSelectIdea(null);
    }
  }

  if (mode === 'compact') {
    const workingIdea: IdeaRecord = activeIdea ?? {
      id: `idea-${Date.now()}`,
      title: quickTitle.trim() || 'Refleksi Hari Ini',
      tags: [],
      status: 'Ide',
      score: null,
      badge: null,
      tone: 50,
      answers: { q1: '', q2: '', q3: '' },
      generatedStyle: null,
    };

    return (
      <section className="noria-card p-3 sm:p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5 sm:pb-3">
          <div>
            <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
              Gali Ide
            </h2>
            <p className="text-[11px] text-[var(--muted)] sm:text-xs">
              Pilih ide atau tulis cepat, lalu generate draft.
            </p>
          </div>
          <span className="mono rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--muted)] sm:px-2.5 sm:text-[11px]">
            {ideas.length} ide
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <label
            htmlFor="compact-idea-picker"
            className="block text-[11px] font-semibold text-[var(--muted)] sm:text-xs"
          >
            Pilih Ide Tersimpan
          </label>
          <div className="relative mt-1 sm:mt-1.5">
            <select
              id="compact-idea-picker"
              value={activeIdea?.id || ''}
              onChange={(e) => {
                const found =
                  ideas.find((it) => it.id === e.target.value) || null;
                onSelectIdea(found);
              }}
              className="h-9 w-full appearance-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 pr-8 text-[13px] font-medium text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:pr-9 sm:text-sm"
            >
              <option value="">-- Tulis ide baru di bawah --</option>
              {ideas.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title.slice(0, 60)}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] sm:right-3"
            />
          </div>
        </div>

        {!activeIdea ? (
          <form onSubmit={handleCaptureSubmit} className="mt-3 sm:mt-4">
            <label
              htmlFor="compact-new-idea-title"
              className="block text-[11px] font-semibold text-[var(--muted)] sm:text-xs"
            >
              Judul Ide Baru
            </label>
            <div className="mt-1 flex gap-1.5 sm:mt-1.5 sm:gap-2">
              <input
                id="compact-new-idea-title"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Tulis ide dalam 1 kalimat…"
                maxLength={200}
                className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />
              <motion.button
                whileTap={isFull ? { scale: 0.96 } : undefined}
                type="submit"
                disabled={isCapturing || !quickTitle.trim()}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-50 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <Plus size={13} /> Simpan
              </motion.button>
            </div>
          </form>
        ) : (
          <div className="mt-3 sm:mt-4">
            <label
              htmlFor="compact-active-title"
              className="block text-[11px] font-semibold text-[var(--muted)] sm:text-xs"
            >
              Judul Ide Aktif
            </label>
            <input
              id="compact-active-title"
              value={activeIdea.title}
              maxLength={200}
              onChange={(e) =>
                onUpdateIdea(activeIdea.id, { title: e.target.value })
              }
              className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--ink)] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
            />
          </div>
        )}

        {activeIdea && (
          <div className="mt-4 space-y-3">
            {(
              [
                { k: 'q1', q: 'Apa yang bikin kamu kepikiran ini?' },
                { k: 'q2', q: 'Pengalaman apa yang jadi buktinya?' },
                { k: 'q3', q: 'Pesan apa yang mau pembaca bawa pulang?' },
              ] as const
            ).map((item) => (
              <label key={item.k} className="block">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  {item.q}
                </span>
                <textarea
                  value={activeIdea.answers[item.k] || ''}
                  onChange={(e) =>
                    onUpdateIdea(activeIdea.id, {
                      answers: {
                        ...activeIdea.answers,
                        [item.k]: e.target.value,
                      },
                    })
                  }
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink)] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                />
              </label>
            ))}
          </div>
        )}

        <div className="mt-3 sm:mt-4">
          <label
            htmlFor="compact-style-select"
            className="block text-[11px] font-semibold text-[var(--muted)] sm:text-xs"
          >
            Gaya Tulisan
          </label>
          <div className="relative mt-1 sm:mt-1.5">
            <select
              id="compact-style-select"
              value={chosenStyle}
              onChange={(e) =>
                setChosenStyle(e.target.value as DraftStyleOption)
              }
              className="h-9 w-full appearance-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 pr-8 text-[13px] font-medium text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:pr-9 sm:text-sm"
            >
              {ALLOWED_STYLES.map((st) => (
                <option key={st} value={st}>
                  {st === 'Otomatis' ? 'Otomatis (deteksi dari judul)' : st}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 sm:mt-4 sm:rounded-2xl sm:p-3.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="compact-tone-range"
              className="font-semibold text-[var(--ink)]"
            >
              Nada tulisan
            </label>
            <span className="mono font-semibold text-[var(--accent)]">
              {workingIdea.tone}% tajam
            </span>
          </div>
          <input
            id="compact-tone-range"
            type="range"
            min={0}
            max={100}
            value={workingIdea.tone}
            onChange={(e) => {
              if (activeIdea) {
                onUpdateIdea(activeIdea.id, { tone: Number(e.target.value) });
              }
            }}
            className="mt-2.5 w-full accent-[var(--accent)]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)]">
            <span>Lembut</span>
            <span>Tegas</span>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:mt-4">
          <motion.button
            whileTap={isFull ? { scale: 0.96 } : undefined}
            type="button"
            disabled={isGenerating}
            onClick={() => onGenerateDraft(workingIdea, chosenStyle)}
            className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-65 sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
          >
            {isGenerating ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>Menulis dengan Gemini…</span>
              </>
            ) : (
              <>
                <Flame size={15} />
                <span>Buat Draft dengan AI</span>
              </>
            )}
          </motion.button>

          {activeIdea && (
            <button
              type="button"
              onClick={() => onSaveIdea(activeIdea)}
              className="min-h-[32px] w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:min-h-[34px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
            >
              Simpan Perubahan Ide
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="noria-card p-3 sm:p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)] sm:gap-2 sm:text-sm">
              <Sparkles size={15} className="text-[var(--accent)]" />
              Quick Capture Ide
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
              Tangkap ide mentah sebelum hilang, lalu kembangkan menjadi draft.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleCaptureSubmit}
          className="mt-2.5 flex flex-col gap-2 sm:mt-3.5 sm:flex-row sm:gap-2.5"
        >
          <label htmlFor="quick-capture-input" className="sr-only">
            Tulis ide baru dalam satu kalimat
          </label>
          <input
            id="quick-capture-input"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Tulis ide dalam 1 kalimat…"
            maxLength={200}
            className="h-9 flex-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
          />
          <motion.button
            whileTap={isFull ? { scale: 0.96 } : undefined}
            type="submit"
            disabled={isCapturing || !quickTitle.trim()}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 sm:rounded-xl sm:px-3.5 sm:text-sm"
          >
            <Plus size={15} />
            {isCapturing ? 'Menyimpan…' : 'Simpan Cepat'}
          </motion.button>
        </form>
      </section>

      <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto pb-1 sm:mt-4 sm:gap-1.5">
        {FILTERS.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => setFilter(item)}
            className={`relative min-h-[30px] shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold leading-tight transition-colors sm:px-3 sm:text-xs ${
              filter === item
                ? 'text-[var(--bg)]'
                : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {filter === item &&
              (isFull ? (
                <motion.span
                  layoutId="ide-filter-pill"
                  transition={spring}
                  className="absolute inset-0 rounded-lg bg-[var(--ink)]"
                />
              ) : (
                <span className="absolute inset-0 rounded-lg bg-[var(--ink)]" />
              ))}
            <span className="relative z-10">{item}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:mt-4 sm:gap-4 md:grid-cols-2">
        <AnimatePresence initial>
          {filteredIdeas.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={
                isOff ? false : isFull ? { opacity: 0, y: 12 } : { opacity: 0 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={isOff ? undefined : { opacity: 0, scale: 0.96 }}
              transition={
                isOff
                  ? { duration: 0 }
                  : isFull
                    ? {
                        duration: 0.18,
                        delay: Math.min(idx, 3) * 0.02,
                        ease: iosEase,
                      }
                    : { duration: 0.15 }
              }
              className="noria-card noria-card-hover flex flex-col justify-between gap-2 p-3 sm:gap-3 sm:p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)] sm:px-2.5 sm:text-[11px]">
                    {item.status}
                  </span>
                  {typeof item.score === 'number' && (
                    <span className="mono inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-soft-ink)] sm:px-2.5 sm:text-xs">
                      <Star size={11} />
                      {item.score}
                    </span>
                  )}
                </div>

                <h3 className="font-display mt-1.5 text-[14px] font-semibold leading-snug text-[var(--ink)] sm:mt-2.5 sm:text-[15px] [overflow-wrap:anywhere]">
                  {item.title}
                </h3>

                {(item.tags.length > 0 || item.badge) && (
                  <div className="mt-2 flex flex-wrap gap-1 sm:mt-2.5 sm:gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="mono rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                    {item.badge && (
                      <span className="rounded-lg border border-[var(--status-polish-border)] bg-[var(--status-polish-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-polish-fg)]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2 sm:mt-2 sm:pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setChosenStyle('Otomatis');
                    onSelectIdea(item);
                  }}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:px-2.5 sm:text-xs"
                >
                  Gali Ide
                </button>

                {onOpenInStudio ? (
                  <motion.button
                    whileTap={isFull ? { scale: 0.96 } : undefined}
                    type="button"
                    onClick={() => onOpenInStudio(item)}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-lg bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:px-2.5 sm:text-xs"
                  >
                    <span>Buat Draft</span>
                    <ArrowRight size={12} />
                  </motion.button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setChosenStyle('Otomatis');
                      onSelectIdea(item);
                    }}
                    className="inline-flex min-h-[28px] items-center gap-1 text-[11px] font-semibold text-[var(--accent)] sm:text-xs"
                  >
                    <span>Buka detail</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </motion.article>
          ))}
        </AnimatePresence>

        {filteredIdeas.length === 0 && (
          <div className="noria-card col-span-full py-10 text-center text-sm text-[var(--muted)]">
            Belum ada ide pada filter ini.
          </div>
        )}
      </div>

      {/* iOS Bottom Sheet (Mobile) / Centered Glass Modal (Desktop) with Swipe-Down */}
      <AnimatePresence>
        {activeIdea && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: isOff ? 0 : 0.22 }}
              onClick={() => onSelectIdea(null)}
              className="fixed inset-0 bg-black/[0.32] backdrop-blur-[4px]"
              aria-hidden="true"
            />
            <motion.div
              drag={isFull ? 'y' : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.25 }}
              onDragEnd={isFull ? handleSheetDragEnd : undefined}
              initial={
                isOff
                  ? false
                  : isFull
                    ? { y: 48, opacity: 0, scale: 0.98 }
                    : { opacity: 0 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                isOff
                  ? undefined
                  : isFull
                    ? { y: 60, opacity: 0, scale: 0.98 }
                    : { opacity: 0 }
              }
              transition={isFull ? spring : { duration: isOff ? 0 : 0.15 }}
              className="ios-glass relative z-10 max-h-[90dvh] w-full max-w-[540px] overflow-y-auto rounded-t-2xl border border-[var(--line)] p-3.5 shadow-2xl sm:rounded-2xl sm:p-5"
            >
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--line-strong)] sm:hidden" />

              <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5 sm:gap-3 sm:pb-3">
                <button
                  type="button"
                  onClick={() => onSelectIdea(null)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] sm:px-2.5 sm:text-xs"
                >
                  <ArrowLeft size={13} /> Tutup
                </button>
                <button
                  type="button"
                  aria-label="Tutup modal"
                  onClick={() => onSelectIdea(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] sm:h-8 sm:w-8"
                >
                  <X size={15} />
                </button>
              </div>

              <h2 className="font-display mt-3 text-[15px] font-semibold text-[var(--ink)] sm:mt-3.5 sm:text-lg [overflow-wrap:anywhere]">
                {activeIdea.title}
              </h2>

              <label
                htmlFor="modal-idea-tags"
                className="mt-3 block text-[11px] font-semibold text-[var(--muted)] sm:mt-3.5 sm:text-xs"
              >
                Tag (pisahkan dengan koma)
              </label>
              <input
                id="modal-idea-tags"
                value={activeIdea.tags.join(', ')}
                onChange={(e) =>
                  onUpdateIdea(activeIdea.id, {
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <label
                htmlFor="modal-idea-status"
                className="mt-3 block text-[11px] font-semibold text-[var(--muted)] sm:mt-3.5 sm:text-xs"
              >
                Status
              </label>
              <div className="relative mt-1 sm:mt-1.5">
                <select
                  id="modal-idea-status"
                  value={activeIdea.status}
                  onChange={(e) =>
                    onUpdateIdea(activeIdea.id, { status: e.target.value })
                  }
                  className="h-9 w-full appearance-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 pr-8 text-[13px] font-semibold text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:pr-9 sm:text-sm"
                >
                  <option>Ide</option>
                  <option>Digali</option>
                  <option>Draft</option>
                  <option>Siap Posting</option>
                  <option>Sudah Posting</option>
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] sm:right-3"
                />
              </div>

              <button
                type="button"
                onClick={() => onSaveIdea(activeIdea)}
                className="mt-2.5 min-h-[34px] w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:mt-3 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
              >
                Simpan Perubahan Ide
              </button>

              <h3 className="font-display mt-3.5 text-[14px] font-semibold text-[var(--ink)] sm:mt-4 sm:text-[15px]">
                Gali Ide
              </h3>
              <div className="mt-2 space-y-2 sm:mt-2.5 sm:space-y-2.5">
                {(
                  [
                    { k: 'q1', q: 'Apa yang bikin kamu kepikiran ini?' },
                    { k: 'q2', q: 'Pengalaman apa yang jadi buktinya?' },
                    { k: 'q3', q: 'Pesan apa yang mau pembaca bawa pulang?' },
                  ] as const
                ).map((item) => (
                  <label key={item.k} className="block">
                    <span className="text-[11px] font-semibold text-[var(--ink)] sm:text-xs">
                      {item.q}
                    </span>
                    <textarea
                      value={activeIdea.answers[item.k] || ''}
                      onChange={(e) =>
                        onUpdateIdea(activeIdea.id, {
                          answers: {
                            ...activeIdea.answers,
                            [item.k]: e.target.value,
                          },
                        })
                      }
                      className="mt-1 min-h-[60px] w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink)] sm:min-h-[72px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                    />
                  </label>
                ))}
              </div>

              <label
                htmlFor="modal-style-select"
                className="mt-3 block text-[11px] font-semibold text-[var(--muted)] sm:mt-3.5 sm:text-xs"
              >
                Gaya Tulisan
              </label>
              <div className="relative mt-1 sm:mt-1.5">
                <select
                  id="modal-style-select"
                  value={chosenStyle}
                  onChange={(e) =>
                    setChosenStyle(e.target.value as DraftStyleOption)
                  }
                  className="h-9 w-full appearance-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 pr-8 text-[13px] font-semibold text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:pr-9 sm:text-sm"
                >
                  {ALLOWED_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st === 'Otomatis' ? 'Otomatis (deteksi dari judul)' : st}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] sm:right-3"
                />
              </div>

              <div className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-2.5 sm:mt-3.5 sm:rounded-xl sm:p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <label htmlFor="modal-tone-range">Nada tulisan</label>
                  <span className="mono text-[var(--accent)]">
                    {activeIdea.tone}% tajam
                  </span>
                </div>
                <input
                  id="modal-tone-range"
                  type="range"
                  min={0}
                  max={100}
                  value={activeIdea.tone}
                  onChange={(e) =>
                    onUpdateIdea(activeIdea.id, { tone: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[var(--accent)]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)]">
                  <span>Lembut</span>
                  <span>Tegas</span>
                </div>
              </div>

              <motion.button
                whileTap={isFull ? { scale: 0.96 } : undefined}
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateDraft(activeIdea, chosenStyle)}
                className="mt-3 flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-70 sm:mt-4 sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
              >
                {isGenerating ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Sedang menulis dengan Gemini…</span>
                  </>
                ) : (
                  <>
                    <Flame size={16} /> Buat Draft dengan AI
                  </>
                )}
              </motion.button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
