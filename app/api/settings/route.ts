import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { SECURITY_HEADERS } from '@/lib/types';
import {
  AVAILABLE_FONT_NAMES,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  UserSettingsMeta,
  UserTypographySettings,
  normalizeSettings,
} from '@/lib/typography';
import { isEmailAllowed, isOwnerEmail } from '@/lib/whitelist';

const fontEnum = z.enum(AVAILABLE_FONT_NAMES);

const saveSettingsSchema = z.object({
  displayFont: fontEnum.optional(),
  bodyFont: fontEnum.optional(),
  editorFont: fontEnum.optional(),
  monoFont: fontEnum.optional(),
  quoteFont: fontEnum.optional(),
  editorFontSize: z.number().int().min(14).max(22).optional(),
  bodyFontSize: z.number().int().min(13).max(16).optional(),
  lineHeight: z.number().min(1.4).max(2.0).optional(),
  displayItalic: z.boolean().optional(),
  theme: z.enum(['light', 'dark']).optional(),
  accentColor: z.enum(['black', 'olive', 'teal', 'blue']).optional(),
  accent: z.enum(['black', 'olive', 'teal', 'blue']).optional(),
  motionLevel: z.enum(['full', 'reduced', 'off']).optional(),
  userName: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter')
    .optional(),
});

function jsonRes(body: Record<string, unknown>, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: SECURITY_HEADERS,
  });
}

async function getUserMeta(userId: string, fallbackEmail: string): Promise<UserSettingsMeta> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      passwordHash: true,
      accounts: {
        select: { provider: true },
      },
    },
  });

  const email = (user?.email || fallbackEmail).toLowerCase();
  const providers = new Set<string>(
    (user?.accounts || []).map((a) => a.provider)
  );
  if (user?.passwordHash) {
    providers.add('credentials');
  }

  return {
    name: user?.name || email || 'Penulis',
    email,
    image: user?.image || '',
    isOwner: isOwnerEmail(email),
    isWhitelisted: isEmailAllowed(email),
    providers: Array.from(providers),
  };
}

function rowToSettings(
  row: {
    displayFont: string;
    bodyFont: string;
    editorFont: string;
    monoFont: string;
    quoteFont: string;
    editorFontSize: number;
    bodyFontSize: number;
    lineHeight: number;
    displayItalic: boolean;
    theme: string;
    accentColor: string;
    motionLevel: string;
  } | null
): UserTypographySettings {
  if (!row) return { ...DEFAULT_TYPOGRAPHY_SETTINGS };
  return normalizeSettings({
    displayFont: row.displayFont,
    bodyFont: row.bodyFont,
    editorFont: row.editorFont,
    monoFont: row.monoFont,
    quoteFont: row.quoteFont,
    editorFontSize: row.editorFontSize,
    bodyFontSize: row.bodyFontSize,
    lineHeight: row.lineHeight,
    displayItalic: row.displayItalic,
    theme: row.theme === 'dark' ? 'dark' : 'light',
    accentColor:
      row.accentColor === 'black' ||
      row.accentColor === 'olive' ||
      row.accentColor === 'teal' ||
      row.accentColor === 'blue'
        ? row.accentColor
        : 'black',
    motionLevel:
      row.motionLevel === 'reduced' || row.motionLevel === 'off'
        ? row.motionLevel
        : 'full',
  });
}

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonRes({ success: false, data: null, error: 'Belum login' }, 401);
  }
  const email = session?.user?.email || '';
  if (!isEmailAllowed(email)) {
    return jsonRes(
      { success: false, data: null, error: 'Akun tidak diizinkan' },
      403
    );
  }

  try {
    const [row, meta] = await Promise.all([
      prisma.userSettings.findUnique({ where: { userId } }),
      getUserMeta(userId, email),
    ]);

    return jsonRes(
      {
        success: true,
        data: rowToSettings(row),
        meta,
        error: null,
      },
      200
    );
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Gagal memuat pengaturan' },
      500
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonRes({ success: false, data: null, error: 'Belum login' }, 401);
  }
  const email = session?.user?.email || '';
  if (!isEmailAllowed(email)) {
    return jsonRes(
      { success: false, data: null, error: 'Akun tidak diizinkan' },
      403
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Body JSON tidak valid' },
      400
    );
  }

  const parsed = saveSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Setelan tidak valid';
    return jsonRes({ success: false, data: null, error: msg }, 400);
  }

  const input = parsed.data;

  try {
    const existing = await prisma.userSettings.findUnique({
      where: { userId },
    });
    const merged = normalizeSettings({
      ...rowToSettings(existing),
      ...input,
      accentColor: input.accentColor ?? input.accent ?? rowToSettings(existing).accentColor,
    });

    const [saved] = await Promise.all([
      prisma.userSettings.upsert({
        where: { userId },
        create: {
          userId,
          displayFont: merged.displayFont,
          bodyFont: merged.bodyFont,
          editorFont: merged.editorFont,
          monoFont: merged.monoFont,
          quoteFont: merged.quoteFont,
          editorFontSize: merged.editorFontSize,
          bodyFontSize: merged.bodyFontSize,
          lineHeight: merged.lineHeight,
          displayItalic: merged.displayItalic,
          theme: merged.theme,
          accentColor: merged.accentColor,
          motionLevel: merged.motionLevel,
        },
        update: {
          displayFont: merged.displayFont,
          bodyFont: merged.bodyFont,
          editorFont: merged.editorFont,
          monoFont: merged.monoFont,
          quoteFont: merged.quoteFont,
          editorFontSize: merged.editorFontSize,
          bodyFontSize: merged.bodyFontSize,
          lineHeight: merged.lineHeight,
          displayItalic: merged.displayItalic,
          theme: merged.theme,
          accentColor: merged.accentColor,
          motionLevel: merged.motionLevel,
        },
      }),
      input.userName
        ? prisma.user.update({
            where: { id: userId },
            data: { name: input.userName },
          })
        : Promise.resolve(null),
    ]);

    const meta = await getUserMeta(userId, email);

    return jsonRes(
      {
        success: true,
        data: rowToSettings(saved),
        meta,
        error: null,
      },
      200
    );
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Gagal menyimpan pengaturan' },
      500
    );
  }
}
