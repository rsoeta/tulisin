import { DraftRecord } from './types';

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'black' | 'olive' | 'teal' | 'blue';
export type MotionLevel = 'full' | 'reduced' | 'off';
export type FontCategory = 'display' | 'body' | 'editor' | 'mono' | 'quote';

export interface FontMeta {
  name: string;
  cssFamily: string;
  googleQuery: string;
  categories: FontCategory[];
  note: string;
}

export const FONT_REGISTRY: FontMeta[] = [
  {
    name: 'Fraunces',
    cssFamily: "'Fraunces', Georgia, serif",
    googleQuery: 'Fraunces:ital,wght@0,600;0,700;1,600;1,700',
    categories: ['display', 'quote'],
    note: 'Serif editorial hangat & berkarakter',
  },
  {
    name: 'Space Grotesk',
    cssFamily: "'Space Grotesk', system-ui, sans-serif",
    googleQuery: 'Space+Grotesk:wght@500;600;700',
    categories: ['display'],
    note: 'Geometris tegas bergaya modern ops',
  },
  {
    name: 'Sora',
    cssFamily: "'Sora', system-ui, sans-serif",
    googleQuery: 'Sora:wght@500;600;700',
    categories: ['display', 'body'],
    note: 'Sans bulat modern & bersih',
  },
  {
    name: 'Inter',
    cssFamily: "'Inter', system-ui, -apple-system, sans-serif",
    googleQuery: 'Inter:wght@400;500;600;700',
    categories: ['body', 'editor', 'display', 'quote'],
    note: 'UI netral berkejelasan tinggi',
  },
  {
    name: 'Instrument Sans',
    cssFamily: "'Instrument Sans', system-ui, sans-serif",
    googleQuery: 'Instrument+Sans:wght@400;500;600;700',
    categories: ['body', 'display'],
    note: 'Sans humanis rapi untuk artikel & UI',
  },
  {
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700',
    categories: ['body', 'display'],
    note: 'Sans modern ramah pembaca Indonesia',
  },
  {
    name: 'Newsreader',
    cssFamily: "'Newsreader', Georgia, serif",
    googleQuery: 'Newsreader:ital,wght@0,400;0,500;0,600;1,400',
    categories: ['editor', 'quote'],
    note: 'Serif nyaman untuk menulis panjang',
  },
  {
    name: 'Source Serif 4',
    cssFamily: "'Source Serif 4', Georgia, serif",
    googleQuery: 'Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400',
    categories: ['editor', 'quote', 'display'],
    note: 'Serif klasik jernih di layar & cetak',
  },
  {
    name: 'Lora',
    cssFamily: "'Lora', Georgia, serif",
    googleQuery: 'Lora:ital,wght@0,400;0,600;0,700;1,400',
    categories: ['editor', 'display', 'quote'],
    note: 'Serif kontemporer seimbang untuk cerita',
  },
  {
    name: 'Playfair Display',
    cssFamily: "'Playfair Display', Georgia, serif",
    googleQuery: 'Playfair+Display:ital,wght@0,600;0,700;1,600',
    categories: ['display', 'quote'],
    note: 'Serif kontras tinggi untuk headline',
  },
  {
    name: 'IBM Plex Mono',
    cssFamily: "'IBM Plex Mono', ui-monospace, monospace",
    googleQuery: 'IBM+Plex+Mono:wght@400;500;600',
    categories: ['mono'],
    note: 'Monospace presisi untuk angka & metadata',
  },
  {
    name: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', ui-monospace, monospace",
    googleQuery: 'JetBrains+Mono:wght@400;500;600',
    categories: ['mono'],
    note: 'Monospace tajam bergaya developer',
  },
  {
    name: 'Instrument Serif',
    cssFamily: "'Instrument Serif', Georgia, serif",
    googleQuery: 'Instrument+Serif:ital@0;1',
    categories: ['quote', 'display'],
    note: 'Serif tipis elegan untuk kutipan',
  },
  {
    name: 'IBM Plex Serif',
    cssFamily: "'IBM Plex Serif', Georgia, serif",
    googleQuery: 'IBM+Plex+Serif:ital,wght@0,400;0,600;1,400',
    categories: ['display', 'editor', 'quote'],
    note: 'Serif serius bergaya meja penulis',
  },
];

export const AVAILABLE_FONT_NAMES = FONT_REGISTRY.map((f) => f.name) as [
  string,
  ...string[],
];

// Only these 3 are loaded upfront (globals.css). Everything else is loaded
// on-demand via ensureFontsLoaded() when selected in UserSettings / previewed.
export const DEFAULT_PRELOADED_FONTS = new Set([
  'Fraunces',
  'Inter',
  'Newsreader',
]);

export interface UserTypographySettings {
  displayFont: string;
  bodyFont: string;
  editorFont: string;
  monoFont: string;
  quoteFont: string;
  editorFontSize: number;
  bodyFontSize: number;
  lineHeight: number;
  displayItalic: boolean;
  theme: ThemeMode;
  accentColor: AccentColor;
  motionLevel: MotionLevel;
}

export interface UserSettingsMeta {
  name: string;
  email: string;
  image: string;
  isOwner: boolean;
  isWhitelisted: boolean;
  providers: string[];
}

export const DEFAULT_TYPOGRAPHY_SETTINGS: UserTypographySettings = {
  displayFont: 'Fraunces',
  bodyFont: 'Inter',
  editorFont: 'Newsreader',
  monoFont: 'IBM Plex Mono',
  quoteFont: 'Instrument Serif',
  editorFontSize: 18,
  bodyFontSize: 14,
  lineHeight: 1.75,
  displayItalic: false,
  theme: 'light',
  accentColor: 'black',
  motionLevel: 'full',
};

export interface TypographyPreset {
  id: string;
  label: string;
  description: string;
  values: Omit<UserTypographySettings, 'theme' | 'accentColor' | 'motionLevel'>;
}

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'editorial-penulis',
    label: 'Editorial Penulis',
    description: 'Hangat & fokus membaca panjang ala majalah independen.',
    values: {
      displayFont: 'Fraunces',
      bodyFont: 'Inter',
      editorFont: 'Newsreader',
      monoFont: 'IBM Plex Mono',
      quoteFont: 'Instrument Serif',
      editorFontSize: 18,
      bodyFontSize: 14,
      lineHeight: 1.75,
      displayItalic: false,
    },
  },
  {
    id: 'modern-ops',
    label: 'Modern Ops',
    description: 'Tegas, ringkas, dan modern seperti ruang kerja produk.',
    values: {
      displayFont: 'Space Grotesk',
      bodyFont: 'Inter',
      editorFont: 'Inter',
      monoFont: 'JetBrains Mono',
      quoteFont: 'Inter',
      editorFontSize: 16,
      bodyFontSize: 14,
      lineHeight: 1.6,
      displayItalic: false,
    },
  },
  {
    id: 'humanis-indonesia',
    label: 'Humanis Indonesia',
    description: 'Nyaman untuk storytelling ringan & edukasi santai.',
    values: {
      displayFont: 'Sora',
      bodyFont: 'Instrument Sans',
      editorFont: 'Source Serif 4',
      monoFont: 'IBM Plex Mono',
      quoteFont: 'Instrument Serif',
      editorFontSize: 18,
      bodyFontSize: 14,
      lineHeight: 1.7,
      displayItalic: false,
    },
  },
  {
    id: 'writers-desk',
    label: "Writer's Desk",
    description: 'Klasik tenang dengan ritme paragraf lega.',
    values: {
      displayFont: 'IBM Plex Serif',
      bodyFont: 'Inter',
      editorFont: 'Source Serif 4',
      monoFont: 'IBM Plex Mono',
      quoteFont: 'IBM Plex Serif',
      editorFontSize: 17,
      bodyFontSize: 14,
      lineHeight: 1.8,
      displayItalic: false,
    },
  },
  {
    id: 'default-tulisin',
    label: 'Default Tulisin',
    description: 'Setelan bawaan Tulisin yang seimbang.',
    values: {
      displayFont: DEFAULT_TYPOGRAPHY_SETTINGS.displayFont,
      bodyFont: DEFAULT_TYPOGRAPHY_SETTINGS.bodyFont,
      editorFont: DEFAULT_TYPOGRAPHY_SETTINGS.editorFont,
      monoFont: DEFAULT_TYPOGRAPHY_SETTINGS.monoFont,
      quoteFont: DEFAULT_TYPOGRAPHY_SETTINGS.quoteFont,
      editorFontSize: DEFAULT_TYPOGRAPHY_SETTINGS.editorFontSize,
      bodyFontSize: DEFAULT_TYPOGRAPHY_SETTINGS.bodyFontSize,
      lineHeight: DEFAULT_TYPOGRAPHY_SETTINGS.lineHeight,
      displayItalic: DEFAULT_TYPOGRAPHY_SETTINGS.displayItalic,
    },
  },
];

export const ACCENT_OPTIONS: Array<{
  id: AccentColor;
  label: string;
  swatch: string;
}> = [
  { id: 'black', label: 'Hitam Ink', swatch: '#1A1A18' },
  { id: 'olive', label: 'Hijau Zaitun', swatch: '#4B6342' },
  { id: 'teal', label: 'Teal Tenang', swatch: '#1F6E6A' },
  { id: 'blue', label: 'Biru Editorial', swatch: '#285282' },
];

export function getFontCssFamily(fontName: string, fallback: string): string {
  const found = FONT_REGISTRY.find((f) => f.name === fontName);
  return found ? found.cssFamily : fallback;
}

export function normalizeSettings(
  input?: (Partial<UserTypographySettings> & { accent?: unknown }) | null
): UserTypographySettings {
  const validSet = new Set(AVAILABLE_FONT_NAMES);
  const pickFont = (val: unknown, fb: string) =>
    typeof val === 'string' && validSet.has(val) ? val : fb;

  const editorFontSize =
    typeof input?.editorFontSize === 'number' &&
    Number.isFinite(input.editorFontSize)
      ? Math.min(22, Math.max(14, Math.round(input.editorFontSize)))
      : DEFAULT_TYPOGRAPHY_SETTINGS.editorFontSize;

  const bodyFontSize =
    typeof input?.bodyFontSize === 'number' &&
    Number.isFinite(input.bodyFontSize)
      ? Math.min(16, Math.max(13, Math.round(input.bodyFontSize)))
      : DEFAULT_TYPOGRAPHY_SETTINGS.bodyFontSize;

  const lineHeight =
    typeof input?.lineHeight === 'number' && Number.isFinite(input.lineHeight)
      ? Math.min(2.0, Math.max(1.4, Math.round(input.lineHeight * 100) / 100))
      : DEFAULT_TYPOGRAPHY_SETTINGS.lineHeight;

  const theme: ThemeMode = input?.theme === 'dark' ? 'dark' : 'light';
  const rawAccent = input?.accentColor ?? input?.accent;
  const accentColor: AccentColor =
    rawAccent === 'black' ||
    rawAccent === 'olive' ||
    rawAccent === 'teal' ||
    rawAccent === 'blue'
      ? rawAccent
      : DEFAULT_TYPOGRAPHY_SETTINGS.accentColor;

  const motionLevel: MotionLevel =
    input?.motionLevel === 'reduced' || input?.motionLevel === 'off'
      ? input.motionLevel
      : 'full';

  return {
    displayFont: pickFont(
      input?.displayFont,
      DEFAULT_TYPOGRAPHY_SETTINGS.displayFont
    ),
    bodyFont: pickFont(input?.bodyFont, DEFAULT_TYPOGRAPHY_SETTINGS.bodyFont),
    editorFont: pickFont(
      input?.editorFont,
      DEFAULT_TYPOGRAPHY_SETTINGS.editorFont
    ),
    monoFont: pickFont(input?.monoFont, DEFAULT_TYPOGRAPHY_SETTINGS.monoFont),
    quoteFont: pickFont(
      input?.quoteFont,
      DEFAULT_TYPOGRAPHY_SETTINGS.quoteFont
    ),
    editorFontSize,
    bodyFontSize,
    lineHeight,
    displayItalic: Boolean(input?.displayItalic),
    theme,
    accentColor,
    motionLevel,
  };
}

const loadedFontSet = new Set<string>(DEFAULT_PRELOADED_FONTS);

export function ensureFontsLoaded(fontNames: string[]): void {
  if (typeof document === 'undefined') return;
  const toLoad = Array.from(
    new Set(fontNames.map((n) => n.trim()).filter(Boolean))
  ).filter((name) => !loadedFontSet.has(name));

  if (toLoad.length === 0) return;

  const queries: string[] = [];
  for (const name of toLoad) {
    const meta = FONT_REGISTRY.find((f) => f.name === name);
    if (!meta) continue;
    loadedFontSet.add(name);
    queries.push(`family=${meta.googleQuery}`);
  }

  if (queries.length === 0) return;

  const href = `https://fonts.googleapis.com/css2?${queries.join('&')}&display=swap`;
  const existing = document.querySelector<HTMLLinkElement>(
    `link[data-tulisin-font-href="${href}"]`
  );
  if (existing) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-tulisin-font-href', href);
  document.head.appendChild(link);
}

export function applyTypographyToDocument(
  settings: UserTypographySettings
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty(
    '--font-display',
    getFontCssFamily(settings.displayFont, "'Fraunces', Georgia, serif")
  );
  root.style.setProperty(
    '--font-body',
    getFontCssFamily(settings.bodyFont, "'Inter', system-ui, sans-serif")
  );
  root.style.setProperty(
    '--font-editor',
    getFontCssFamily(settings.editorFont, "'Newsreader', Georgia, serif")
  );
  root.style.setProperty(
    '--font-mono',
    getFontCssFamily(settings.monoFont, "'IBM Plex Mono', ui-monospace, monospace")
  );
  root.style.setProperty(
    '--font-quote',
    getFontCssFamily(settings.quoteFont, "'Instrument Serif', Georgia, serif")
  );
  root.style.setProperty('--editor-font-size', `${settings.editorFontSize}px`);
  root.style.setProperty('--body-font-size', `${settings.bodyFontSize}px`);
  root.style.setProperty('--editor-line-height', String(settings.lineHeight));
  root.style.setProperty(
    '--display-font-style',
    settings.displayItalic ? 'italic' : 'normal'
  );
  root.dataset.theme = settings.theme;
  root.dataset.accent = settings.accentColor;
  root.dataset.motion = settings.motionLevel;
}

export const UI_PREFS_STORAGE_KEY = 'tulisin_ui_prefs';

export function saveCachedUiPrefs(
  userId: string,
  settings: UserTypographySettings
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      UI_PREFS_STORAGE_KEY,
      JSON.stringify({ userId, settings })
    );
  } catch {
    // abaikan quota storage
  }
}

export function readCachedUiPrefs(
  expectedUserId?: string
): UserTypographySettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      userId?: string;
      settings?: Partial<UserTypographySettings>;
    };
    if (expectedUserId && parsed.userId !== expectedUserId) {
      return null;
    }
    return parsed.settings ? normalizeSettings(parsed.settings) : null;
  } catch {
    return null;
  }
}

export function clearCachedUiPrefs(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(UI_PREFS_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export type DraftStatusKind = 'ready' | 'polish' | 'low' | 'draft';

export function getDraftStatusBadge(draft: DraftRecord): {
  kind: DraftStatusKind;
  label: string;
} {
  const total = draft.scoreData?.skor?.total;
  if (typeof total !== 'number') {
    return { kind: 'draft', label: 'Draft' };
  }
  if (total >= 80) {
    return { kind: 'ready', label: 'Siap Publish' };
  }
  if (total >= 60) {
    return { kind: 'polish', label: 'Perlu Poles' };
  }
  return { kind: 'low', label: 'Skor Rendah' };
}
