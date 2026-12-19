'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell, ToastNotice } from '@/components/AppShell';
import { EditorDraft } from '@/components/EditorDraft';
import { EmptyState } from '@/components/EmptyState';
import { GaliIde } from '@/components/GaliIde';
import { useMotionSettings } from '@/components/MotionProvider';
import { PanelSkor } from '@/components/PanelSkor';
import { Repurpose } from '@/components/Repurpose';
import {
  DEFAULT_IDEAS,
  DEFAULT_REPURPOSE,
  DEFAULT_SCORE_DATA,
} from '@/lib/defaults';
import {
  deleteDraftOnServer,
  loadAllFromServer,
  saveEntityToServer,
} from '@/lib/storage-client';
import { clearCachedUiPrefs } from '@/lib/typography';
import {
  DraftRecord,
  DraftScoreMetadata,
  DraftStyleOption,
  IdeaRecord,
  PolesAction,
  RepurposeData,
  countWords,
} from '@/lib/types';
import {
  copyTextToClipboard,
  mergeIdeasWithDefaults,
  resolveGeminiErrorToast,
} from '@/lib/workspace-helpers';

type RightTab = 'skor' | 'repurpose';
type MobileStage = 'ide' | 'editor' | 'analisis';

function TulisStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const requestedDraftId = searchParams.get('draftId') || '';
  const requestedIdeaId = searchParams.get('ideaId') || '';
  const isNewMode = searchParams.get('new') === '1';

  const { data: session, status } = useSession();
  const userId = session?.user?.id || '';

  const [ideas, setIdeas] = useState<IdeaRecord[]>(DEFAULT_IDEAS);
  const [activeIdea, setActiveIdea] = useState<IdeaRecord | null>(
    DEFAULT_IDEAS[0]
  );

  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [activeDraftId, setActiveDraftId] = useState('');
  const [activeIdeaId, setActiveIdeaId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftStyle, setDraftStyle] = useState('');
  const [scoreData, setScoreData] =
    useState<DraftScoreMetadata>(DEFAULT_SCORE_DATA);
  const [repurposeData, setRepurposeData] =
    useState<RepurposeData>(DEFAULT_REPURPOSE);

  const [revealKey, setRevealKey] = useState(0);
  const [rightTab, setRightTab] = useState<RightTab>('skor');
  const [mobileStage, setMobileStage] = useState<MobileStage>('editor');
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPolishing, setIsPolishing] = useState<PolesAction | null>(null);
  const [isRepurposing, setIsRepurposing] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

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

  function applyDraftToEditor(draft: DraftRecord) {
    setActiveDraftId(draft.id);
    setActiveIdeaId(draft.ideaId);
    setDraftTitle(draft.title);
    setDraftContent(draft.content);
    setDraftStyle(draft.style || '');
    setScoreData(draft.scoreData ?? DEFAULT_SCORE_DATA);
    setRepurposeData(
      draft.repurposeData ?? {
        facebook: `${draft.title}\n\n${draft.content}`,
        threads: '',
        whatsapp: '',
        instagram: '',
      }
    );
  }

  function clearEditorForNewDraft() {
    setActiveDraftId('');
    setActiveIdeaId(null);
    setDraftTitle('');
    setDraftContent('');
    setDraftStyle('');
    setScoreData(DEFAULT_SCORE_DATA);
    setRepurposeData(DEFAULT_REPURPOSE);
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  useEffect(() => {
    if (status !== 'authenticated' || !userId) return;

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

        const mergedIdeas = mergeIdeasWithDefaults(res.data.ideas);
        setIdeas(mergedIdeas);
        setDrafts(res.data.drafts);

        if (requestedDraftId) {
          const target = res.data.drafts.find((d) => d.id === requestedDraftId);
          if (target) {
            applyDraftToEditor(target);
            const linkedIdea =
              mergedIdeas.find((it) => it.id === target.ideaId) || null;
            if (linkedIdea) setActiveIdea(linkedIdea);
            setMobileStage('editor');
            return;
          }
        }

        if (requestedIdeaId) {
          const targetIdea = mergedIdeas.find((it) => it.id === requestedIdeaId);
          if (targetIdea) {
            setActiveIdea(targetIdea);
            setMobileStage('ide');
          }
          if (isNewMode) {
            clearEditorForNewDraft();
            return;
          }
        }

        if (isNewMode) {
          clearEditorForNewDraft();
          setActiveIdea(mergedIdeas[0] || null);
          setMobileStage('ide');
          return;
        }

        if (res.data.drafts.length > 0) {
          applyDraftToEditor(res.data.drafts[0]);
          const linkedIdea =
            mergedIdeas.find((it) => it.id === res.data.drafts[0].ideaId) ||
            mergedIdeas[0] ||
            null;
          setActiveIdea(linkedIdea);
        } else {
          setActiveIdea(mergedIdeas[0] || null);
        }
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [isNewMode, requestedDraftId, requestedIdeaId, status, userId]);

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
    setActiveIdea(newIdea);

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
      setActiveIdea(saved.data);
      showToast('Ide tersimpan ke MySQL.', 'success');
    } else {
      showToast('Gagal simpan ide ke server.', 'error');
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
      showToast('Perubahan ide tersimpan.', 'success');
    } else {
      showToast('Gagal menyimpan ide.', 'error');
    }
  }

  async function handleGenerateDraft(
    idea: IdeaRecord,
    chosenStyle: DraftStyleOption
  ) {
    if (isGenerating) return;
    setIsGenerating(true);
    setMobileStage('editor');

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
            json?.error || 'Gagal membuat draft via Gemini.'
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

      const nextScoreData: DraftScoreMetadata = {
        skor: generated.skor,
        rem: generated.rem,
        saran_gambar: generated.saran_gambar,
        judul_alternatif: generated.judul_alternatif,
        hook: generated.hook,
        hashtag: generated.hashtag,
      };
      const nextRepurpose: RepurposeData = {
        facebook: `${idea.title}\n\n${generated.draft}`,
        threads: generated.repurpose.threads,
        whatsapp: generated.repurpose.whatsapp,
        instagram: generated.repurpose.instagram,
      };

      const newDraft: DraftRecord = {
        id: `draft-${Date.now()}`,
        ideaId: idea.id,
        title: idea.title,
        content: generated.draft,
        style: generated.detectedStyle,
        wordCount: countWords(generated.draft),
        scoreData: nextScoreData,
        repurposeData: nextRepurpose,
      };

      applyDraftToEditor(newDraft);
      setRevealKey((k) => k + 1);
      setDrafts((prev) => [
        newDraft,
        ...prev.filter((d) => d.id !== newDraft.id),
      ]);
      handleUpdateIdeaLocal(idea.id, {
        status: 'Draft',
        score: generated.skor.total,
        generatedStyle: generated.detectedStyle,
      });

      const saveDraftRes = await saveEntityToServer<DraftRecord>('draft', {
        id: newDraft.id,
        ideaId: newDraft.ideaId,
        title: newDraft.title,
        content: newDraft.content,
        style: newDraft.style,
        wordCount: newDraft.wordCount,
        scoreData: newDraft.scoreData,
        repurposeData: newDraft.repurposeData,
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

      if (saveDraftRes.success && saveDraftRes.data) {
        setDrafts((prev) => [
          saveDraftRes.data!,
          ...prev.filter((d) => d.id !== saveDraftRes.data!.id),
        ]);
        showToast(
          `Draft dibuat dengan Gemini (${generated.detectedStyle}).`,
          'success'
        );
      } else {
        showToast('Draft dibuat, namun gagal tersinkron ke MySQL.', 'error');
      }
    } catch {
      showToast('Mode offline: gagal menghubungi server.', 'error', 5000);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handlePolishDraft(action: PolesAction) {
    if (isPolishing || !draftContent.trim()) return;
    setIsPolishing(action);
    try {
      const styleParam = (
        [
          'Otomatis',
          'Sindiran Reflektif',
          'List Edukasi',
          'Cerita Dialog',
        ].includes(draftStyle)
          ? draftStyle
          : 'Otomatis'
      ) as DraftStyleOption;

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'poles',
          title: draftTitle,
          content: draftContent,
          polesAction: action,
          style: styleParam,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data?.draft) {
        showToast(
          resolveGeminiErrorToast(
            res.status,
            json?.errorCode,
            json?.error || 'Gagal memoles draft.'
          ),
          'error',
          5000
        );
        return;
      }
      setDraftContent(json.data.draft);
      setRevealKey((k) => k + 1);
      showToast(`${action} selesai via Gemini.`, 'success');
    } catch {
      showToast('Mode offline: gagal memoles draft.', 'error');
    } finally {
      setIsPolishing(null);
    }
  }

  async function handleRegenerateRepurpose() {
    if (isRepurposing || !draftContent.trim()) return;
    setIsRepurposing(true);
    try {
      const styleParam = (
        [
          'Otomatis',
          'Sindiran Reflektif',
          'List Edukasi',
          'Cerita Dialog',
        ].includes(draftStyle)
          ? draftStyle
          : 'Otomatis'
      ) as DraftStyleOption;

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'repurpose',
          title: draftTitle,
          content: draftContent,
          style: styleParam,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data) {
        showToast(
          resolveGeminiErrorToast(
            res.status,
            json?.errorCode,
            json?.error || 'Gagal membuat repurpose.'
          ),
          'error',
          5000
        );
        return;
      }
      setRepurposeData(json.data);
      showToast('Repurpose diperbarui via Gemini.', 'success');
    } catch {
      showToast('Mode offline: gagal membuat repurpose.', 'error');
    } finally {
      setIsRepurposing(false);
    }
  }

  async function handleSaveCurrentDraft() {
    if (isSavingDraft) return;
    setIsSavingDraft(true);
    const idToSave = activeDraftId || `draft-${Date.now()}`;
    const wordCount = countWords(draftContent);
    const updatedRepurpose: RepurposeData = {
      ...repurposeData,
      facebook: `${draftTitle}\n\n${draftContent}`,
    };

    try {
      const saved = await saveEntityToServer<DraftRecord>('draft', {
        id: idToSave,
        ideaId: activeIdeaId,
        title: draftTitle.trim() || 'Tanpa Judul',
        content: draftContent,
        style: draftStyle,
        wordCount,
        scoreData,
        repurposeData: updatedRepurpose,
      });

      if (saved.success && saved.data) {
        setActiveDraftId(saved.data.id);
        setDrafts((prev) => [
          saved.data!,
          ...prev.filter((d) => d.id !== saved.data!.id),
        ]);
        showToast('Draft tersimpan ke MySQL.', 'success');
      } else {
        showToast('Gagal menyimpan ke server.', 'error');
      }
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function handleDeleteDraft(id: string) {
    const ok = await deleteDraftOnServer(id);
    if (!ok) {
      showToast('Gagal menghapus draft.', 'error');
      return;
    }
    const nextList = drafts.filter((d) => d.id !== id);
    setDrafts(nextList);
    if (nextList.length > 0) {
      applyDraftToEditor(nextList[0]);
    } else {
      clearEditorForNewDraft();
    }
    showToast('Draft dihapus.', 'success');
  }

  function handleApplySafeSentence() {
    const { kalimat_asli, kalimat_alternatif } = scoreData.rem;
    if (
      !kalimat_asli ||
      !kalimat_alternatif ||
      kalimat_asli === kalimat_alternatif
    ) {
      showToast('Draft sudah aman, tidak perlu diganti.');
      return;
    }
    if (draftContent.includes(kalimat_asli)) {
      setDraftContent(draftContent.replace(kalimat_asli, kalimat_alternatif));
      showToast('Kalimat aman diterapkan.', 'success');
    } else {
      showToast('Kalimat asli sudah diubah secara manual.');
    }
  }

  function handleCopyWithToast(text: string, label: string) {
    copyTextToClipboard(text);
    showToast(label, 'success');
  }

  return (
    <AppShell
      title="Studio Tulis"
      subtitle="Gali ide, susun draft, poles dengan AI, dan cek skor dalam satu workspace."
      toast={toast}
    >
      {/* Mobile/Tablet switcher tabs */}
      <div className="mb-2.5 flex gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface-glass)] p-1 sm:mb-4 sm:gap-2 sm:rounded-2xl xl:hidden">
        {(
          [
            { k: 'ide', label: '1. Gali Ide' },
            { k: 'editor', label: '2. Editor' },
            { k: 'analisis', label: '3. Skor & Repurpose' },
          ] as const
        ).map((item) => (
          <button
            type="button"
            key={item.k}
            onClick={() => setMobileStage(item.k)}
            className={`relative min-h-[32px] flex-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold leading-tight transition-colors sm:min-h-[36px] sm:px-2 sm:text-xs ${
              mobileStage === item.k
                ? 'text-[var(--accent-fg)]'
                : 'text-[var(--muted)]'
            }`}
          >
            {mobileStage === item.k &&
              (isFull ? (
                <motion.span
                  layoutId="tulis-mobile-stage"
                  transition={spring}
                  className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                />
              ) : (
                <span className="absolute inset-0 rounded-lg bg-[var(--accent)]" />
              ))}
            <span className="relative z-10">{item.label}</span>
          </button>
        ))}
      </div>

      {/* 3-Column Studio Grid on Desktop xl, 2-Column on md, 1-Column Stack on Mobile */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-12">
        {/* Left Column: Gali Ide */}
        <div
          className={`md:col-span-5 xl:col-span-3 ${
            mobileStage === 'ide' ? 'block' : 'hidden md:block'
          }`}
        >
          <GaliIde
            mode="compact"
            ideas={ideas}
            activeIdea={activeIdea}
            isGenerating={isGenerating}
            onSelectIdea={setActiveIdea}
            onQuickCapture={handleQuickCapture}
            onUpdateIdea={handleUpdateIdeaLocal}
            onSaveIdea={handleSaveIdea}
            onGenerateDraft={handleGenerateDraft}
          />
        </div>

        {/* Center Column: Editor Draft */}
        <div
          className={`md:col-span-7 xl:col-span-5 ${
            mobileStage === 'editor' ? 'block' : 'hidden md:block'
          }`}
        >
          {isLoadingData ? (
            <div className="noria-card space-y-2.5 p-3 sm:space-y-3 sm:p-4 lg:p-5">
              <div className="skeleton h-7 w-40 sm:h-8 sm:w-44" />
              <div className="skeleton h-9 w-full sm:h-10" />
              <div className="skeleton h-[260px] w-full sm:h-[340px]" />
            </div>
          ) : drafts.length === 0 &&
            !draftContent &&
            !draftTitle &&
            !isGenerating &&
            !isNewMode ? (
            <EmptyState
              title="Belum ada draft"
              description="Pilih salah satu ide di panel Gali Ide lalu klik Buat Draft dengan AI, atau mulai menulis manual sekarang."
              actionLabel="Mulai Tulis Manual"
              onAction={() => {
                setDraftTitle('Draft Baru');
                setDraftContent('');
              }}
            />
          ) : (
            <EditorDraft
              drafts={drafts}
              activeDraftId={activeDraftId}
              title={draftTitle}
              content={draftContent}
              style={draftStyle}
              altTitles={scoreData.judul_alternatif}
              revealKey={revealKey}
              isGenerating={isGenerating}
              isPolishing={isPolishing}
              isSaving={isSavingDraft}
              onSelectDraft={(d) => {
                applyDraftToEditor(d);
                showToast(`Membuka draft: ${d.title}`);
              }}
              onDeleteDraft={handleDeleteDraft}
              onChangeTitle={setDraftTitle}
              onChangeContent={setDraftContent}
              onPolish={handlePolishDraft}
              onCopyDraft={() =>
                handleCopyWithToast(
                  `${draftTitle}\n\n${draftContent}`,
                  'Draft tersalin.'
                )
              }
              onSaveDraft={handleSaveCurrentDraft}
              onNextToJadwal={() => {
                const q = activeDraftId
                  ? `?draftId=${encodeURIComponent(activeDraftId)}`
                  : '';
                router.push(`/jadwal${q}`);
              }}
            />
          )}
        </div>

        {/* Right Column: Panel Skor & Repurpose (Tabbed with Sliding Pill + Crossfade) */}
        <div
          className={`md:col-span-12 xl:col-span-4 ${
            mobileStage === 'analisis' ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="noria-card mb-2.5 flex gap-1 rounded-xl p-1 sm:mb-3 sm:gap-1.5">
            {(
              [
                { k: 'skor', label: 'Skor, Rem & Gambar' },
                { k: 'repurpose', label: 'Repurpose Sosial' },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setRightTab(t.k)}
                className={`relative min-h-[30px] flex-1 rounded-lg px-2 py-1 text-[11px] font-semibold leading-tight transition-colors sm:px-2.5 sm:text-xs ${
                  rightTab === t.k
                    ? 'text-[var(--bg)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {rightTab === t.k &&
                  (isFull ? (
                    <motion.span
                      layoutId="tulis-right-tab"
                      transition={spring}
                      className="absolute inset-0 rounded-lg bg-[var(--ink)]"
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-lg bg-[var(--ink)]" />
                  ))}
                <span className="relative z-10">{t.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={rightTab}
              initial={isOff ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isOff ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: isOff ? 0 : 0.18, ease: iosEase }}
            >
              {rightTab === 'skor' ? (
                <PanelSkor
                  scoreData={scoreData}
                  onApplySafeSentence={handleApplySafeSentence}
                  onCopyText={handleCopyWithToast}
                />
              ) : (
                <Repurpose
                  title={draftTitle}
                  content={draftContent}
                  repurposeData={repurposeData}
                  isRepurposing={isRepurposing}
                  onRegenerateRepurpose={handleRegenerateRepurpose}
                  onCopyText={handleCopyWithToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </AppShell>
  );
}

export default function TulisPage() {
  return (
    <Suspense fallback={null}>
      <TulisStudioContent />
    </Suspense>
  );
}
