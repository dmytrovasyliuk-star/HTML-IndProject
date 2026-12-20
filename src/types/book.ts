export type SortOption = 'relevance' | 'new' | 'old' | 'title';

export type GenreKey =
  | 'all'
  | 'fiction'
  | 'science_fiction'
  | 'fantasy'
  | 'mystery'
  | 'history'
  | 'science'
  | 'programming';

export interface OpenLibrarySearchDoc {
  key: string;
  title: string;
  author_name?: string[];
  author_key?: string[];
  first_publish_year?: number;
  cover_i?: number;
  edition_count?: number;
  subject?: string[];
  language?: string[];
  ratings_average?: number;
  ratings_count?: number;
}

export interface OpenLibrarySearchResponse {
  numFound: number;
  start: number;
  docs: OpenLibrarySearchDoc[];
}

export interface OpenLibrarySubjectWork {
  key: string;
  title: string;
  authors?: Array<{ key: string; name: string }>;
  first_publish_year?: number;
  cover_id?: number;
  edition_count?: number;
  subject?: string[];
}

export interface OpenLibrarySubjectResponse {
  name: string;
  work_count: number;
  works: OpenLibrarySubjectWork[];
}

export interface OpenLibraryWorkResponse {
  key: string;
  title: string;
  description?: string | { type?: string; value: string };
  covers?: number[];
  subjects?: string[];
  first_publish_date?: string;
  authors?: Array<{
    author?: { key: string };
    type?: { key: string };
  }>;
}

export interface OpenLibraryAuthorResponse {
  key: string;
  name: string;
  bio?: string | { type?: string; value: string };
  birth_date?: string;
  death_date?: string;
}

export interface BookSummary {
  workKey: string;
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  coverId: number | null;
  editionCount: number | null;
  subjects: string[];
  rating: number | null;
}

export interface BookAuthorInfo {
  key: string;
  name: string;
  bio: string | null;
}

export interface BookDetails {
  workKey: string;
  workId: string;
  title: string;
  description: string | null;
  coverId: number | null;
  firstPublishDate: string | null;
  subjects: string[];
  authors: BookAuthorInfo[];
  openLibraryUrl: string;
}

export interface SearchBooksParams {
  query: string;
  genre: GenreKey;
  sort: SortOption;
  page: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface SearchBooksResult {
  items: BookSummary[];
  total: number;
  page: number;
  totalPages: number;
}
