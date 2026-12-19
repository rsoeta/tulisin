'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, PanInfo, motion } from 'framer-motion';
import { ArrowLeft, Eye, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import { useTypography } from '@/hooks/useTypography';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_REGISTRY,
  TYPOGRAPHY_PRESETS,
  UserTypographySettings,
  ensureFontsLoaded,
  getFontCssFamily,
} from '@/lib/typography';
import { useMotionSettings } from './MotionProvider';

interface TypographySettingsProps {
  onNotify: (message: string, tone?: 'neutral' | 'error' | 'success') => void;
}

export function TypographySettings({ onNotify }: TypographySettingsProps) {
  const {
    settings,
    isSaving,
    applyLiveSettings,
    saveSettings,
    resetToDefault,
  } = useTypography();
  const { isFull, isOff, spring } = useMotionSettings();

  const [draft, setDraft] = useState<UserTypographySettings>(settings);
  const [activePresetId, setActivePresetId] = useState<string>('');
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  // Restore saved settings when leaving without saving
  useEffect(() => {
    return () => {
      applyLiveSettings(settings);
    };
  }, [applyLiveSettings, settings]);

  function updateDraft(patch: Partial<UserTypographySettings>, presetId = '') {
    const next = { ...draft, ...patch };
    setDraft(next);
    setActivePresetId(presetId);
    ensureFontsLoaded([
      next.displayFont,
      next.bodyFont,
      next.editorFont,
      next.monoFont,
      next.quoteFont,
    ]);
    applyLiveSettings(next);
  }

  function handleSelectPreset(presetId: string) {
    const preset = TYPOGRAPHY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateDraft(preset.values, preset.id);
    onNotify(
      `Preset "${preset.label}" diterapkan di preview. Klik Simpan untuk menyimpan.`
    );
  }

  async function handleSave() {
    const res = await saveSettings({
      displayFont: draft.displayFont,
      bodyFont: draft.bodyFont,
      editorFont: draft.editorFont,
      monoFont: draft.monoFont,
      quoteFont: draft.quoteFont,
      editorFontSize: draft.editorFontSize,
      bodyFontSize: draft.bodyFontSize,
      lineHeight: draft.lineHeight,
      displayItalic: draft.displayItalic,
    });
    if (res.ok) {
      onNotify('Setelan tipografi berhasil disimpan.', 'success');
    } else {
      onNotify(res.error || 'Gagal menyimpan tipografi.', 'error');
    }
  }

  async function handleReset() {
    setDraft({
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      theme: settings.theme,
      accentColor: settings.accentColor,
      motionLevel: settings.motionLevel,
    });
    setActivePresetId('default-tulisin');
    const res = await resetToDefault();
    if (res.ok) {
      onNotify('Tipografi dikembalikan ke setelan default.', 'success');
    } else {
      onNotify(res.error || 'Gagal mereset tipografi.', 'error');
    }
  }

  function handleSheetDragEnd(
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) {
    if (info.offset.y > 90 || info.velocity.y > 480) {
      setMobilePreviewOpen(false);
    }
  }

  const fontDropdowns: Array<{
    key: 'displayFont' | 'bodyFont' | 'editorFont' | 'monoFont' | 'quoteFont';
    id: string;
    label: string;
    hint: string;
  }> = [
    {
      key: 'displayFont',
      id: 'typo-display-font',
      label: 'Display / Judul',
      hint: 'Dipakai untuk heading halaman & judul draft',
    },
    {
      key: 'bodyFont',
      id: 'typo-body-font',
      label: 'Body / UI',
      hint: 'Dipakai untuk menu, deskripsi, dan antarmuka',
    },
    {
      key: 'editorFont',
      id: 'typo-editor-font',
      label: 'Editor Draft',
      hint: 'Dipakai di textarea Editor pada halaman Tulis',
    },
    {
      key: 'monoFont',
      id: 'typo-mono-font',
      label: 'Mono / Data Kecil',
      hint: 'Dipakai untuk jumlah kata, skor, tanggal, dan email',
    },
    {
      key: 'quoteFont',
      id: 'typo-quote-font',
      label: 'Kutipan',
      hint: 'Dipakai untuk kutipan editorial & halaman auth',
    },
  ];

  const previewCardContent = (
    <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5 sm:space-y-4 sm:rounded-2xl sm:p-5">
      <p
        className="text-[10px] uppercase tracking-wider text-[var(--muted)] sm:text-[11px]"
        style={{
          fontFamily: getFontCssFamily(
            draft.monoFont,
            "'IBM Plex Mono', monospace"
          ),
        }}
      >
        384 kata · Skor 88/100 · Gaya: Cerita Dialog
      </p>

      <h4
        className="text-lg font-semibold leading-tight text-[var(--ink)] sm:text-2xl"
        style={{
          fontFamily: getFontCssFamily(draft.displayFont, "'Fraunces', serif"),
          fontStyle: draft.displayItalic ? 'italic' : 'normal',
        }}
      >
        Kenapa Catatan Kecil Sering Jadi Tulisan Paling Jujur
      </h4>

      <p
        className="leading-relaxed text-[var(--muted)]"
        style={{
          fontFamily: getFontCssFamily(draft.bodyFont, "'Inter', sans-serif"),
          fontSize: `${draft.bodyFontSize}px`,
        }}
      >
        Contoh teks UI/Body: Setiap kali duduk di depan layar kosong,
        kebanyakan orang sibuk mencari kalimat pembuka yang terdengar pintar,
        padahal pembaca hanya mencari kejujuran.
      </p>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <p
          className="mb-1.5 text-[10px] uppercase tracking-wider text-[var(--muted)]"
          style={{
            fontFamily: getFontCssFamily(
              draft.monoFont,
              "'IBM Plex Mono', monospace"
            ),
          }}
        >
          Area Editor ({draft.editorFont})
        </p>
        <p
          className="text-[var(--ink)]"
          style={{
            fontFamily: getFontCssFamily(
              draft.editorFont,
              "'Newsreader', serif"
            ),
            fontSize: `${draft.editorFontSize}px`,
            lineHeight: draft.lineHeight,
          }}
        >
          Pagi tadi di warung kopi, seorang teman bercerita bagaimana satu
          postingan sederhana yang ia tulis sambil menunggu pesanan datang justru
          mengundang puluhan diskusi hangat. Bukan karena bahasanya tinggi, tapi
          karena pengalamannya nyata.
        </p>
      </div>

      <blockquote
        className="border-l-2 border-[var(--accent)] pl-3.5 text-lg italic text-[var(--ink)]"
        style={{
          fontFamily: getFontCssFamily(
            draft.quoteFont,
            "'Instrument Serif', serif"
          ),
        }}
      >
        “Menulis yang baik dimulai dari keberanian menyebut hal sederhana dengan
        apa adanya.”
      </blockquote>
    </div>
  );

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* 1. Preset Cepat */}
      <section className="noria-card p-3 sm:p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ink)] sm:gap-2 sm:text-[15px]">
              <Sparkles size={15} className="text-[var(--accent)]" />
              Preset Cepat Tipografi
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
              Klik sekali untuk menerapkan pasangan font + ukuran + ritme baris.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] sm:gap-1.5 sm:px-2.5 sm:text-xs xl:hidden"
          >
            <Eye size={12} /> Buka Preview Live
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:mt-3.5 sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-3">
          {TYPOGRAPHY_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <motion.button
                whileTap={isFull ? { scale: 0.96 } : undefined}
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`flex min-h-[54px] flex-col items-start justify-between rounded-lg border p-2.5 text-left transition-all sm:min-h-[62px] sm:rounded-xl sm:p-3 ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                }`}
              >
                <span className="text-xs font-semibold">{preset.label}</span>
                <span className="mt-1 text-[11px] leading-snug text-[var(--muted)]">
                  {preset.description}
                </span>
                <span className="mono mt-2 text-[10px] text-[var(--muted)]">
                  {preset.values.displayFont} / {preset.values.editorFont}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 2. Custom Manual + 3. Preview Live */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-12">
        <section className="noria-card space-y-3 p-3 sm:space-y-3.5 sm:p-4 lg:p-5 xl:col-span-6">
          <h3 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
            Kustomisasi Manual
          </h3>

          <div className="space-y-2.5 sm:space-y-3">
            {fontDropdowns.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={field.id}
                  className="block text-xs font-semibold text-[var(--ink)]"
                >
                  {field.label}
                </label>
                <p className="text-[10px] text-[var(--muted)] sm:text-[11px]">{field.hint}</p>
                <select
                  id={field.id}
                  value={draft[field.key]}
                  onChange={(e) =>
                    updateDraft({ [field.key]: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                >
                  {FONT_REGISTRY.map((font) => (
                    <option key={font.name} value={font.name}>
                      {font.name} — {font.note}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="space-y-4 border-t border-[var(--line)] pt-4">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="slider-editor-size"
                  className="font-semibold text-[var(--ink)]"
                >
                  Ukuran Font Editor
                </label>
                <span className="mono font-semibold text-[var(--accent)]">
                  {draft.editorFontSize}px
                </span>
              </div>
              <input
                id="slider-editor-size"
                type="range"
                min={14}
                max={22}
                step={1}
                value={draft.editorFontSize}
                onChange={(e) =>
                  updateDraft({ editorFontSize: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="slider-body-size"
                  className="font-semibold text-[var(--ink)]"
                >
                  Ukuran Font Body / UI
                </label>
                <span className="mono font-semibold text-[var(--accent)]">
                  {draft.bodyFontSize}px
                </span>
              </div>
              <input
                id="slider-body-size"
                type="range"
                min={13}
                max={16}
                step={1}
                value={draft.bodyFontSize}
                onChange={(e) =>
                  updateDraft({ bodyFontSize: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="slider-line-height"
                  className="font-semibold text-[var(--ink)]"
                >
                  Line Height Editor
                </label>
                <span className="mono font-semibold text-[var(--accent)]">
                  {draft.lineHeight.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-line-height"
                type="range"
                min={1.4}
                max={2.0}
                step={0.05}
                value={draft.lineHeight}
                onChange={(e) =>
                  updateDraft({ lineHeight: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[var(--accent)]"
              />
            </div>

            <label
              htmlFor="toggle-display-italic"
              className="flex min-h-[36px] items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] sm:rounded-xl sm:px-3 sm:py-2"
            >
              <span>Judul pakai Italic untuk aksen</span>
              <input
                id="toggle-display-italic"
                type="checkbox"
                checked={draft.displayItalic}
                onChange={(e) =>
                  updateDraft({ displayItalic: e.target.checked })
                }
                className="h-5 w-9 accent-[var(--accent)]"
              />
            </label>
          </div>
        </section>

        {/* Live Preview Panel */}
        <section className="noria-card flex flex-col justify-between p-3 sm:p-4 lg:p-5 xl:col-span-6">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2 sm:mb-3.5 sm:pb-2.5">
              <h3 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                Preview Live
              </h3>
              <span
                className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--muted)] sm:px-2.5 sm:text-[11px]"
                style={{
                  fontFamily: getFontCssFamily(
                    draft.monoFont,
                    "'IBM Plex Mono', monospace"
                  ),
                }}
              >
                REALTIME · {draft.editorFontSize}px /{' '}
                {draft.lineHeight.toFixed(2)}
              </span>
            </div>

            {previewCardContent}
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-[var(--line)] pt-3 sm:mt-4 sm:flex-row sm:flex-wrap sm:pt-3.5">
            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              <Save size={14} />
              {isSaving ? 'Menyimpan…' : 'Simpan Pengaturan'}
            </motion.button>

            <motion.button
              whileTap={isFull ? { scale: 0.96 } : undefined}
              type="button"
              disabled={isSaving}
              onClick={handleReset}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-60 sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              <RotateCcw size={13} /> Reset ke Default
            </motion.button>

            <Link
              href="/tulis"
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              <ArrowLeft size={13} /> Kembali ke Tulis
            </Link>
          </div>
        </section>
      </div>

      {/* Mobile Bottom Sheet Preview with Swipe-Down */}
      <AnimatePresence>
        {mobilePreviewOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center xl:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: isOff ? 0 : 0.2 }}
              onClick={() => setMobilePreviewOpen(false)}
              className="fixed inset-0 bg-black/[0.32] backdrop-blur-[4px]"
              aria-hidden="true"
            />
            <motion.div
              drag={isFull ? 'y' : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.25 }}
              onDragEnd={isFull ? handleSheetDragEnd : undefined}
              initial={isOff ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={isOff ? undefined : { y: '100%' }}
              transition={isFull ? spring : { duration: isOff ? 0 : 0.15 }}
              className="ios-glass relative z-10 max-h-[86dvh] w-full max-w-[540px] overflow-y-auto rounded-t-2xl border border-[var(--line)] p-3.5 shadow-2xl sm:p-5"
            >
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--line-strong)]" />
              <div className="mb-2.5 flex items-center justify-between border-b border-[var(--line)] pb-2 sm:mb-3 sm:pb-2.5">
                <h3 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                  Preview Live Tipografi
                </h3>
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(false)}
                  aria-label="Tutup preview"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] sm:h-8 sm:w-8"
                >
                  <X size={15} />
                </button>
              </div>
              {previewCardContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
