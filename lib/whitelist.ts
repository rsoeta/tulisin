export function getAllowedEmails(): string[] {
  const raw = process.env.ALLOWED_EMAILS ?? '';
  if (!raw.trim()) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(',')) {
    const normalized = part.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

export function isEmailAllowed(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const allowed = getAllowedEmails();
  if (allowed.length === 0) {
    // Fail closed: empty whitelist rejects all accounts
    return false;
  }

  return allowed.includes(normalized);
}

export function getOwnerEmail(): string | null {
  const allowed = getAllowedEmails();
  return allowed[0] ?? null;
}

export function isOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  const owner = getOwnerEmail();
  if (!owner) return false;
  return email.trim().toLowerCase() === owner;
}
