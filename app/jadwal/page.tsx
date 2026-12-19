'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { ArsipView, JadwalView } from '@/components/JadwalArsip';
import { DEFAULT_IDEAS, DEFAULT_RESULTS } from '@/lib/defaults';
import { loadAllFromServer, saveEntityToServer } from '@/lib/storage-client';
import { clearCachedUiPrefs } from '@/lib/typography';
import { DraftRecord, IdeaRecord, ResultRecord } from '@/lib/types';
import {
  copyTextToClipboard,
  mergeIdeasWithDefaults,
} from '@/lib/workspace-helpers';

function JadwalArsipContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedDraftId = searchParams.get('draftId') || '';

  const { data: session, status } = useSession();
  const userId = session?.user?.id || '';

  const [ideas, setIdeas] = useState<IdeaRecord[]>(DEFAULT_IDEAS);
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState('');
  const [results, setResults] = useState<ResultRecord[]>(DEFAULT_RESULTS);
  const [markedPosted, setMarkedPosted] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(message: string, tone: ToastNotice['tone'] = 'neutral') {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  useEffect(() => {
    if (status !== 'authenticated' || !userId) return;
    let active = true;

    loadAllFromServer().then((res) => {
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
      if (res.data.results.length > 0) {
        setResults(res.data.results);
      }

      if (requestedDraftId) {
        const found = res.data.drafts.find((d) => d.id === requestedDraftId);
        if (found) {
          setSelectedDraftId(found.id);
          return;
        }
      }
      if (res.data.drafts.length > 0) {
        setSelectedDraftId(res.data.drafts[0].id);
      }
    });

    return () => {
      active = false;
    };
  }, [requestedDraftId, status, userId]);

  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === selectedDraftId) || drafts[0] || null,
    [drafts, selectedDraftId]
  );

  const avgScore = useMemo(() => {
    const scored = drafts.filter(
      (d) => typeof d.scoreData?.skor?.total === 'number'
    );
    if (scored.length === 0) return 0;
    return Math.round(
      scored.reduce((acc, d) => acc + (d.scoreData?.skor?.total || 0), 0) /
        scored.length
    );
  }, [drafts]);

  async function handleSaveResult(item: {
    link: string;
    likes: number;
    comments: number;
    note: string;
  }) {
    const id = `res-${Date.now()}`;
    const localItem: ResultRecord = { id, ...item };
    setResults((prev) => [localItem, ...prev]);

    const saved = await saveEntityToServer<ResultRecord>('result', {
      id,
      ...item,
    });
    if (saved.success && saved.data) {
      setResults((prev) => prev.map((r) => (r.id === id ? saved.data! : r)));
      showToast('Hasil posting tersimpan ke MySQL.', 'success');
    } else {
      showToast('Gagal menyimpan ke server.', 'error');
    }
  }

  return (
    <AppShell
      title="Jadwal & Arsip"
      subtitle="Atur waktu posting terbaik dan catat performa artikel yang sudah terbit."
      toast={toast}
    >
      {drafts.length > 0 && (
        <div className="noria-card mb-3 flex flex-col gap-1.5 p-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:p-4">
          <label
            htmlFor="jadwal-draft-picker"
            className="text-[11px] font-semibold text-[var(--muted)] sm:text-xs"
          >
            Draft yang dijadwalkan:
          </label>
          <select
            id="jadwal-draft-picker"
            value={activeDraft?.id || ''}
            onChange={(e) => {
              setSelectedDraftId(e.target.value);
              setMarkedPosted(false);
            }}
            className="h-9 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--ink)] sm:h-10 sm:w-[320px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
          >
            {drafts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <JadwalView
            title={activeDraft?.title || 'Belum ada draft'}
            content={activeDraft?.content || ''}
            isMarkedPosted={markedPosted}
            onCopyAndOpenFacebook={() => {
              if (!activeDraft) {
                showToast('Belum ada draft untuk disalin.', 'error');
                return;
              }
              copyTextToClipboard(`${activeDraft.title}\n\n${activeDraft.content}`);
              showToast('Draft tersalin, tempel di Facebook.', 'success');
              window.open('https://www.facebook.com/', '_blank', 'noopener');
            }}
            onMarkPosted={async () => {
              setMarkedPosted(true);
              if (activeDraft?.ideaId) {
                const targetIdea = ideas.find((i) => i.id === activeDraft.ideaId);
                if (targetIdea) {
                  await saveEntityToServer('idea', {
                    id: targetIdea.id,
                    title: targetIdea.title,
                    tags: targetIdea.tags,
                    status: 'Sudah Posting',
                    score: targetIdea.score,
                    badge: targetIdea.badge,
                    tone: targetIdea.tone,
                    answers: targetIdea.answers,
                    generatedStyle: targetIdea.generatedStyle,
                  });
                }
              }
              showToast('Ditandai sudah posting.', 'success');
            }}
          />
        </div>

        <div className="lg:col-span-6">
          <ArsipView
            ideas={ideas}
            results={results}
            avgScore={avgScore}
            onSaveResult={handleSaveResult}
          />
        </div>
      </div>
    </AppShell>
  );
}

export default function JadwalPage() {
  return (
    <Suspense fallback={null}>
      <JadwalArsipContent />
    </Suspense>
  );
}
