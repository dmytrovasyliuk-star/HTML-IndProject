import type { BookSummary } from '../types/book';

const FAVORITES_KEY = 'book_catalog_favorites_v1';
const THEME_KEY = 'book_catalog_theme_v1';

export type ThemeMode = 'light' | 'dark';

/**
 * Reads saved favorite books from localStorage safely.
 */
export function getFavorites(): BookSummary[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is BookSummary =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as BookSummary).workId === 'string' &&
        typeof (item as BookSummary).title === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Persists favorite books to localStorage.
 */
export function saveFavorites(favorites: BookSummary[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Checks whether a book is currently in the favorites list.
 */
export function isFavorite(workId: string): boolean {
  return getFavorites().some((book) => book.workId === workId);
}

/**
 * Toggles a book in the favorites list and returns the updated list and new state.
 */
export function toggleFavorite(book: BookSummary): {
  favorites: BookSummary[];
  added: boolean;
} {
  const current = getFavorites();
  const exists = current.some((item) => item.workId === book.workId);
  const updated = exists
    ? current.filter((item) => item.workId !== book.workId)
    : [book, ...current];
  saveFavorites(updated);
  return { favorites: updated, added: !exists };
}

/**
 * Reads the persisted theme or falls back to system preference.
 */
export function getPreferredTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

/**
 * Saves the selected theme to localStorage.
 */
export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
