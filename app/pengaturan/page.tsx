'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Type,
  User,
} from 'lucide-react';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { useMotionSettings } from '@/components/MotionProvider';
import { TypographySettings } from '@/components/TypographySettings';
import { useTypography } from '@/hooks/useTypography';
import {
  ACCENT_OPTIONS,
  AccentColor,
  MotionLevel,
  clearCachedUiPrefs,
} from '@/lib/typography';

type SettingsTab = 'umum' | 'tipografi' | 'tampilan' | 'akun';

const TABS: Array<{
  key: SettingsTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { key: 'umum', label: 'Umum', Icon: Sliders },
  { key: 'tipografi', label: 'Tipografi', Icon: Type },
  { key: 'tampilan', label: 'Tampilan & Motion', Icon: Palette },
  { key: 'akun', label: 'Akun', Icon: User },
];

const MOTION_OPTIONS: Array<{
  id: MotionLevel;
  label: string;
  desc: string;
}> = [
  {
    id: 'full',
    label: 'Full Cinematic',
    desc: 'Transisi blur + slide + spring ala iOS, stagger kartu, dan judul collapse.',
  },
  {
    id: 'reduced',
    label: 'Reduced',
    desc: 'Hanya fade halus 150ms saat pindah halaman tanpa blur, stagger, atau parallax.',
  },
  {
    id: 'off',
    label: 'Off',
    desc: 'Matikan seluruh animasi dan transisi untuk respons instan.',
  },
];

export default function PengaturanPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { settings, meta, isSaving, saveSettings, applyLiveSettings } =
    useTypography();
  const { isFull, isOff, spring, iosEase } = useMotionSettings();

  const [activeTab, setActiveTab] = useState<SettingsTab>('tipografi');
  const [nameInput, setNameInput] = useState('');
  const [themeChoice, setThemeChoice] = useState(settings.theme);
  const [accentChoice, setAccentChoice] = useState<AccentColor>(
    settings.accentColor
  );
  const [motionChoice, setMotionChoice] = useState<MotionLevel>(
    settings.motionLevel
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(
    message: string,
    tone: ToastNotice['tone'] = 'neutral',
    duration = 3000
  ) {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), duration);
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  useEffect(() => {
    setNameInput(meta?.name || session?.user?.name || '');
  }, [meta?.name, session?.user?.name]);

  useEffect(() => {
    setThemeChoice(settings.theme);
    setAccentChoice(settings.accentColor);
    setMotionChoice(settings.motionLevel);
  }, [settings.accentColor, settings.motionLevel, settings.theme]);

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      showToast('Nama minimal 2 karakter.', 'error');
      return;
    }
    const res = await saveSettings({ userName: trimmed });
    if (res.ok) {
      showToast('Profil umum diperbarui.', 'success');
    } else {
      showToast(res.error || 'Gagal memperbarui nama.', 'error');
    }
  }

  async function handleSaveAppearance() {
    const res = await saveSettings({
      theme: themeChoice,
      accentColor: accentChoice,
      motionLevel: motionChoice,
    });
    if (res.ok) {
      showToast('Tampilan & level motion disimpan.', 'success');
    } else {
      showToast(res.error || 'Gagal menyimpan tampilan.', 'error');
    }
  }

  function handleLogout() {
    clearCachedUiPrefs();
    signOut({ callbackUrl: '/login' });
  }

  return (
    <AppShell
      title="Pengaturan"
      subtitle="Sesuaikan tipografi tulisan, warna glass, level motion iOS, dan akunmu."
      enableLargeTitle
      toast={toast}
    >
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Settings Left Sidebar / Mobile Horizontal Scroll Tabs */}
        <aside className="lg:col-span-3">
          <div className="noria-card p-1 sm:p-1.5">
            <nav
              aria-label="Tab pengaturan"
              className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col"
            >
              {TABS.map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`relative flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors sm:min-h-[36px] sm:gap-2 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs ${
                      active
                        ? 'text-[var(--accent-soft-ink)]'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {active &&
                      (isFull ? (
                        <motion.span
                          layoutId="settings-tab-pill"
                          transition={spring}
                          className="absolute inset-0 rounded-xl bg-[var(--accent-soft)]"
                        />
                      ) : (
                        <span className="absolute inset-0 rounded-xl bg-[var(--accent-soft)]" />
                      ))}
                    <t.Icon size={16} className="relative z-10" />
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Right Tab Content with Crossfade */}
        <div className="min-w-0 lg:col-span-9">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={isOff ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isOff ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: isOff ? 0 : 0.18, ease: iosEase }}
            >
              {activeTab === 'tipografi' && (
                <TypographySettings onNotify={showToast} />
              )}

              {activeTab === 'umum' && (
                <section className="noria-card max-w-2xl p-3 sm:p-4 lg:p-5">
                  <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                    Informasi Umum
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
                    Profil pengguna dan status akses whitelist.
                  </p>

                  <form onSubmit={handleSaveGeneral} className="mt-3 space-y-3 sm:mt-4 sm:space-y-3.5">
                    <div>
                      <label
                        htmlFor="settings-user-name"
                        className="block text-xs font-semibold text-[var(--ink)]"
                      >
                        Nama Tampilan
                      </label>
                      <input
                        id="settings-user-name"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        maxLength={100}
                        className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[var(--ink)]">
                        Email Terdaftar
                      </span>
                      <p className="mono mt-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--muted)] sm:mt-1.5 sm:rounded-xl sm:px-3 sm:py-2">
                        {meta?.email || session?.user?.email || '—'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-2.5 sm:rounded-xl sm:p-3">
                      <div>
                        <p className="text-xs font-semibold text-[var(--ink)]">
                          Status Whitelist
                        </p>
                        <p className="text-[10px] text-[var(--muted)] sm:text-[11px]">
                          Dicek otomatis pada ALLOWED_EMAILS
                        </p>
                      </div>
                      <span className="rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-ready-fg)] sm:text-xs">
                        {meta?.isOwner ? 'Owner · Diizinkan' : 'Diizinkan'}
                      </span>
                    </div>

                    <motion.button
                      whileTap={isFull ? { scale: 0.96 } : undefined}
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:rounded-xl sm:px-3.5 sm:text-sm"
                    >
                      {isSaving ? 'Menyimpan…' : 'Simpan Nama'}
                    </motion.button>
                  </form>
                </section>
              )}

              {activeTab === 'tampilan' && (
                <section className="noria-card max-w-2xl p-3 sm:p-4 lg:p-5">
                  <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                    Tampilan &amp; Motion
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
                    Pilih mode terang/gelap, warna aksen utama, dan tingkat
                    animasi cinematic iOS per akun.
                  </p>

                  <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink)]">
                        Mode Warna
                      </p>
                      <div className="mt-1.5 grid grid-cols-2 gap-2 sm:mt-2 sm:gap-2.5">
                        <motion.button
                          whileTap={isFull ? { scale: 0.97 } : undefined}
                          type="button"
                          onClick={() => {
                            setThemeChoice('light');
                            applyLiveSettings({
                              ...settings,
                              theme: 'light',
                              accentColor: accentChoice,
                              motionLevel: motionChoice,
                            });
                          }}
                          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold sm:min-h-[38px] sm:gap-2 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs ${
                            themeChoice === 'light'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                              : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                          }`}
                        >
                          <Sun size={14} /> Light (#F7F7F5)
                        </motion.button>
                        <motion.button
                          whileTap={isFull ? { scale: 0.97 } : undefined}
                          type="button"
                          onClick={() => {
                            setThemeChoice('dark');
                            applyLiveSettings({
                              ...settings,
                              theme: 'dark',
                              accentColor: accentChoice,
                              motionLevel: motionChoice,
                            });
                          }}
                          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold sm:min-h-[38px] sm:gap-2 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs ${
                            themeChoice === 'dark'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                              : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                          }`}
                        >
                          <Moon size={14} /> Dark (#121210)
                        </motion.button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[var(--ink)]">
                        Warna Aksen Tombol Utama
                      </p>
                      <div className="mt-1.5 grid grid-cols-2 gap-2 sm:mt-2 sm:grid-cols-4 sm:gap-2.5">
                        {ACCENT_OPTIONS.map((opt) => (
                          <motion.button
                            whileTap={isFull ? { scale: 0.97 } : undefined}
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setAccentChoice(opt.id);
                              applyLiveSettings({
                                ...settings,
                                theme: themeChoice,
                                accentColor: opt.id,
                                motionLevel: motionChoice,
                              });
                            }}
                            className={`flex min-h-[36px] items-center gap-2 rounded-lg border px-2.5 py-1 text-[11px] font-semibold sm:min-h-[38px] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs ${
                              accentChoice === opt.id
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                                : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            <span className="truncate">{opt.label}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <Sparkles size={14} className="text-[var(--accent)]" />
                        Level Motion Cinematic iOS
                      </p>
                      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {MOTION_OPTIONS.map((m) => (
                          <motion.button
                            whileTap={isFull ? { scale: 0.97 } : undefined}
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setMotionChoice(m.id);
                              applyLiveSettings({
                                ...settings,
                                theme: themeChoice,
                                accentColor: accentChoice,
                                motionLevel: m.id,
                              });
                            }}
                            className={`flex flex-col items-start rounded-lg border p-2.5 text-left sm:rounded-2xl sm:p-3.5 ${
                              motionChoice === m.id
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                                : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                            }`}
                          >
                            <span className="text-xs font-semibold">
                              {m.label}
                            </span>
                            <span className="mt-1 text-[11px] leading-snug text-[var(--muted)]">
                              {m.desc}
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    <motion.button
                      whileTap={isFull ? { scale: 0.96 } : undefined}
                      type="button"
                      disabled={isSaving}
                      onClick={handleSaveAppearance}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:rounded-xl sm:px-3.5 sm:text-sm"
                    >
                      {isSaving ? 'Menyimpan…' : 'Simpan Tampilan & Motion'}
                    </motion.button>
                  </div>
                </section>
              )}

              {activeTab === 'akun' && (
                <section className="noria-card max-w-2xl space-y-3 p-3 sm:space-y-4 sm:p-4 lg:p-5">
                  <div>
                    <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                      Akun &amp; Sesi
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[var(--muted)] sm:text-xs">
                      Informasi autentikasi dan pengelolaan sesi login.
                    </p>
                  </div>

                  <div className="space-y-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 sm:space-y-2.5 sm:rounded-xl sm:p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--muted)]">
                        Metode Login Aktif
                      </span>
                      <div className="mono flex flex-wrap gap-1.5">
                        {(meta?.providers || ['session']).map((p) => (
                          <span
                            key={p}
                            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)]"
                          >
                            {p === 'google'
                              ? 'Google OAuth'
                              : 'Email & Password'}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--muted)]">Email</span>
                      <span className="mono font-medium text-[var(--ink)]">
                        {meta?.email || session?.user?.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:gap-2.5">
                    {meta?.isOwner && (
                      <Link
                        href="/admin/whitelist"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
                      >
                        <ShieldCheck size={14} /> Kelola Whitelist Admin
                      </Link>
                    )}

                    <motion.button
                      whileTap={isFull ? { scale: 0.96 } : undefined}
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--status-low-fg)] sm:gap-2 sm:rounded-xl sm:px-3.5 sm:text-sm"
                    >
                      <LogOut size={14} /> Keluar dari Akun
                    </motion.button>
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </AppShell>
  );
}
