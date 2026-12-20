// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { BookSummary } from '../src/types/book';
import { getFavorites, isFavorite, toggleFavorite } from '../src/utils/storage';

const SAMPLE_BOOK: BookSummary = {
  workKey: '/works/OL45804W',
  workId: 'OL45804W',
  title: 'Dune',
  authors: ['Frank Herbert'],
  firstPublishYear: 1965,
  coverId: 12345,
  editionCount: 50,
  subjects: ['Science fiction'],
  rating: 4.5,
};

describe('storage utilities', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts with an empty favorites list', () => {
    expect(getFavorites()).toEqual([]);
    expect(isFavorite('OL45804W')).toBe(false);
  });

  it('adds and removes a book from favorites', () => {
    const addedResult = toggleFavorite(SAMPLE_BOOK);
    expect(addedResult.added).toBe(true);
    expect(addedResult.favorites).toHaveLength(1);
    expect(isFavorite('OL45804W')).toBe(true);

    const removedResult = toggleFavorite(SAMPLE_BOOK);
    expect(removedResult.added).toBe(false);
    expect(removedResult.favorites).toHaveLength(0);
    expect(isFavorite('OL45804W')).toBe(false);
  });
});
