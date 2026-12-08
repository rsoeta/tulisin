import crypto from 'crypto';

export const TURNSTILE_VERIFIED_HEADER = 'x-tulisin-turnstile-nonce';

const NONCE_TTL_MS = 15_000;
const POST_REGISTER_TTL_MS = 15_000;
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface PostRegisterEntry {
  email: string;
  ip: string;
  expiresAt: number;
}

const globalForTurnstile = globalThis as unknown as {
  __tulisinTurnstileNonces?: Map<string, number>;
  __tulisinPostRegisterTokens?: Map<string, PostRegisterEntry>;
};

const verifiedNonces =
  globalForTurnstile.__tulisinTurnstileNonces ?? new Map<string, number>();
globalForTurnstile.__tulisinTurnstileNonces = verifiedNonces;

const postRegisterTokens =
  globalForTurnstile.__tulisinPostRegisterTokens ??
  new Map<string, PostRegisterEntry>();
globalForTurnstile.__tulisinPostRegisterTokens = postRegisterTokens;

function pruneExpired(): void {
  const now = Date.now();
  for (const [k, exp] of verifiedNonces.entries()) {
    if (exp <= now) verifiedNonces.delete(k);
  }
  for (const [k, entry] of postRegisterTokens.entries()) {
    if (entry.expiresAt <= now) postRegisterTokens.delete(k);
  }
}

function logTurnstileFailure(
  reason: string,
  ip?: string,
  meta?: { email?: string; context?: string }
): void {
  console.warn('[Tulisin Turnstile] verifikasi gagal', {
    timestamp: new Date().toISOString(),
    ip: ip || 'unknown',
    email: meta?.email || 'unknown',
    context: meta?.context || 'auth',
    reason,
  });
}

export async function verifyTurnstileToken(
  token: string,
  ip?: string,
  meta?: { email?: string; context?: string }
): Promise<boolean> {
  if (
    process.env.TURNSTILE_ENABLED === 'false' &&
    process.env.NODE_ENV === 'development'
  ) {
    return true;
  }

  const secret = (process.env.TURNSTILE_SECRET_KEY ?? '').trim();
  if (!secret) {
    logTurnstileFailure('missing_secret', ip, meta);
    return false;
  }

  const cleanToken = typeof token === 'string' ? token.trim() : '';
  if (!cleanToken) {
    logTurnstileFailure('missing_token', ip, meta);
    return false;
  }

  try {
    const payload: Record<string, string> = {
      secret,
      response: cleanToken,
    };
    if (ip && ip !== 'unknown') {
      payload.remoteip = ip;
    }

    const res = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });

    if (!res.ok) {
      logTurnstileFailure(`http_${res.status}`, ip, meta);
      return false;
    }

    const data = (await res.json().catch(() => null)) as {
      success?: boolean;
    } | null;

    if (data?.success === true) {
      return true;
    }

    logTurnstileFailure('siteverify_rejected', ip, meta);
    return false;
  } catch {
    logTurnstileFailure('network_error', ip, meta);
    return false;
  }
}

export function createVerifiedRequestNonce(): string {
  pruneExpired();
  const nonce = crypto.randomBytes(24).toString('hex');
  verifiedNonces.set(nonce, Date.now() + NONCE_TTL_MS);
  return nonce;
}

export function consumeVerifiedRequestNonce(nonce?: string | null): boolean {
  if (!nonce) return false;
  pruneExpired();
  const exp = verifiedNonces.get(nonce);
  if (!exp) return false;
  verifiedNonces.delete(nonce);
  return exp > Date.now();
}

export function createPostRegisterToken(email: string, ip: string): string {
  pruneExpired();
  const token = crypto.randomBytes(24).toString('hex');
  postRegisterTokens.set(token, {
    email: email.trim().toLowerCase(),
    ip: ip || '127.0.0.1',
    expiresAt: Date.now() + POST_REGISTER_TTL_MS,
  });
  return token;
}

export function consumePostRegisterToken(
  token: string | undefined | null,
  email: string,
  ip: string
): boolean {
  if (!token || !email) return false;
  pruneExpired();
  const entry = postRegisterTokens.get(token);
  if (!entry) return false;
  postRegisterTokens.delete(token);
  if (entry.expiresAt <= Date.now()) return false;
  return (
    entry.email === email.trim().toLowerCase() &&
    entry.ip === (ip || '127.0.0.1')
  );
}
