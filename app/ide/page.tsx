'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { GaliIde } from '@/components/GaliIde';
import { DEFAULT_IDEAS } from '@/lib/defaults';
import { loadAllFromServer, saveEntityToServer } from '@/lib/storage-client';
import { clearCachedUiPrefs } from '@/lib/typography';
import {
  DraftRecord,
  DraftScoreMetadata,
  DraftStyleOption,
  IdeaRecord,
  RepurposeData,
  countWords,
} from '@/lib/types';
import {
  mergeIdeasWithDefaults,
  resolveGeminiErrorToast,
} from '@/lib/workspace-helpers';

export default function IdeSayaPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const userId = session?.user?.id || '';

  const [ideas, setIdeas] = useState<IdeaRecord[]>(DEFAULT_IDEAS);
  const [activeIdea, setActiveIdea] = useState<IdeaRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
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
    });

    return () => {
      active = false;
    };
  }, [status, userId]);

  const searchedIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [ideas, searchQuery]);

  async function handleQuickCapture(title: string) {
    const newIdea: IdeaRecord = {
      id: `idea-${Date.now()}`,
      title,
      tags: [],
      status: 'Ide',
      score: null,
      badge: null,
      tone: 50,
      answers: { q1: '', q2: '', q3: '' },
      generatedStyle: null,
    };
    setIdeas((prev) => [newIdea, ...prev]);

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
      showToast('Ide tersimpan ke MySQL.', 'success');
    } else {
      showToast('Gagal simpan ke server.', 'error');
    }
  }

  function handleUpdateIdeaLocal(ideaId: string, patch: Partial<IdeaRecord>) {
    setIdeas((prev) =>
      prev.map((it) => (it.id === ideaId ? { ...it, ...patch } : it))
    );
    setActiveIdea((prev) =>
      prev && prev.id === ideaId ? { ...prev, ...patch } : prev
    );
  }

  async function handleSaveIdea(idea: IdeaRecord) {
    const res = await saveEntityToServer<IdeaRecord>('idea', {
      id: idea.id,
      title: idea.title,
      tags: idea.tags,
      status: idea.status,
      score: idea.score,
      badge: idea.badge,
      tone: idea.tone,
      answers: idea.answers,
      generatedStyle: idea.generatedStyle,
    });
    if (res.success && res.data) {
      setIdeas((prev) =>
        prev.map((it) => (it.id === idea.id ? res.data! : it))
      );
      setActiveIdea(res.data);
      showToast('Perubahan ide tersimpan ke MySQL.', 'success');
    } else {
      showToast('Gagal menyimpan perubahan ide.', 'error');
    }
  }

  async function handleGenerateDraft(
    idea: IdeaRecord,
    chosenStyle: DraftStyleOption
  ) {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'draft',
          title: idea.title,
          style: chosenStyle,
          tone: idea.tone,
          answers: idea.answers,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data) {
        showToast(
          resolveGeminiErrorToast(
            res.status,
            json?.errorCode,
            json?.error || 'Gagal membuat draft.'
          ),
          'error',
          5000
        );
        return;
      }

      const generated = json.data as {
        draft: string;
        judul_alternatif: string[];
        hook: string;
        hashtag: string[];
        skor: DraftScoreMetadata['skor'];
        rem: DraftScoreMetadata['rem'];
        saran_gambar: DraftScoreMetadata['saran_gambar'];
        repurpose: RepurposeData;
        detectedStyle: string;
      };

      const draftId = `draft-${Date.now()}`;
      const scoreData: DraftScoreMetadata = {
        skor: generated.skor,
        rem: generated.rem,
        saran_gambar: generated.saran_gambar,
        judul_alternatif: generated.judul_alternatif,
        hook: generated.hook,
        hashtag: generated.hashtag,
      };
      const repurposeData: RepurposeData = {
        facebook: `${idea.title}\n\n${generated.draft}`,
        threads: generated.repurpose.threads,
        whatsapp: generated.repurpose.whatsapp,
        instagram: generated.repurpose.instagram,
      };

      const saveRes = await saveEntityToServer<DraftRecord>('draft', {
        id: draftId,
        ideaId: idea.id,
        title: idea.title,
        content: generated.draft,
        style: generated.detectedStyle,
        wordCount: countWords(generated.draft),
        scoreData,
        repurposeData,
      });

      await saveEntityToServer<IdeaRecord>('idea', {
        id: idea.id,
        title: idea.title,
        tags: idea.tags,
        status: 'Draft',
        score: generated.skor.total,
        badge: idea.badge,
        tone: idea.tone,
        answers: idea.answers,
        generatedStyle: generated.detectedStyle,
      });

      setActiveIdea(null);
      const targetId = saveRes.data?.id || draftId;
      router.push(`/tulis?draftId=${encodeURIComponent(targetId)}`);
    } catch {
      showToast('Mode offline: gagal membuat draft.', 'error');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <AppShell
      title="Ide Saya"
      subtitle="Simpan ide cepat, gali konteks cerita, lalu kirim ke Studio Tulis."
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Cari judul atau tag ide…"
      toast={toast}
    >
      <GaliIde
        ideas={searchedIdeas}
        activeIdea={activeIdea}
        isGenerating={isGenerating}
        onSelectIdea={setActiveIdea}
        onQuickCapture={handleQuickCapture}
        onUpdateIdea={handleUpdateIdeaLocal}
        onSaveIdea={handleSaveIdea}
        onGenerateDraft={handleGenerateDraft}
        onOpenInStudio={(idea) =>
          router.push(`/tulis?ideaId=${encodeURIComponent(idea.id)}`)
        }
      />
    </AppShell>
  );
}
