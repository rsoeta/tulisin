'use client';

import React, { useEffect } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import { Copy, ShieldAlert } from 'lucide-react';
import { DraftScoreMetadata } from '@/lib/types';
import { useMotionSettings } from './MotionProvider';

interface PanelSkorProps {
  scoreData: DraftScoreMetadata;
  onApplySafeSentence: () => void;
  onCopyText: (text: string, label: string) => void;
}

export function PanelSkor({
  scoreData,
  onApplySafeSentence,
  onCopyText,
}: PanelSkorProps) {
  const { skor, rem, saran_gambar } = scoreData;
  const { isFull, isOff, iosEase } = useMotionSettings();
  const totalValue = useMotionValue(skor.total);
  const totalRounded = useTransform(totalValue, (v) => Math.round(v));

  // Count-up via motion value: 0 React re-render per frame, 300ms only.
  useEffect(() => {
    const target = Math.max(0, Math.min(100, Math.round(skor.total)));
    if (!isFull) {
      totalValue.set(target);
      return;
    }
    const controls = animate(totalValue, target, {
      duration: 0.3,
      ease: iosEase as unknown as [number, number, number, number],
    });
    return () => controls.stop();
  }, [isFull, iosEase, skor.total, totalValue]);

  const metrics = [
    { label: 'Hook', value: skor.hook, desc: 'Kekuatan dua kalimat pembuka.' },
    {
      label: 'Kejelasan',
      value: skor.kejelasan,
      desc: 'Alur mudah diikuti tanpa istilah berat.',
    },
    {
      label: 'Panjang',
      value: skor.panjang,
      desc: 'Kesesuaian target 300-500 kata.',
    },
    {
      label: 'Cerita',
      value: skor.cerita,
      desc: 'Kedekatan cerita dan detail nyata.',
    },
    {
      label: 'CTA',
      value: skor.cta,
      desc: 'Pertanyaan penutup mengundang jawaban.',
    },
    {
      label: 'Potensi Komentar',
      value: skor.potensi_komentar,
      desc: 'Relevansi dengan pengalaman pembaca.',
    },
  ];

  const remTheme =
    rem.level === 'merah'
      ? {
          label: 'Merah',
          badge: 'Perlu direvisi',
          boxClass:
            'border-[var(--status-low-border)] bg-[var(--status-low-bg)] text-[var(--status-low-fg)]',
        }
      : rem.level === 'kuning'
        ? {
            label: 'Kuning',
            badge: 'Berpotensi sensitif',
            boxClass:
              'border-[var(--status-polish-border)] bg-[var(--status-polish-bg)] text-[var(--status-polish-fg)]',
          }
        : {
            label: 'Hijau',
            badge: 'Aman',
            boxClass:
              'border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] text-[var(--status-ready-fg)]',
          };

  return (
    <div className="space-y-4">
      <section className="noria-card p-4 lg:p-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[var(--ink)]">
              Panel Skor
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Evaluasi kualitas draft saat ini
            </p>
          </div>
          <p className="font-display text-[26px] font-semibold leading-none text-[var(--ink)]">
            <motion.span>{totalRounded}</motion.span>
            <span className="mono text-xs font-normal text-[var(--muted)]">
              /100
            </span>
          </p>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <motion.div
            initial={isOff ? false : { scaleX: 0 }}
            animate={{ scaleX: Math.min(100, Math.max(0, skor.total)) / 100 }}
            transition={{ duration: isOff ? 0 : 0.28, ease: iosEase }}
            style={{ transformOrigin: 'left' }}
            className="h-full w-full rounded-full bg-[var(--accent)]"
          />
        </div>

        <div className="mt-4 space-y-3">
          {metrics.map((m, idx) => (
            <div key={m.label}>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">
                  {m.label}
                </span>
                <span className="mono font-semibold text-[var(--ink)]">
                  {m.value}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <motion.div
                  initial={isOff ? false : { scaleX: 0 }}
                  animate={{
                    scaleX: Math.min(100, Math.max(0, m.value)) / 100,
                  }}
                  transition={{
                    duration: isOff ? 0 : 0.28,
                    delay: 0,
                    ease: iosEase,
                  }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full rounded-full bg-[var(--accent)] opacity-80"
                />
              </div>
              <p className="mt-1 text-[11px] text-[var(--muted)]">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`rounded-2xl border p-4 ${remTheme.boxClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <ShieldAlert size={16} />
            <span>Rem · {remTheme.label}</span>
          </p>
          <span className="mono rounded-full border border-current/25 px-2.5 py-0.5 text-[11px] font-semibold">
            {remTheme.badge}
          </span>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed">
          {rem.pesan}
          {rem.level !== 'hijau' &&
          rem.kalimat_alternatif &&
          rem.kalimat_alternatif !== rem.kalimat_asli
            ? ` Saran alternatif: “${rem.kalimat_alternatif}”`
            : ''}
        </p>

        <motion.button
          whileTap={isFull ? { scale: 0.96 } : undefined}
          type="button"
          onClick={onApplySafeSentence}
          className="mt-3 min-h-[32px] rounded-lg bg-[var(--ink)] px-2.5 py-1 text-xs font-semibold leading-tight text-[var(--bg)] hover:opacity-90 sm:min-h-[28px]"
        >
          Pakai Kalimat Aman
        </motion.button>
      </section>

      <section className="noria-card p-4 lg:p-5">
        <h3 className="font-display text-[15px] font-semibold text-[var(--ink)]">
          Saran Gambar
        </h3>

        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
            <p className="mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Deskripsi Foto
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]">
              {saran_gambar.deskripsi_foto || 'Belum ada deskripsi foto.'}
            </p>
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              onClick={() =>
                onCopyText(
                  saran_gambar.deskripsi_foto,
                  'Deskripsi foto tersalin.'
                )
              }
              className="mt-2 inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:min-h-[28px]"
            >
              <Copy size={12} /> Salin
            </motion.button>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
            <p className="mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Prompt AI
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]">
              {saran_gambar.prompt_ai || 'Belum ada prompt gambar AI.'}
            </p>
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              onClick={() =>
                onCopyText(saran_gambar.prompt_ai, 'Prompt AI tersalin.')
              }
              className="mt-2 inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:min-h-[28px]"
            >
              <Copy size={12} /> Salin
            </motion.button>
          </div>
        </div>
      </section>
    </div>
  );
}
