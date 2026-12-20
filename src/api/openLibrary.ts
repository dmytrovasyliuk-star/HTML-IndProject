import type {
  BookAuthorInfo,
  BookDetails,
  BookSummary,
  GenreKey,
  OpenLibraryAuthorResponse,
  OpenLibrarySearchDoc,
  OpenLibrarySearchResponse,
  OpenLibrarySubjectResponse,
  OpenLibraryWorkResponse,
  SearchBooksParams,
  SearchBooksResult,
  SortOption,
} from '../types/book';
import { extractWorkId, normalizeTextField } from '../utils/format';

const BASE_URL = 'https://openlibrary.org';

export const GENRE_LABELS: Record<GenreKey, string> = {
  all: 'Усі жанри',
  fiction: 'Художня література',
  science_fiction: 'Наукова фантастика',
  fantasy: 'Фентезі',
  mystery: 'Детектив',
  history: 'Історія',
  science: 'Наука',
  programming: 'Програмування',
};

const GENRE_SUBJECT_MAP: Record<Exclude<GenreKey, 'all'>, string> = {
  fiction: 'fiction',
  science_fiction: 'science_fiction',
  fantasy: 'fantasy',
  mystery: 'mystery',
  history: 'history',
  science: 'science',
  programming: 'programming',
};

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      'Не вдалося підключитися до Open Library API. Перевірте інтернет-з’єднання та спробуйте ще раз.',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      `Сервер Open Library повернув помилку (${response.status}). Спробуйте пізніше.`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

export function mapSearchDocToBookSummary(doc: OpenLibrarySearchDoc): BookSummary {
  return {
    workKey: doc.key,
    workId: extractWorkId(doc.key),
    title: doc.title?.trim() || 'Без назви',
    authors: doc.author_name?.filter(Boolean) ?? [],
    firstPublishYear: doc.first_publish_year ?? null,
    coverId: doc.cover_i ?? null,
    editionCount: doc.edition_count ?? null,
    subjects: (doc.subject ?? []).slice(0, 4),
    rating:
      typeof doc.ratings_average === 'number' ? Math.round(doc.ratings_average * 10) / 10 : null,
  };
}

function mapSortParam(sort: SortOption): string | undefined {
  switch (sort) {
    case 'new':
      return 'new';
    case 'old':
      return 'old';
    case 'title':
      return 'title';
    case 'relevance':
    default:
      return undefined;
  }
}

/**
 * Searches books via Open Library Search API with support for query, genre, sorting, and pagination.
 */
export async function searchBooks({
  query,
  genre,
  sort,
  page,
  limit = 12,
  signal,
}: SearchBooksParams): Promise<SearchBooksResult> {
  const trimmedQuery = query.trim();
  const params = new URLSearchParams();

  if (trimmedQuery && genre !== 'all') {
    params.set('q', trimmedQuery);
    params.set('subject', GENRE_SUBJECT_MAP[genre]);
  } else if (trimmedQuery) {
    params.set('q', trimmedQuery);
  } else if (genre !== 'all') {
    params.set('subject', GENRE_SUBJECT_MAP[genre]);
  } else {
    params.set('q', 'bestseller OR classic literature');
  }

  const sortParam = mapSortParam(sort);
  if (sortParam) {
    params.set('sort', sortParam);
  }

  params.set('page', String(page));
  params.set('limit', String(limit));
  params.set(
    'fields',
    'key,title,author_name,author_key,first_publish_year,cover_i,edition_count,subject,ratings_average',
  );

  const url = `${BASE_URL}/search.json?${params.toString()}`;
  const data = await fetchJson<OpenLibrarySearchResponse>(url, signal);

  const items = data.docs
    .filter((doc) => Boolean(doc.key && doc.title))
    .map(mapSearchDocToBookSummary);

  const total = data.numFound ?? items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

/**
 * Fetches curated/featured books for the home page using Open Library Subject API.
 */
export async function fetchFeaturedBooks(
  subject = 'fiction',
  limit = 6,
  signal?: AbortSignal,
): Promise<BookSummary[]> {
  const url = `${BASE_URL}/subjects/${encodeURIComponent(subject)}.json?limit=${limit}`;
  const data = await fetchJson<OpenLibrarySubjectResponse>(url, signal);

  return (data.works ?? []).map((work) => ({
    workKey: work.key,
    workId: extractWorkId(work.key),
    title: work.title?.trim() || 'Без назви',
    authors: (work.authors ?? []).map((a) => a.name).filter(Boolean),
    firstPublishYear: work.first_publish_year ?? null,
    coverId: work.cover_id ?? null,
    editionCount: work.edition_count ?? null,
    subjects: (work.subject ?? []).slice(0, 4),
    rating: null,
  }));
}

/**
 * Fetches full details for a single book work and its authors.
 */
export async function fetchBookDetails(
  rawWorkId: string,
  signal?: AbortSignal,
): Promise<BookDetails> {
  const workId = extractWorkId(rawWorkId);
  if (!workId) {
    throw new ApiError('Не вказано ідентифікатор книги.');
  }

  const workUrl = `${BASE_URL}/works/${encodeURIComponent(workId)}.json`;
  const work = await fetchJson<OpenLibraryWorkResponse>(workUrl, signal);

  const authorKeys = (work.authors ?? [])
    .map((entry) => entry.author?.key)
    .filter((key): key is string => Boolean(key))
    .slice(0, 4);

  const authors: BookAuthorInfo[] = await Promise.all(
    authorKeys.map(async (authorKey) => {
      try {
        const author = await fetchJson<OpenLibraryAuthorResponse>(
          `${BASE_URL}${authorKey}.json`,
          signal,
        );
        return {
          key: author.key,
          name: author.name?.trim() || 'Автор невідомий',
          bio: normalizeTextField(author.bio),
        };
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw error;
        }
        return {
          key: authorKey,
          name: 'Автор невідомий',
          bio: null,
        };
      }
    }),
  );

  const coverId = work.covers?.find((id) => typeof id === 'number' && id > 0) ?? null;

  return {
    workKey: work.key,
    workId,
    title: work.title?.trim() || 'Без назви',
    description: normalizeTextField(work.description),
    coverId,
    firstPublishDate: work.first_publish_date?.trim() || null,
    subjects: (work.subjects ?? []).slice(0, 12),
    authors,
    openLibraryUrl: `${BASE_URL}/works/${encodeURIComponent(workId)}`,
  };
}
