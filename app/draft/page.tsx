'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { DraftCard } from '@/components/DraftCard';
import { EmptyState } from '@/components/EmptyState';
import { useMotionSettings } from '@/components/MotionProvider';
import { deleteDraftOnServer, loadAllFromServer } from '@/lib/storage-client';
import { clearCachedUiPrefs, getDraftStatusBadge } from '@/lib/typography';
import { DraftRecord } from '@/lib/types';
import { copyTextToClipboard } from '@/lib/workspace-helpers';

const DRAFT_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'ready', label: 'Siap Publish' },
  { key: 'polish', label: 'Perlu Poles' },
  { key: 'low', label: 'Skor Rendah' },
  { key: 'draft', label: 'Draft' },
] as const;

function DraftListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isFull, isOff, spring } = useMotionSettings();
  const initialQuery = searchParams.get('q') || '';

  const { data: session, status } = useSession();
  const userId = session?.user?.id || '';

  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(message: string, tone: ToastNotice['tone'] = 'neutral') {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  useEffect(() => {
    if (status !== 'authenticated' || !userId) return;
    let active = true;
    setIsLoading(true);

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
        setDrafts(res.data.drafts);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [status, userId]);

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return drafts.filter((d) => {
      if (filter !== 'all' && getDraftStatusBadge(d).kind !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
      );
    });
  }, [drafts, filter, searchQuery]);

  async function handleDelete(id: string) {
    const ok = await deleteDraftOnServer(id);
    if (!ok) {
      showToast('Gagal menghapus draft dari server.', 'error');
      return;
    }
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast('Draft dihapus.', 'success');
  }

  return (
    <AppShell
      title="Draft Artikel"
      subtitle="Semua draft pribadi tersimpan di MySQL, siap dipoles atau dijadwalkan."
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Cari judul atau isi draft…"
      toast={toast}
    >
      <div className="no-scrollbar mb-3 flex gap-1 overflow-x-auto pb-1 sm:mb-4 sm:gap-1.5">
        {DRAFT_FILTERS.map((item) => (
          <button
            type="button"
            key={item.key}
            onClick={() => setFilter(item.key)}
            className={`relative min-h-[30px] shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold leading-tight transition-colors sm:px-3 sm:text-xs ${
              filter === item.key
                ? 'text-[var(--bg)]'
                : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {filter === item.key &&
              (isFull ? (
                <motion.span
                  layoutId="draft-filter-pill"
                  transition={spring}
                  className="absolute inset-0 rounded-lg bg-[var(--ink)]"
                />
              ) : (
                <span className="absolute inset-0 rounded-lg bg-[var(--ink)]" />
              ))}
            <span className="relative z-10">{item.label}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="skeleton h-52 w-full rounded-2xl" />
          <div className="skeleton h-52 w-full rounded-2xl" />
          <div className="skeleton h-52 w-full rounded-2xl" />
        </div>
      ) : filteredDrafts.length === 0 ? (
        <EmptyState
          title="Belum ada draft"
          description={
            searchQuery || filter !== 'all'
              ? 'Tidak ada draft pada filter atau pencarian ini.'
              : 'Buat draft pertamamu dari halaman Tulis atau dari ide yang sudah tersimpan.'
          }
          actionLabel="Buat Draft Pertama"
          actionHref="/tulis?new=1"
        />
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial>
            {filteredDrafts.map((draft, idx) => (
              <DraftCard
                key={draft.id}
                index={idx}
                draft={draft}
                onCopy={(d) => {
                  copyTextToClipboard(`${d.title}\n\n${d.content}`);
                  showToast('Draft tersalin ke clipboard.', 'success');
                }}
                onDelete={handleDelete}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </AppShell>
  );
}

export default function DraftPage() {
  return (
    <Suspense fallback={null}>
      <DraftListContent />
    </Suspense>
  );
}
