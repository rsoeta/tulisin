import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { migrateLegacyDataToUser } from '@/lib/migrate-legacy';
import { getClientIpFromHeaders } from '@/lib/rate-limit';
import { createPostRegisterToken, verifyTurnstileToken } from '@/lib/turnstile';
import { SECURITY_HEADERS } from '@/lib/types';
import { isEmailAllowed } from '@/lib/whitelist';

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(191, 'Email terlalu panjang'),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(128, 'Password terlalu panjang')
    .refine((val) => /[A-Za-z]/.test(val) && /[0-9]/.test(val), {
      message: 'Password wajib mengandung huruf dan angka',
    }),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: 'Body JSON tidak valid' },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  const ip = getClientIpFromHeaders(req.headers);
  const bodyObj =
    rawBody && typeof rawBody === 'object'
      ? (rawBody as Record<string, unknown>)
      : {};
  const rawEmail =
    typeof bodyObj.email === 'string' ? bodyObj.email.trim().toLowerCase() : '';
  const rawToken =
    typeof bodyObj.turnstileToken === 'string' ? bodyObj.turnstileToken : '';

  const turnstileOk = await verifyTurnstileToken(rawToken, ip, {
    email: rawEmail,
    context: 'register',
  });
  if (!turnstileOk) {
    return NextResponse.json(
      { success: false, data: null, error: 'Verifikasi Turnstile gagal' },
      { status: 403, headers: SECURITY_HEADERS }
    );
  }

  const parsed = registerSchema.safeParse(rawBody);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Data pendaftaran tidak valid';
    return NextResponse.json(
      { success: false, data: null, error: msg },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name;
  const password = parsed.data.password;

  if (!isEmailAllowed(email)) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: 'Email ini tidak diizinkan untuk mendaftar di Tulisin.',
      },
      { status: 403, headers: SECURITY_HEADERS }
    );
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, data: null, error: 'Email sudah terdaftar' },
        { status: 409, headers: SECURITY_HEADERS }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    try {
      await migrateLegacyDataToUser(created.id);
    } catch {
      // ignore if already migrated
    }

    const postRegisterToken = createPostRegisterToken(email, ip);

    return NextResponse.json(
      {
        success: true,
        data: { ...created, postRegisterToken },
        error: null,
      },
      { status: 201, headers: SECURITY_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: 'Gagal mendaftarkan akun' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
