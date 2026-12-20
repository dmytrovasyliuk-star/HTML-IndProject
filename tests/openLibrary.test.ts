import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  fetchBookDetails,
  mapSearchDocToBookSummary,
  searchBooks,
} from '../src/api/openLibrary';

describe('Open Library API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps search doc to BookSummary with defaults', () => {
    const summary = mapSearchDocToBookSummary({
      key: '/works/OL123W',
      title: '  Kobzar  ',
      author_name: ['Taras Shevchenko'],
      first_publish_year: 1840,
      cover_i: 555,
      edition_count: 12,
      ratings_average: 4.86,
    });

    expect(summary).toEqual({
      workKey: '/works/OL123W',
      workId: 'OL123W',
      title: 'Kobzar',
      authors: ['Taras Shevchenko'],
      firstPublishYear: 1840,
      coverId: 555,
      editionCount: 12,
      subjects: [],
      rating: 4.9,
    });
  });

  it('parses searchBooks response from mocked fetch', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        numFound: 1,
        start: 0,
        docs: [
          {
            key: '/works/OL1W',
            title: 'Test Book',
            author_name: ['Author One'],
            first_publish_year: 2020,
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await searchBooks({
      query: 'Test',
      genre: 'all',
      sort: 'relevance',
      page: 1,
      limit: 12,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result.total).toBe(1);
    expect(result.items[0]?.title).toBe('Test Book');
  });

  it('throws ApiError on non-OK HTTP status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      }),
    );

    await expect(fetchBookDetails('OL1W')).rejects.toBeInstanceOf(ApiError);
  });
});
