'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { signOut, useSession } from 'next-auth/react';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  UserSettingsMeta,
  UserTypographySettings,
  applyTypographyToDocument,
  clearCachedUiPrefs,
  ensureFontsLoaded,
  normalizeSettings,
  readCachedUiPrefs,
  saveCachedUiPrefs,
} from '@/lib/typography';

interface TypographyContextValue {
  settings: UserTypographySettings;
  meta: UserSettingsMeta | null;
  isLoading: boolean;
  isSaving: boolean;
  applyLiveSettings: (next: UserTypographySettings) => void;
  saveSettings: (
    patch: Partial<UserTypographySettings> & { userName?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleTheme: () => Promise<void>;
  resetToDefault: () => Promise<{ ok: boolean; error?: string }>;
  refreshSettings: () => Promise<void>;
}

const TypographyContext = createContext<TypographyContextValue>({
  settings: DEFAULT_TYPOGRAPHY_SETTINGS,
  meta: null,
  isLoading: false,
  isSaving: false,
  applyLiveSettings: () => {},
  saveSettings: async () => ({ ok: false }),
  toggleTheme: async () => {},
  resetToDefault: async () => ({ ok: false }),
  refreshSettings: async () => {},
});

export function TypographyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const userId = session?.user?.id || '';

  const [settings, setSettings] = useState<UserTypographySettings>(
    DEFAULT_TYPOGRAPHY_SETTINGS
  );
  const [meta, setMeta] = useState<UserSettingsMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const activeUserRef = useRef<string>('');

  const applyAll = useCallback(
    (next: UserTypographySettings, persistCacheForUser?: string) => {
      ensureFontsLoaded([
        next.displayFont,
        next.bodyFont,
        next.editorFont,
        next.monoFont,
        next.quoteFont,
      ]);
      applyTypographyToDocument(next);
      setSettings(next);
      if (persistCacheForUser) {
        saveCachedUiPrefs(persistCacheForUser, next);
      }
    },
    []
  );

  const refreshSettings = useCallback(async () => {
    if (status !== 'authenticated' || !userId) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'GET',
        cache: 'no-store',
      });
      if (res.status === 403) {
        clearCachedUiPrefs();
        signOut({ callbackUrl: '/login?error=AccessDenied' });
        return;
      }
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        const normalized = normalizeSettings(json.data);
        applyAll(normalized, userId);
        if (json.meta) {
          setMeta(json.meta as UserSettingsMeta);
        }
      }
    } catch {
      // pertahankan default / cache saat jaringan bermasalah
    } finally {
      setIsLoading(false);
    }
  }, [applyAll, status, userId]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      activeUserRef.current = '';
      clearCachedUiPrefs();
      setMeta(null);
      applyAll(DEFAULT_TYPOGRAPHY_SETTINGS);
      return;
    }

    if (status === 'authenticated' && userId) {
      if (activeUserRef.current !== userId) {
        activeUserRef.current = userId;
        const cached = readCachedUiPrefs(userId);
        applyAll(cached ?? DEFAULT_TYPOGRAPHY_SETTINGS);
      }
      refreshSettings();
    }
  }, [applyAll, refreshSettings, status, userId]);

  const applyLiveSettings = useCallback(
    (next: UserTypographySettings) => {
      const normalized = normalizeSettings(next);
      ensureFontsLoaded([
        normalized.displayFont,
        normalized.bodyFont,
        normalized.editorFont,
        normalized.monoFont,
        normalized.quoteFont,
      ]);
      applyTypographyToDocument(normalized);
    },
    []
  );

  const saveSettings = useCallback(
    async (patch: Partial<UserTypographySettings> & { userName?: string }) => {
      if (!userId) return { ok: false, error: 'Belum login' };
      setIsSaving(true);
      try {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const json = await res.json().catch(() => null);
        if (res.status === 403 && !json?.error) {
          clearCachedUiPrefs();
          signOut({ callbackUrl: '/login?error=AccessDenied' });
          return { ok: false, error: 'Akun tidak diizinkan' };
        }
        if (!res.ok || !json?.success || !json.data) {
          return {
            ok: false,
            error: json?.error || 'Gagal menyimpan pengaturan',
          };
        }
        const normalized = normalizeSettings(json.data);
        applyAll(normalized, userId);
        if (json.meta) {
          setMeta(json.meta as UserSettingsMeta);
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server' };
      } finally {
        setIsSaving(false);
      }
    },
    [applyAll, userId]
  );

  const toggleTheme = useCallback(async () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    const optimistic = { ...settings, theme: nextTheme as 'light' | 'dark' };
    applyAll(optimistic, userId || undefined);
    if (userId) {
      await saveSettings({ theme: nextTheme });
    }
  }, [applyAll, saveSettings, settings, userId]);

  const resetToDefault = useCallback(async () => {
    return saveSettings({ ...DEFAULT_TYPOGRAPHY_SETTINGS });
  }, [saveSettings]);

  return (
    <TypographyContext.Provider
      value={{
        settings,
        meta,
        isLoading,
        isSaving,
        applyLiveSettings,
        saveSettings,
        toggleTheme,
        resetToDefault,
        refreshSettings,
      }}
    >
      {children}
    </TypographyContext.Provider>
  );
}

export function useTypographyContext(): TypographyContextValue {
  return useContext(TypographyContext);
}
