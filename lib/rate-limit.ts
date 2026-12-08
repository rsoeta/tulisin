interface RateEntry {
  count: number;
  resetAt: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const globalForRateLimit = globalThis as unknown as {
  tulisinLoginAttempts?: Map<string, RateEntry>;
};

const attemptsMap =
  globalForRateLimit.tulisinLoginAttempts ?? new Map<string, RateEntry>();

if (!globalForRateLimit.tulisinLoginAttempts) {
  globalForRateLimit.tulisinLoginAttempts = attemptsMap;
}

function buildKey(email: string, ip: string): string {
  return `${email.trim().toLowerCase()}::${ip.trim() || 'unknown'}`;
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export function checkLoginRateLimit(
  email: string,
  ip: string
): { blocked: boolean; remaining: number; retryAfterSec: number } {
  const key = buildKey(email, ip);
  const now = Date.now();
  const entry = attemptsMap.get(key);

  if (!entry || now > entry.resetAt) {
    if (entry) attemptsMap.delete(key);
    return { blocked: false, remaining: MAX_ATTEMPTS, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      blocked: true,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  return {
    blocked: false,
    remaining: Math.max(0, MAX_ATTEMPTS - entry.count),
    retryAfterSec: 0,
  };
}

export function recordLoginFailure(email: string, ip: string): number {
  const key = buildKey(email, ip);
  const now = Date.now();
  const entry = attemptsMap.get(key);

  if (!entry || now > entry.resetAt) {
    attemptsMap.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return 1;
  }

  entry.count += 1;
  attemptsMap.set(key, entry);
  return entry.count;
}

export function clearLoginFailures(email: string, ip: string): void {
  attemptsMap.delete(buildKey(email, ip));
}
