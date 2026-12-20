export type CoverSize = 'S' | 'M' | 'L';

/**
 * Extracts the bare work ID (e.g. "OL45804W") from a work key or ID string.
 */
export function extractWorkId(rawKey: string): string {
  const cleaned = rawKey.trim().replace(/^\/+/, '');
  if (cleaned.startsWith('works/')) {
    return cleaned.slice('works/'.length);
  }
  return cleaned;
}

/**
 * Builds an Open Library cover URL or returns null when no cover ID is present.
 */
export function getCoverUrl(
  coverId: number | null | undefined,
  size: CoverSize = 'M',
): string | null {
  if (!coverId || coverId <= 0) {
    return null;
  }
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/**
 * Normalizes Open Library text fields that may be either a plain string or `{ value: string }`.
 */
export function normalizeTextField(
  field: string | { type?: string; value: string } | undefined | null,
): string | null {
  if (!field) {
    return null;
  }
  if (typeof field === 'string') {
    const trimmed = field.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof field === 'object' && typeof field.value === 'string') {
    const trimmed = field.value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

/**
 * Formats an author list for display.
 */
export function formatAuthors(authors: string[]): string {
  if (authors.length === 0) {
    return 'Автор невідомий';
  }
  if (authors.length <= 2) {
    return authors.join(', ');
  }
  return `${authors.slice(0, 2).join(', ')} та ін.`;
}

/**
 * Escapes HTML special characters to prevent XSS when building markup strings.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Builds a relative URL to the book details page.
 */
export function buildBookDetailUrl(workId: string): string {
  const params = new URLSearchParams({ id: extractWorkId(workId) });
  return `book.html?${params.toString()}`;
}
