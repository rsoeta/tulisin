'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarClock,
  FileText,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { DraftCard } from '@/components/DraftCard';
import { EmptyState } from '@/components/EmptyState';
import { useMotionSettings } from '@/components/MotionProvider';
import { PageTransition } from '@/components/PageTransition';
import { StatCard } from '@/components/StatCard';
import { DEFAULT_IDEAS } from '@/lib/defaults';
import {
  deleteDraftOnServer,
  loadAllFromServer,
  saveEntityToServer,
} from '@/lib/storage-client';
import { clearCachedUiPrefs } from '@/lib/typography';
import { DraftRecord, IdeaRecord } from '@/lib/types';
import {
  copyTextToClipboard,
  mergeIdeasWithDefaults,
} from '@/lib/workspace-helpers';

export default function OverviewPage() {
  const { data: session, status } = useSession();
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const userId = session?.user?.id || '';

  const [ideas, setIdeas] = useState<IdeaRecord[]>(DEFAULT_IDEAS);
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSavingIdea, setIsSavingIdea] = useState(false);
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
    if (status !== 'authenticated' || !userId) {
      setIdeas(DEFAULT_IDEAS);
      setDrafts([]);
      return;
    }

    let active = true;
    setIsLoadingData(true);

    loadAllFromServer()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          if (res.status === 403) {
            clearCachedUiPrefs();
            signOut({ callbackUrl: '/login?error=AccessDenied' });
          }
          return;
        }
        setIdeas(mergeIdeasWithDefaults(res.data.ideas));
        setDrafts(res.data.drafts);
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [status, userId]);

  const stats = useMemo(() => {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const draftsThisWeek = drafts.filter((d) => {
      const ts = d.createdAt ? new Date(d.createdAt).getTime() : Date.now();
      return Number.isFinite(ts) && ts >= oneWeekAgo;
    }).length;

    const scoredDrafts = drafts.filter(
      (d) => typeof d.scoreData?.skor?.total === 'number'
    );
    const avgScore =
      scoredDrafts.length > 0
        ? Math.round(
            scoredDrafts.reduce(
              (acc, d) => acc + (d.scoreData?.skor?.total || 0),
              0
            ) / scoredDrafts.length
          )
        : 0;

    return {
      totalIdeas: ideas.length,
      totalDrafts: drafts.length,
      draftsThisWeek,
      avgScore,
    };
  }, [drafts, ideas]);

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return drafts;
    return drafts.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
    );
  }, [drafts, searchQuery]);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [ideas, searchQuery]);

  async function handleQuickCapture(e: React.FormEvent) {
    e.preventDefault();
    if (!quickTitle.trim() || isSavingIdea) return;
    setIsSavingIdea(true);

    const newIdea: IdeaRecord = {
      id: `idea-${Date.now()}`,
      title: quickTitle.trim(),
      tags: [],
      status: 'Ide',
      score: null,
      badge: null,
      tone: 50,
      answers: { q1: '', q2: '', q3: '' },
      generatedStyle: null,
    };

    setIdeas((prev) => [newIdea, ...prev]);
    setQuickTitle('');

    try {
      const saved = await saveEntityToServer<IdeaRecord>('idea', {
        id: newIdea.id,
        title: newIdea.title,
        tags: [],
        status: 'Ide',
        tone: 50,
        answers: newIdea.answers,
      });
      if (saved.success && saved.data) {
        setIdeas((prev) =>
          prev.map((it) => (it.id === newIdea.id ? saved.data! : it))
        );
        showToast('Ide baru tersimpan ke MySQL.', 'success');
      } else {
        showToast('Gagal simpan ke server, disimpan sementara di browser.', 'error');
      }
    } finally {
      setIsSavingIdea(false);
    }
  }

  async function handleDeleteDraft(id: string) {
    const ok = await deleteDraftOnServer(id);
    if (!ok) {
      showToast('Gagal menghapus draft.', 'error');
      return;
    }
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast('Draft dihapus.', 'success');
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] px-4">
        <p className="mono text-xs text-[var(--muted)]">Memuat sesi Tulisin…</p>
      </div>
    );
  }

  if (status !== 'authenticated' || !session?.user) {
    return (
      <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)]">
        <header className="mx-auto flex max-w-[1040px] items-center justify-between px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <span className="font-display flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-bold text-[var(--accent-fg)] sm:h-8 sm:w-8 sm:rounded-xl sm:text-base">
              T
            </span>
            <span className="font-display text-base font-semibold sm:text-lg">Tulisin</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:min-h-[34px] sm:rounded-xl sm:px-3.5 sm:py-1.5 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[32px] items-center rounded-lg bg-[var(--accent)] px-3 py-1 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:min-h-[34px] sm:rounded-xl sm:px-3.5 sm:py-1.5 sm:text-sm"
            >
              Daftar
            </Link>
          </div>
        </header>

        <PageTransition>
          <main className="mx-auto grid max-w-[1040px] grid-cols-1 gap-4 px-3 pb-10 pt-4 sm:gap-6 sm:px-6 sm:pb-12 sm:pt-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="mono text-[10px] font-semibold uppercase tracking-widest text-[var(--accent)] sm:text-xs">
                STUDIO ARTIKEL FACEBOOK
              </p>
              <h1 className="font-display mt-2 text-[22px] font-semibold leading-[1.14] text-[var(--ink)] sm:mt-2.5 sm:text-[34px]">
                Ide mentah, jadi tulisan yang dibaca.
              </h1>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[var(--muted)] sm:mt-3 sm:text-[15px]">
                Ubah satu kalimat ide menjadi draft artikel Facebook 300–500 kata
                dengan Gemini, panel skor 6 metrik, cek nada aman, repurpose ke
                Threads/WhatsApp/Instagram, dan tipografi kustom per akun.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 sm:mt-5 sm:gap-2.5">
                <Link
                  href="/login"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:gap-2 sm:rounded-xl sm:px-4 sm:text-sm"
                >
                  <span>Masuk ke Workspace</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:rounded-xl sm:px-4 sm:text-sm"
                >
                  Daftar Akun Baru
                </Link>
              </div>
            </div>

            <div className="noria-card p-3.5 sm:p-5 lg:col-span-5">
              <p className="mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] sm:text-[11px]">
                PRINSIP PENULISAN
              </p>
              <blockquote className="quote mt-2 text-base leading-snug text-[var(--ink)] sm:mt-3 sm:text-xl">
                “Tulisan yang paling sering dibaca bukan yang paling rumit
                kalimatnya, melainkan yang terasa ditulis untuk satu orang.”
              </blockquote>
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[var(--line)] pt-3 sm:mt-4 sm:gap-3 sm:pt-4">
                <div>
                  <p className="mono text-[10px] text-[var(--muted)] sm:text-[11px]">TARGET KATA</p>
                  <p className="font-display mt-0.5 text-base font-semibold sm:text-lg">300–500</p>
                </div>
                <div>
                  <p className="mono text-[10px] text-[var(--muted)] sm:text-[11px]">PENYIMPANAN</p>
                  <p className="font-display mt-0.5 text-base font-semibold sm:text-lg">Per Akun</p>
                </div>
              </div>
            </div>
          </main>
        </PageTransition>
      </div>
    );
  }

  return (
    <AppShell
      title="Overview"
      subtitle="Ringkasan ide, draft terbaru, dan performa skor tulisanmu."
      enableLargeTitle
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      toast={toast}
    >
      {/* 4 Summary Cards */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          index={0}
          label="Total Ide"
          value={stats.totalIdeas}
          hint="Bank ide aktif"
          Icon={Lightbulb}
        />
        <StatCard
          index={1}
          label="Total Draft"
          value={stats.totalDrafts}
          hint="Tersimpan di MySQL"
          Icon={FileText}
        />
        <StatCard
          index={2}
          label="Draft Minggu Ini"
          value={stats.draftsThisWeek}
          hint="7 hari terakhir"
          Icon={CalendarClock}
        />
        <StatCard
          index={3}
          label="Rata-rata Skor"
          value={stats.avgScore ? `${stats.avgScore}/100` : '—'}
          hint="Kualitas struktur"
          Icon={Award}
        />
      </section>

      {/* 2 Columns Below: Left = Draft Terakhir, Right = Ide Terbaru + Quick Draft */}
      <section className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-12">
        {/* Left: Draft Terakhir */}
        <div className="space-y-2.5 sm:space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
              Draft Terakhir
            </h2>
            <Link
              href="/draft"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Lihat semua →
            </Link>
          </div>

          {isLoadingData ? (
            <div className="space-y-3">
              <div className="skeleton h-44 w-full rounded-2xl" />
              <div className="skeleton h-44 w-full rounded-2xl" />
            </div>
          ) : filteredDrafts.length === 0 ? (
            <EmptyState
              title="Belum ada draft"
              description={
                searchQuery
                  ? 'Tidak ada draft yang cocok dengan kata kunci pencarianmu.'
                  : 'Kamu belum punya draft tersimpan. Pilih ide di sebelah kanan atau mulai draft baru.'
              }
              actionLabel="Buat Draft Pertama"
              actionHref="/tulis?new=1"
            />
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial>
                {filteredDrafts.slice(0, 4).map((draft, idx) => (
                  <DraftCard
                    key={draft.id}
                    index={idx}
                    draft={draft}
                    onCopy={(d) => {
                      copyTextToClipboard(`${d.title}\n\n${d.content}`);
                      showToast('Draft tersalin ke clipboard.', 'success');
                    }}
                    onDelete={handleDeleteDraft}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right: Ide Terbaru + Quick Create */}
        <div className="space-y-2.5 sm:space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
              Ide Terbaru
            </h2>
            <Link
              href="/ide"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Kelola ide →
            </Link>
          </div>

          <form onSubmit={handleQuickCapture} className="noria-card p-3 sm:p-4">
            <label
              htmlFor="overview-quick-idea"
              className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink)] sm:text-xs"
            >
              <Sparkles size={13} className="text-[var(--accent)]" />
              Catat Ide Cepat
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="overview-quick-idea"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Satu kalimat ide untuk artikel…"
                maxLength={200}
                className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />
              <motion.button
                whileTap={isFull ? { scale: 0.96 } : undefined}
                type="submit"
                disabled={isSavingIdea || !quickTitle.trim()}
                className="min-h-[36px] shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 sm:rounded-xl sm:px-3.5 sm:text-sm"
              >
                {isSavingIdea ? 'Menyimpan…' : 'Simpan'}
              </motion.button>
            </div>
          </form>

          <div className="space-y-2.5">
            <AnimatePresence initial>
              {filteredIdeas.slice(0, 5).map((idea, idx) => (
                <motion.article
                  key={idea.id}
                  initial={
                    isOff
                      ? false
                      : isFull
                        ? { opacity: 0, y: 10 }
                        : { opacity: 0 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={isOff ? undefined : { opacity: 0, scale: 0.97 }}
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
                  className="noria-card noria-card-hover flex items-center justify-between gap-2.5 p-3 sm:gap-3 sm:p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="mono rounded-md border border-[var(--line)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)] sm:px-2">
                        {idea.status}
                      </span>
                      {typeof idea.score === 'number' && (
                        <span className="mono text-[10px] font-semibold text-[var(--accent)] sm:text-[11px]">
                          Skor {idea.score}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-1 truncate text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                      {idea.title}
                    </h3>
                  </div>

                  <motion.div whileTap={isFull ? { scale: 0.96 } : undefined}>
                    <Link
                      href={`/tulis?ideaId=${encodeURIComponent(idea.id)}`}
                      className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:px-2.5 sm:text-xs"
                    >
                      <span>Buat Draft</span>
                      <ArrowRight size={12} />
                    </Link>
                  </motion.div>
                </motion.article>
              ))}
            </AnimatePresence>

            {filteredIdeas.length === 0 && (
              <div className="noria-card p-3 text-center text-xs text-[var(--muted)] sm:p-4">
                Tidak ada ide yang cocok dengan pencarianmu.
              </div>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
