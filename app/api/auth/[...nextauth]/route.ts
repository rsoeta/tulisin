import { NextRequest, NextResponse } from 'next/server';
import { handlers } from '@/auth';
import { SECURITY_HEADERS } from '@/lib/types';
import { checkLoginRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';
import {
  TURNSTILE_VERIFIED_HEADER,
  consumePostRegisterToken,
  createVerifiedRequestNonce,
  verifyTurnstileToken,
} from '@/lib/turnstile';

export const GET = handlers.GET;

interface CredentialsPayloadFields {
  rawText: string;
  email: string;
  turnstileToken: string;
  postRegisterToken: string;
}

async function extractCredentialsFields(
  req: NextRequest
): Promise<CredentialsPayloadFields> {
  try {
    const rawText = await req.text();
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = JSON.parse(rawText || '{}') as Record<string, unknown>;
      return {
        rawText,
        email: typeof json.email === 'string' ? json.email.trim().toLowerCase() : '',
        turnstileToken:
          typeof json.turnstileToken === 'string' ? json.turnstileToken : '',
        postRegisterToken:
          typeof json.postRegisterToken === 'string'
            ? json.postRegisterToken
            : '',
      };
    }
    const params = new URLSearchParams(rawText);
    return {
      rawText,
      email: (params.get('email') || '').trim().toLowerCase(),
      turnstileToken: params.get('turnstileToken') || '',
      postRegisterToken: params.get('postRegisterToken') || '',
    };
  } catch {
    return {
      rawText: '',
      email: '',
      turnstileToken: '',
      postRegisterToken: '',
    };
  }
}

export async function POST(req: NextRequest) {
  if (req.nextUrl.pathname.endsWith('/callback/credentials')) {
    const { rawText, email, turnstileToken, postRegisterToken } =
      await extractCredentialsFields(req);
    const ip = getClientIpFromHeaders(req.headers);

    if (email) {
      const rate = checkLoginRateLimit(email, ip);
      if (rate.blocked) {
        return NextResponse.json(
          {
            error:
              'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.',
            code: 'RATE_LIMITED',
          },
          {
            status: 429,
            headers: {
              ...SECURITY_HEADERS,
              'Retry-After': String(rate.retryAfterSec),
            },
          }
        );
      }
    }

    const isPostRegister = Boolean(
      email &&
        postRegisterToken &&
        consumePostRegisterToken(postRegisterToken, email, ip)
    );

    if (!isPostRegister) {
      const turnstileOk = await verifyTurnstileToken(turnstileToken, ip, {
        email,
        context: 'login',
      });
      if (!turnstileOk) {
        return NextResponse.json(
          {
            success: false,
            error: 'Verifikasi Turnstile gagal',
            code: 'TURNSTILE_FAILED',
          },
          { status: 403, headers: SECURITY_HEADERS }
        );
      }
    }

    const forwardedHeaders = new Headers(req.headers);
    forwardedHeaders.delete(TURNSTILE_VERIFIED_HEADER);
    forwardedHeaders.set(
      TURNSTILE_VERIFIED_HEADER,
      createVerifiedRequestNonce()
    );

    const forwardedReq = new NextRequest(req.url, {
      method: 'POST',
      headers: forwardedHeaders,
      body: rawText,
    });

    return handlers.POST(forwardedReq);
  }

  return handlers.POST(req);
}
