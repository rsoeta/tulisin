import type { Metadata } from 'next';
import { AuthProvider } from '@/components/AuthProvider';
import { MotionProvider } from '@/components/MotionProvider';
import { TypographyProvider } from '@/components/TypographyProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tulisin — Workspace Penulisan Artikel Facebook',
  description:
    'Ubah ide mentah jadi draft artikel Facebook 300-500 kata dengan Gemini, skor kualitas, dan tipografi kustom.',
};

const PREHYDRATION_SCRIPT = `
(function() {
  try {
    var raw = window.localStorage.getItem('tulisin_ui_prefs');
    if (!raw) return;
    var parsed = JSON.parse(raw);
    var s = parsed && parsed.settings;
    if (!s) return;
    var r = document.documentElement;
    if (s.theme === 'dark') r.dataset.theme = 'dark';
    var acc = s.accentColor || s.accent || 'black';
    r.dataset.accent = acc;
    if (s.motionLevel) r.dataset.motion = s.motionLevel;
    if (s.editorFontSize) r.style.setProperty('--editor-font-size', s.editorFontSize + 'px');
    if (s.bodyFontSize) r.style.setProperty('--body-font-size', s.bodyFontSize + 'px');
    if (s.lineHeight) r.style.setProperty('--editor-line-height', String(s.lineHeight));
    if (s.displayItalic) r.style.setProperty('--display-font-style', 'italic');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREHYDRATION_SCRIPT }} />
      </head>
      <body>
        <AuthProvider>
          <TypographyProvider>
            <MotionProvider>{children}</MotionProvider>
          </TypographyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
