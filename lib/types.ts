export const ALLOWED_STYLES = [
  'Otomatis',
  'Sindiran Reflektif',
  'List Edukasi',
  'Cerita Dialog',
] as const;

export type DraftStyleOption = (typeof ALLOWED_STYLES)[number];

export const POLES_ACTIONS = [
  'Perpendek',
  'Perpanjang',
  'Lebih Tegas',
  'Lebih Lembut',
  'Lebih Cerita',
  'Perbaiki',
] as const;

export type PolesAction = (typeof POLES_ACTIONS)[number];

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

export interface IdeaAnswers {
  q1: string;
  q2: string;
  q3: string;
}

export interface IdeaRecord {
  id: string;
  title: string;
  tags: string[];
  status: string;
  score: number | null;
  badge: string | null;
  tone: number;
  answers: IdeaAnswers;
  generatedStyle: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SkorBreakdown {
  hook: number;
  kejelasan: number;
  panjang: number;
  cerita: number;
  cta: number;
  potensi_komentar: number;
  total: number;
}

export interface RemInfo {
  level: 'hijau' | 'kuning' | 'merah';
  pesan: string;
  kalimat_asli: string;
  kalimat_alternatif: string;
}

export interface SaranGambar {
  deskripsi_foto: string;
  prompt_ai: string;
}

export interface RepurposeData {
  facebook?: string;
  threads: string;
  whatsapp: string;
  instagram: string;
}

export interface DraftScoreMetadata {
  skor: SkorBreakdown;
  rem: RemInfo;
  saran_gambar: SaranGambar;
  judul_alternatif: string[];
  hook: string;
  hashtag: string[];
}

export interface DraftRecord {
  id: string;
  ideaId: string | null;
  title: string;
  content: string;
  style: string;
  wordCount: number;
  scoreData: DraftScoreMetadata | null;
  repurposeData: RepurposeData | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResultRecord {
  id: string;
  link: string;
  likes: number;
  comments: number;
  note: string;
  createdAt?: string;
}

export type GeminiErrorCode =
  | 'NO_API_KEY'
  | 'API_KEY_INVALID'
  | 'QUOTA_EXCEEDED'
  | 'MODEL_NOT_FOUND'
  | 'OFFLINE'
  | 'INVALID_JSON'
  | 'UNKNOWN';

export function detectStyleFromTitle(title: string): Exclude<DraftStyleOption, 'Otomatis'> {
  const t = title.toLowerCase();
  if (/(tuhan|iqro|agama|dosa|iman|surga|neraka|shalat|sholat)/.test(t)) {
    return 'Sindiran Reflektif';
  }
  if (/(kecerdasan|kebiasaan|cara|tips|trik|belajar|produktif)/.test(t)) {
    return 'List Edukasi';
  }
  return 'Cerita Dialog';
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}
