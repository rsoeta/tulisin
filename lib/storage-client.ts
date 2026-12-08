import {
  DraftRecord,
  IdeaRecord,
  ResultRecord,
} from './types';

const LEGACY_PREFIX = 'tulisin-local-';
const LEGACY_ACTIONS_LOG_KEY = 'tulisin_actions_log';
const OFFLINE_BACKUP_KEY = 'tulisin_offline_backup';

export interface ServerStorageBundle {
  ideas: IdeaRecord[];
  drafts: DraftRecord[];
  results: ResultRecord[];
}

type OfflineQueueItem =
  | { entity: 'idea'; payload: Record<string, unknown> }
  | { entity: 'draft'; payload: Record<string, unknown> }
  | { entity: 'result'; payload: Record<string, unknown> };

function readOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_BACKUP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(queue: OfflineQueueItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (queue.length === 0) {
      window.localStorage.removeItem(OFFLINE_BACKUP_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_BACKUP_KEY, JSON.stringify(queue));
    }
  } catch {
    // ignore storage quota errors
  }
}

function extractLegacyItems(
  key: string,
  raw: string | null
): Array<{ entity: 'idea' | 'draft' | 'result'; payload: Record<string, unknown> }> {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const out: Array<{ entity: 'idea' | 'draft' | 'result'; payload: Record<string, unknown> }> = [];
  const lower = key.toLowerCase();

  const pushObj = (obj: unknown, hint?: 'idea' | 'draft' | 'result') => {
    if (!obj || typeof obj !== 'object') return;
    const item = obj as Record<string, unknown>;
    if (typeof item.link === 'string' && item.link.trim()) {
      out.push({ entity: 'result', payload: { entity: 'result', ...item } });
    } else if (
      typeof item.content === 'string' ||
      typeof item.text === 'string' ||
      lower.includes('draft') ||
      hint === 'draft'
    ) {
      const content = String(item.content ?? item.text ?? '');
      const title = String(item.title ?? '').trim();
      if (title || content.trim()) {
        out.push({
          entity: 'draft',
          payload: {
            entity: 'draft',
            id: typeof item.id === 'string' ? item.id : undefined,
            ideaId: typeof item.ideaId === 'string' ? item.ideaId : undefined,
            title: title || 'Draft Lama',
            content,
            style: typeof item.style === 'string' ? item.style : '',
          },
        });
      }
    } else if (typeof item.title === 'string' && item.title.trim()) {
      out.push({
        entity: 'idea',
        payload: {
          entity: 'idea',
          id: typeof item.id === 'string' ? item.id : undefined,
          title: item.title.trim(),
          tags: Array.isArray(item.tags) ? item.tags : [],
          status: typeof item.status === 'string' ? item.status : 'Ide',
          tone: typeof item.tone === 'number' ? item.tone : 50,
          answers:
            item.answers && typeof item.answers === 'object'
              ? item.answers
              : {
                  q1: String(item.q1 || ''),
                  q2: String(item.q2 || ''),
                  q3: String(item.q3 || ''),
                },
        },
      });
    }
  };

  if (Array.isArray(parsed)) {
    parsed.forEach((x) => pushObj(x));
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.ideas)) obj.ideas.forEach((x) => pushObj(x, 'idea'));
    if (Array.isArray(obj.drafts)) obj.drafts.forEach((x) => pushObj(x, 'draft'));
    if (Array.isArray(obj.results)) obj.results.forEach((x) => pushObj(x, 'result'));
    if (!obj.ideas && !obj.drafts && !obj.results) {
      pushObj(obj);
    }
  }
  return out;
}

export async function migrateLegacyLocalStorage(): Promise<void> {
  if (typeof window === 'undefined') return;
  const legacyKeys: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith(LEGACY_PREFIX) || k === LEGACY_ACTIONS_LOG_KEY)) {
        legacyKeys.push(k);
      }
    }
  } catch {
    return;
  }

  if (legacyKeys.length === 0) return;

  // Pastikan API storage MySQL hidup sebelum migrasi/hapus key lama
  try {
    const ping = await fetch('/api/storage', { method: 'GET' });
    const pingJson = await ping.json();
    if (!ping.ok || !pingJson?.success) return;
  } catch {
    return;
  }

  for (const key of legacyKeys) {
    if (key === LEGACY_ACTIONS_LOG_KEY) {
      try {
        window.localStorage.removeItem(key);
      } catch {}
      continue;
    }

    const raw = window.localStorage.getItem(key);
    const items = extractLegacyItems(key, raw);
    let allOk = true;

    for (const item of items) {
      try {
        const res = await fetch('/api/storage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload),
        });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          allOk = false;
        }
      } catch {
        allOk = false;
      }
    }

    if (allOk) {
      try {
        window.localStorage.removeItem(key);
      } catch {}
    }
  }
}

export async function syncPendingOfflineQueue(): Promise<void> {
  const queue = readOfflineQueue();
  if (queue.length === 0) return;

  const remaining: OfflineQueueItem[] = [];
  for (const item of queue) {
    try {
      const res = await fetch('/api/storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }
  writeOfflineQueue(remaining);
}

export async function loadAllFromServer(): Promise<{
  success: boolean;
  data: ServerStorageBundle;
  status?: number;
  error?: string;
}> {
  await migrateLegacyLocalStorage();
  await syncPendingOfflineQueue();

  let statusCode: number | undefined;
  try {
    const res = await fetch('/api/storage', { method: 'GET', cache: 'no-store' });
    statusCode = res.status;
    const json = await res.json();
    if (!res.ok || !json?.success) {
      return {
        success: false,
        data: { ideas: [], drafts: [], results: [] },
        status: statusCode,
        error: json?.error || `HTTP ${res.status}`,
      };
    }
    return {
      success: true,
      data: {
        ideas: Array.isArray(json.data?.ideas) ? json.data.ideas : [],
        drafts: Array.isArray(json.data?.drafts) ? json.data.drafts : [],
        results: Array.isArray(json.data?.results) ? json.data.results : [],
      },
      status: statusCode,
    };
  } catch (err) {
    return {
      success: false,
      data: { ideas: [], drafts: [], results: [] },
      status: statusCode,
      error: err instanceof Error ? err.message : 'Gagal memuat dari server',
    };
  }
}

export async function saveEntityToServer<T>(
  entity: 'idea' | 'draft' | 'result',
  payload: Record<string, unknown>
): Promise<{ success: boolean; data: T | null; offlineQueued?: boolean; error?: string }> {
  const fullPayload = { entity, ...payload };
  try {
    const res = await fetch('/api/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPayload),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      throw new Error(json?.error || `HTTP ${res.status}`);
    }
    return { success: true, data: json.data as T };
  } catch (err) {
    const queue = readOfflineQueue();
    queue.push({ entity, payload: fullPayload });
    writeOfflineQueue(queue);
    return {
      success: false,
      data: null,
      offlineQueued: true,
      error: err instanceof Error ? err.message : 'Gagal simpan ke server',
    };
  }
}

export async function deleteDraftOnServer(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/storage?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    return Boolean(res.ok && json?.success);
  } catch {
    return false;
  }
}
