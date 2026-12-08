import { DEFAULT_IDEAS } from './defaults';
import { GeminiErrorCode, IdeaRecord } from './types';

export function mergeIdeasWithDefaults(serverIdeas: IdeaRecord[]): IdeaRecord[] {
  if (serverIdeas.length === 0) return DEFAULT_IDEAS;
  const map = new Map<string, IdeaRecord>();
  serverIdeas.forEach((item) => map.set(item.id, item));
  const merged = Array.from(map.values());
  for (const def of DEFAULT_IDEAS) {
    if (!map.has(def.id)) {
      merged.push(def);
    }
  }
  return merged;
}

export function resolveGeminiErrorToast(
  status: number,
  errorCode: GeminiErrorCode | string | undefined,
  fallbackMsg: string
): string {
  if (status === 401 || errorCode === 'UNAUTHORIZED') {
    return 'Sesi berakhir. Silakan masuk kembali.';
  }
  if (status === 403 || errorCode === 'FORBIDDEN') {
    return 'Akun tidak diizinkan mengakses Tulisin.';
  }
  if (errorCode === 'API_KEY_INVALID' || status === 400) {
    return fallbackMsg || 'API key tidak valid, cek .env.local';
  }
  if (errorCode === 'QUOTA_EXCEEDED' || status === 429) {
    return 'Kuota Gemini habis. Coba lagi beberapa saat.';
  }
  if (errorCode === 'MODEL_NOT_FOUND' || status === 404) {
    return 'Model Gemini tidak ditemukan / tidak tersedia.';
  }
  if (errorCode === 'INVALID_JSON' || status === 502) {
    return 'Gemini mengembalikan format JSON tidak valid. Silakan coba klik ulang.';
  }
  if (errorCode === 'NO_API_KEY') {
    return 'GEMINI_API_KEY belum diatur di .env.local';
  }
  if (errorCode === 'OFFLINE' || status === 503) {
    return 'Mode offline: tidak bisa terhubung ke server Gemini.';
  }
  return fallbackMsg || 'Gagal memanggil Gemini.';
}

export function copyTextToClipboard(text: string): void {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  if (typeof document === 'undefined') return;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore clipboard fallback failures
  }
  ta.remove();
}
