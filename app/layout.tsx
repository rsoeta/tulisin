import type { Metadata } from 'next';
import { AuthProvider } from '@/components/AuthProvider';
import { MotionProvider } from '@/components/MotionProvider';
import { TypographyProvider } from '@/components/TypographyProvider';
import './globals.css';

const SITE_TITLE = 'Tulisin - Tulis Ide Jadi Artikel Siap Posting';
const SITE_DESCRIPTION =
  'Ubah judul, ide, atau pengalaman jadi draf artikel Facebook, versi singkat Threads / WhatsApp, dan caption Instagram. Tulis sekali, posting di mana saja.';

export const metadata: Metadata = {
  metadataBase: new URL('https://tulisin.studio-pasti.net'),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    'Tulisin',
    'tulis artikel',
    'ide jadi artikel',
    'Facebook',
    'Threads',
    'Instagram',
    'AI writing',
  ],
  authors: [{ name: 'Tulisin' }],
  openGraph: {
    type: 'website',
    url: 'https://tulisin.studio-pasti.net',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: 'Tulisin',
    locale: 'id_ID',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Tulisin - Tulis Ide Jadi Artikel',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  robots: {
    index: true,
    follow: true,
  },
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
