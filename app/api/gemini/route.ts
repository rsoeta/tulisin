import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { isEmailAllowed } from '@/lib/whitelist';
import {
  GeminiApiError,
  generateDraftWithGemini,
  polishDraftWithGemini,
  repurposeDraftWithGemini,
} from '@/lib/gemini';
import { ALLOWED_STYLES, POLES_ACTIONS, SECURITY_HEADERS } from '@/lib/types';

const geminiRequestSchema = z.object({
  mode: z.enum(['draft', 'poles', 'repurpose']).default('draft'),
  title: z.string().trim().max(200, 'Judul maksimal 200 karakter').optional(),
  content: z.string().max(20000, 'Konten maksimal 20.000 karakter').optional(),
  prompt: z.string().max(20000, 'Prompt maksimal 20.000 karakter').optional(),
  style: z.enum(ALLOWED_STYLES).optional(),
  polesAction: z.enum(POLES_ACTIONS).optional(),
  tone: z.number().min(0).max(100).optional(),
  answers: z
    .object({
      q1: z.string().max(4000).optional(),
      q2: z.string().max(4000).optional(),
      q3: z.string().max(4000).optional(),
    })
    .optional(),
});

function jsonWithSecurity(
  body: Record<string, unknown>,
  status: number
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: SECURITY_HEADERS,
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonWithSecurity(
      { success: false, data: null, error: 'Belum login', errorCode: 'UNAUTHORIZED' },
      401
    );
  }
  if (!isEmailAllowed(session.user.email)) {
    return jsonWithSecurity(
      {
        success: false,
        data: null,
        error: 'Akun tidak diizinkan',
        errorCode: 'FORBIDDEN',
      },
      403
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonWithSecurity(
      { success: false, data: null, error: 'Body JSON tidak valid', errorCode: 'INVALID_INPUT' },
      400
    );
  }

  const parsed = geminiRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Input tidak valid';
    return jsonWithSecurity(
      { success: false, data: null, error: firstIssue, errorCode: 'VALIDATION_ERROR' },
      400
    );
  }

  const input = parsed.data;

  try {
    if (input.mode === 'poles') {
      const content = (input.content || '').trim();
      if (!content) {
        return jsonWithSecurity(
          { success: false, data: null, error: 'Isi draft kosong untuk dipoles', errorCode: 'VALIDATION_ERROR' },
          400
        );
      }
      const data = await polishDraftWithGemini({
        title: input.title,
        content,
        action: input.polesAction || 'Perbaiki',
        style: input.style,
      });
      return jsonWithSecurity({ success: true, data, error: null }, 200);
    }

    if (input.mode === 'repurpose') {
      const content = (input.content || '').trim();
      if (!content) {
        return jsonWithSecurity(
          { success: false, data: null, error: 'Isi draft kosong untuk di-repurpose', errorCode: 'VALIDATION_ERROR' },
          400
        );
      }
      const data = await repurposeDraftWithGemini({
        title: input.title || 'Draft Tulisin',
        content,
        style: input.style,
      });
      return jsonWithSecurity({ success: true, data, error: null }, 200);
    }

    // mode === 'draft'
    const title = (input.title || '').trim();
    if (!title && !(input.prompt || '').trim()) {
      return jsonWithSecurity(
        { success: false, data: null, error: 'Judul atau prompt wajib diisi', errorCode: 'VALIDATION_ERROR' },
        400
      );
    }

    const data = await generateDraftWithGemini({
      title: title || 'Refleksi Hari Ini',
      answers: input.answers,
      style: input.style,
      tone: input.tone,
      customPrompt: input.prompt,
    });
    return jsonWithSecurity({ success: true, data, error: null }, 200);
  } catch (err) {
    if (err instanceof GeminiApiError) {
      return jsonWithSecurity(
        {
          success: false,
          data: null,
          error: err.message,
          errorCode: err.code,
        },
        err.status
      );
    }
    return jsonWithSecurity(
      {
        success: false,
        data: null,
        error: 'Terjadi kesalahan saat memanggil Gemini',
        errorCode: 'UNKNOWN',
      },
      500
    );
  }
}
