import { describe, expect, it } from 'vitest';
import {
  buildBookDetailUrl,
  escapeHtml,
  extractWorkId,
  formatAuthors,
  getCoverUrl,
  normalizeTextField,
} from '../src/utils/format';

describe('format utilities', () => {
  it('extracts work ID from full work key or bare ID', () => {
    expect(extractWorkId('/works/OL45804W')).toBe('OL45804W');
    expect(extractWorkId('works/OL45804W')).toBe('OL45804W');
    expect(extractWorkId('OL45804W')).toBe('OL45804W');
  });

  it('builds Open Library cover URL or returns null for invalid IDs', () => {
    expect(getCoverUrl(12345, 'M')).toBe('https://covers.openlibrary.org/b/id/12345-M.jpg');
    expect(getCoverUrl(999, 'L')).toBe('https://covers.openlibrary.org/b/id/999-L.jpg');
    expect(getCoverUrl(null)).toBeNull();
    expect(getCoverUrl(0)).toBeNull();
  });

  it('normalizes string and object text fields', () => {
    expect(normalizeTextField('  Hello world  ')).toBe('Hello world');
    expect(normalizeTextField({ type: '/type/text', value: '  Book bio  ' })).toBe('Book bio');
    expect(normalizeTextField('   ')).toBeNull();
    expect(normalizeTextField(undefined)).toBeNull();
  });

  it('formats author lists with Ukrainian fallback and truncation', () => {
    expect(formatAuthors([])).toBe('Автор невідомий');
    expect(formatAuthors(['Frank Herbert'])).toBe('Frank Herbert');
    expect(formatAuthors(['Author A', 'Author B'])).toBe('Author A, Author B');
    expect(formatAuthors(['Author A', 'Author B', 'Author C'])).toBe('Author A, Author B та ін.');
  });

  it('escapes HTML special characters safely', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );
  });

  it('builds book detail URL with encoded ID', () => {
    expect(buildBookDetailUrl('/works/OL45804W')).toBe('book.html?id=OL45804W');
  });
});
