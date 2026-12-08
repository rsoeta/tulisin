import {
  DraftScoreMetadata,
  DraftStyleOption,
  GeminiErrorCode,
  PolesAction,
  RepurposeData,
  detectStyleFromTitle,
} from './types';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export class GeminiApiError extends Error {
  status: number;
  code: GeminiErrorCode;

  constructor(message: string, status: number, code: GeminiErrorCode) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface GeneratedDraftPayload extends DraftScoreMetadata {
  draft: string;
  repurpose: RepurposeData;
  detectedStyle: string;
}

interface RawGeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function parseGeminiJSON<T>(rawText: string): T {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    throw new GeminiApiError(
      'Gemini mengembalikan respons kosong.',
      502,
      'INVALID_JSON'
    );
  }

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1)) as T;
      } catch {
        throw new GeminiApiError(
          'Format JSON dari Gemini tidak valid. Coba klik lagi.',
          502,
          'INVALID_JSON'
        );
      }
    }
    throw new GeminiApiError(
      'Format JSON dari Gemini tidak valid. Coba klik lagi.',
      502,
      'INVALID_JSON'
    );
  }
}

function clampScore(value: unknown, fallback = 80): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

async function callGeminiRaw(prompt: string): Promise<string> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'PASTE_API_KEY_DISINI') {
    throw new GeminiApiError(
      'GEMINI_API_KEY belum diatur di .env.local',
      500,
      'NO_API_KEY'
    );
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
      signal: controller.signal,
    });
  } catch {
    throw new GeminiApiError(
      'Tidak bisa terhubung ke server Gemini (mode offline / timeout).',
      503,
      'OFFLINE'
    );
  } finally {
    clearTimeout(timer);
  }

  const rawBody = await res.text();
  let parsedBody: RawGeminiResponse = {};
  try {
    parsedBody = JSON.parse(rawBody) as RawGeminiResponse;
  } catch {
    if (!res.ok) {
      throw new GeminiApiError('Respons Gemini tidak valid.', res.status, 'UNKNOWN');
    }
  }

  if (!res.ok) {
    const errMsg = String(parsedBody.error?.message || '');
    const combined = `${errMsg} ${rawBody}`;

    if (/api key not valid|api_key_invalid/i.test(combined) || res.status === 400) {
      throw new GeminiApiError(
        'API key tidak valid, cek .env.local',
        400,
        'API_KEY_INVALID'
      );
    }
    if (res.status === 429 || /quota/i.test(combined)) {
      throw new GeminiApiError(
        'Kuota Gemini habis. Coba lagi beberapa saat.',
        429,
        'QUOTA_EXCEEDED'
      );
    }
    if (res.status === 404 || /not found|not supported/i.test(combined)) {
      throw new GeminiApiError(
        `Model ${GEMINI_MODEL} tidak tersedia di Google AI Studio.`,
        404,
        'MODEL_NOT_FOUND'
      );
    }
    throw new GeminiApiError(
      'Gagal memproses permintaan ke Gemini.',
      res.status >= 400 ? res.status : 502,
      'UNKNOWN'
    );
  }

  const parts = parsedBody.candidates?.[0]?.content?.parts ?? [];
  const textParts = parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text as string);

  const combinedText = textParts.length
    ? textParts.join('')
    : String(parts[0]?.text || '');

  if (!combinedText.trim()) {
    throw new GeminiApiError('Gemini mengembalikan teks kosong.', 502, 'INVALID_JSON');
  }

  return combinedText;
}

export async function generateDraftWithGemini(params: {
  title: string;
  answers?: { q1?: string; q2?: string; q3?: string };
  style?: DraftStyleOption;
  tone?: number;
  customPrompt?: string;
}): Promise<GeneratedDraftPayload> {
  const cleanTitle = params.title.trim() || 'Refleksi Hari Ini';
  const resolvedStyle =
    params.style && params.style !== 'Otomatis'
      ? params.style
      : detectStyleFromTitle(cleanTitle);

  const toneNum =
    typeof params.tone === 'number' && Number.isFinite(params.tone)
      ? Math.max(0, Math.min(100, Math.round(params.tone)))
      : 50;
  const toneDesc =
    toneNum <= 33
      ? 'lembut, empatik, dan hangat'
      : toneNum <= 66
      ? 'seimbang, lugas, namun tetap ramah'
      : 'tajam, menohok, kritis, namun tetap sopan';

  const styleGuide =
    resolvedStyle === 'Sindiran Reflektif'
      ? 'Gaya Sindiran Reflektif: tajam tapi sopan, ujungnya renungan.'
      : resolvedStyle === 'List Edukasi'
      ? 'Gaya List Edukasi: rapi dan mengajar.'
      : 'Gaya Cerita Dialog: buka dengan adegan nyata dan dialog.';

  const answersText = [
    params.answers?.q1 ? `- Apa yang bikin kepikiran: ${params.answers.q1}` : '',
    params.answers?.q2 ? `- Pengalaman/bukti: ${params.answers.q2}` : '',
    params.answers?.q3 ? `- Pesan yang dibawa pulang: ${params.answers.q3}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = params.customPrompt?.trim()
    ? params.customPrompt.trim()
    : [
        'Sistem: Kamu adalah editor Facebook untuk opini / refleksi, bahasa Indonesia santai sehari-hari.',
        `Aturan gaya (${resolvedStyle}): ${styleGuide}`,
        `Ketajaman nada yang diminta: ${toneNum}/100 (${toneDesc}).`,
        'Struktur wajib: hook 2 kalimat yang kontras, cerita, pelajaran, penutup pertanyaan yang mengundang komen.',
        'Panjang WAJIB antara 320 sampai 480 kata (jangan kurang dari 300 kata), 1 draft final saja.',
        '',
        `Judul ide: ${cleanTitle}`,
        'Jawaban Gali Ide:',
        answersText || '(Belum ada detail tambahan)',
        '',
        'WAJIB balas HANYA dalam format JSON valid tanpa teks di luar JSON dan tanpa markdown fence:',
        '{',
        '  "draft": "teks draft lengkap 300-500 kata",',
        '  "judul_alternatif": ["judul 1", "judul 2"],',
        '  "hook": "hook pembuka 2 kalimat",',
        '  "hashtag": ["#Tag1", "#Tag2", "#Tag3"],',
        '  "skor": {"hook": 85, "kejelasan": 85, "panjang": 85, "cerita": 85, "cta": 85, "potensi_komentar": 85, "total": 85},',
        '  "rem": {"level": "hijau", "pesan": "penjelasan risiko atau aman", "kalimat_asli": "...", "kalimat_alternatif": "..."},',
        '  "saran_gambar": {"deskripsi_foto": "...", "prompt_ai": "..."},',
        '  "repurpose": {"threads": "versi pendek max 500 karakter", "whatsapp": "versi 2-3 kalimat", "instagram": "caption + hashtag"}',
        '}',
        'Aturan rem: level hanya boleh "hijau", "kuning", atau "merah". Jika aman (hijau), kalimat_alternatif sama dengan kalimat_asli.',
      ].join('\n');

  const rawText = await callGeminiRaw(prompt);
  const parsed = parseGeminiJSON<Record<string, unknown>>(rawText);

  if (typeof parsed.draft !== 'string' || !parsed.draft.trim()) {
    throw new GeminiApiError(
      'JSON Gemini tidak memiliki isi draft yang valid.',
      502,
      'INVALID_JSON'
    );
  }

  const s = (parsed.skor && typeof parsed.skor === 'object' ? parsed.skor : {}) as Record<string, unknown>;
  const hook = clampScore(s.hook, 84);
  const kejelasan = clampScore(s.kejelasan, 85);
  const panjang = clampScore(s.panjang, 84);
  const cerita = clampScore(s.cerita, 82);
  const cta = clampScore(s.cta, 86);
  const potensi = clampScore(s.potensi_komentar, 85);
  const avg = Math.round((hook + kejelasan + panjang + cerita + cta + potensi) / 6);

  const r = (parsed.rem && typeof parsed.rem === 'object' ? parsed.rem : {}) as Record<string, unknown>;
  const rawLevel = String(r.level || 'hijau').toLowerCase().trim();
  const level: 'hijau' | 'kuning' | 'merah' =
    rawLevel === 'merah' || rawLevel === 'kuning' || rawLevel === 'hijau' ? rawLevel : 'hijau';
  const kalimatAsli = String(r.kalimat_asli || '').trim();
  const kalimatAlternatif =
    level === 'hijau'
      ? kalimatAsli
      : String(r.kalimat_alternatif || kalimatAsli).trim();

  const sg = (parsed.saran_gambar && typeof parsed.saran_gambar === 'object'
    ? parsed.saran_gambar
    : {}) as Record<string, unknown>;
  const rep = (parsed.repurpose && typeof parsed.repurpose === 'object'
    ? parsed.repurpose
    : {}) as Record<string, unknown>;

  const tags = Array.isArray(parsed.hashtag)
    ? parsed.hashtag
        .map((t) => String(t || '').trim())
        .filter(Boolean)
        .map((t) => (t.startsWith('#') ? t : `#${t}`))
    : ['#Tulisin', '#Refleksi'];

  const altTitles = Array.isArray(parsed.judul_alternatif)
    ? parsed.judul_alternatif.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 2)
    : [`${cleanTitle}: Yang Sering Terlewat`, `Memahami ${cleanTitle} Lebih Dekat`];

  return {
    draft: parsed.draft.trim(),
    judul_alternatif: altTitles,
    hook: String(parsed.hook || '').trim(),
    hashtag: tags,
    skor: {
      hook,
      kejelasan,
      panjang,
      cerita,
      cta,
      potensi_komentar: potensi,
      total: clampScore(s.total, avg),
    },
    rem: {
      level,
      pesan: String(r.pesan || 'Draft aman untuk dipublikasikan.').trim(),
      kalimat_asli: kalimatAsli,
      kalimat_alternatif: kalimatAlternatif,
    },
    saran_gambar: {
      deskripsi_foto: String(sg.deskripsi_foto || '').trim(),
      prompt_ai: String(sg.prompt_ai || '').trim(),
    },
    repurpose: {
      threads: String(rep.threads || '').trim().slice(0, 500),
      whatsapp: String(rep.whatsapp || '').trim(),
      instagram: String(rep.instagram || '').trim(),
    },
    detectedStyle: resolvedStyle,
  };
}

export async function polishDraftWithGemini(params: {
  title?: string;
  content: string;
  action: PolesAction;
  style?: DraftStyleOption;
}): Promise<{ draft: string; note: string }> {
  const instructionMap: Record<PolesAction, string> = {
    Perpendek: 'Ringkas draft menjadi lebih padat (~220-300 kata) tanpa menghilangkan hook, cerita inti, dan pertanyaan penutup.',
    Perpanjang: 'Perkaya draft (~420-520 kata) dengan detail cerita yang lebih hidup tanpa bertele-tele.',
    'Lebih Tegas': 'Pertajam sudut pandang dan diksi agar lebih menohok dan meyakinkan, tetap sopan.',
    'Lebih Lembut': 'Haluskan nada tulisan agar lebih empatik, hangat, dan merangkul pembaca.',
    'Lebih Cerita': 'Tambahkan adegan pembuka yang konkret dengan dialog/suasana nyata tanpa mengubah pesan utama.',
    Perbaiki: 'Perbaiki alur, ejaan santai Indonesia, dan kejelasan kalimat tanpa mengubah makna asli.',
  };

  const prompt = [
    'Sistem: Kamu adalah editor Facebook berbahasa Indonesia santai sehari-hari.',
    `Tugas: Poles draft berikut dengan instruksi "${params.action}" TANPA mengubah makna inti penulis.`,
    `Instruksi khusus: ${instructionMap[params.action]}`,
    params.style && params.style !== 'Otomatis' ? `Pertahankan gaya: ${params.style}.` : '',
    params.title ? `Judul: ${params.title}` : '',
    '',
    'Draft saat ini:',
    params.content,
    '',
    'WAJIB balas HANYA JSON valid tanpa teks luar atau markdown:',
    '{"draft": "teks draft hasil poles lengkap", "note": "ringkasan 1 kalimat perubahan"}',
  ]
    .filter(Boolean)
    .join('\n');

  const rawText = await callGeminiRaw(prompt);
  const parsed = parseGeminiJSON<{ draft?: unknown; note?: unknown }>(rawText);
  if (typeof parsed.draft !== 'string' || !parsed.draft.trim()) {
    throw new GeminiApiError('Hasil poles dari Gemini tidak valid.', 502, 'INVALID_JSON');
  }

  return {
    draft: parsed.draft.trim(),
    note: typeof parsed.note === 'string' && parsed.note.trim()
      ? parsed.note.trim()
      : `${params.action} diterapkan via Gemini.`,
  };
}

export async function repurposeDraftWithGemini(params: {
  title: string;
  content: string;
  style?: DraftStyleOption;
}): Promise<RepurposeData> {
  const prompt = [
    'Sistem: Kamu adalah editor konten media sosial berbahasa Indonesia santai.',
    'Tugas: Ubah draft Facebook berikut menjadi 4 format siap posting tanpa mengubah pesan inti.',
    `Judul: ${params.title}`,
    params.style && params.style !== 'Otomatis' ? `Gaya: ${params.style}` : '',
    '',
    'Draft utama:',
    params.content,
    '',
    'WAJIB balas HANYA JSON valid tanpa markdown:',
    '{',
    '  "facebook": "versi Facebook siap tempel (judul + isi rapi)",',
    '  "threads": "versi pendek maksimal 480 karakter yang memancing diskusi",',
    '  "whatsapp": "versi 2-3 kalimat ringkas untuk broadcast/status WhatsApp",',
    '  "instagram": "caption Instagram + 4-6 hashtag relevan"',
    '}',
  ]
    .filter(Boolean)
    .join('\n');

  const rawText = await callGeminiRaw(prompt);
  const parsed = parseGeminiJSON<Record<string, unknown>>(rawText);

  if (
    typeof parsed.threads !== 'string' ||
    typeof parsed.whatsapp !== 'string' ||
    typeof parsed.instagram !== 'string'
  ) {
    throw new GeminiApiError('Format JSON repurpose dari Gemini tidak lengkap.', 502, 'INVALID_JSON');
  }

  return {
    facebook: typeof parsed.facebook === 'string' && parsed.facebook.trim()
      ? parsed.facebook.trim()
      : `${params.title}\n\n${params.content}`,
    threads: parsed.threads.trim().slice(0, 500),
    whatsapp: parsed.whatsapp.trim(),
    instagram: parsed.instagram.trim(),
  };
}
