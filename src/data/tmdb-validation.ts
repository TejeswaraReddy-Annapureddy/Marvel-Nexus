
/**
 * Shared TMDB validation helpers.
 * Used by both the API and local verification script.
 */

export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^marvel studios\s+/, '')
    .replace(/^marvels?\s+/, '')
    .replace(/^the\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function titlesMatch(
  expected: string,
  actual: string | null | undefined
): boolean {
  if (!actual) return false;

  const a = normalizeTitle(expected);
  const b = normalizeTitle(actual);

  if (!a || !b) return false;

  if (a === b || a.includes(b) || b.includes(a)) {
    return true;
  }

  const ta = new Set(a.split(' '));
  const tb = new Set(b.split(' '));

  const overlap = [...ta].filter(
    (x) => tb.has(x)
  ).length;

  return overlap / Math.max(ta.size, tb.size) >= 0.6;
}

export function yearsMatch(
  expected: number,
  date: string | null | undefined
): boolean {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const year = Number(date.slice(0, 4));

  return (
    Number.isInteger(year) &&
    Math.abs(year - expected) <= 1
  );
}

export function safeImagePath(
  path: unknown
): string | null {
  return (
    typeof path === 'string' &&
    /^\/[A-Za-z0-9_-]{5,64}\.(jpg|jpeg|png|webp)$/.test(path)
  )
    ? path
    : null;
}
