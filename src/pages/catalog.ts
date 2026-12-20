import { GENRE_LABELS, searchBooks } from '../api/openLibrary';
import {
  renderBooksGrid,
  renderEmptyState,
  renderErrorState,
  renderSkeletonGrid,
} from '../components/bookCard';
import { initHeader } from '../components/header';
import type { GenreKey, SortOption } from '../types/book';
import { getFavorites } from '../utils/storage';

interface CatalogState {
  query: string;
  genre: GenreKey;
  sort: SortOption;
  page: number;
  favoritesOnly: boolean;
}

const VALID_GENRES = new Set<string>(Object.keys(GENRE_LABELS));
const VALID_SORTS = new Set<string>(['relevance', 'new', 'old', 'title']);

function readStateFromUrl(): CatalogState {
  const params = new URLSearchParams(window.location.search);
  const rawGenre = params.get('genre') ?? 'all';
  const rawSort = params.get('sort') ?? 'relevance';
  const rawPage = Number.parseInt(params.get('page') ?? '1', 10);

  return {
    query: params.get('q')?.trim() ?? '',
    genre: VALID_GENRES.has(rawGenre) ? (rawGenre as GenreKey) : 'all',
    sort: VALID_SORTS.has(rawSort) ? (rawSort as SortOption) : 'relevance',
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    favoritesOnly: params.get('favorites') === '1',
  };
}

function syncUrlWithState(state: CatalogState): void {
  const params = new URLSearchParams();
  if (state.query) {
    params.set('q', state.query);
  }
  if (state.genre !== 'all') {
    params.set('genre', state.genre);
  }
  if (state.sort !== 'relevance') {
    params.set('sort', state.sort);
  }
  if (state.page > 1 && !state.favoritesOnly) {
    params.set('page', String(state.page));
  }
  if (state.favoritesOnly) {
    params.set('favorites', '1');
  }

  const queryString = params.toString();
  const nextUrl = queryString
    ? `${window.location.pathname}?${queryString}`
    : window.location.pathname;
  window.history.replaceState(null, '', nextUrl);
}

function initCatalogPage(): void {
  initHeader();

  const form = document.getElementById('catalog-filters-form') as HTMLFormElement | null;
  const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
  const genreSelect = document.getElementById('genre-select') as HTMLSelectElement | null;
  const sortSelect = document.getElementById('sort-select') as HTMLSelectElement | null;
  const resetBtn = document.getElementById('reset-filters-btn') as HTMLButtonElement | null;
  const favoritesToggleBtn = document.getElementById(
    'toggle-favorites-view',
  ) as HTMLButtonElement | null;
  const statusEl = document.getElementById('results-status');
  const resultsEl = document.getElementById('catalog-results');
  const paginationEl = document.getElementById('pagination-controls');

  if (!form || !searchInput || !genreSelect || !sortSelect || !resultsEl || !paginationEl) {
    return;
  }

  let state = readStateFromUrl();
  let activeController: AbortController | null = null;

  function syncControlsFromState(): void {
    if (searchInput) searchInput.value = state.query;
    if (genreSelect) genreSelect.value = state.genre;
    if (sortSelect) sortSelect.value = state.sort;
    if (favoritesToggleBtn) {
      favoritesToggleBtn.setAttribute('aria-pressed', String(state.favoritesOnly));
    }
  }

  function renderPagination(currentPage: number, totalPages: number): void {
    if (!paginationEl) return;
    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    const maxPages = Math.min(totalPages, 100);
    paginationEl.innerHTML = `
      <button
        type="button"
        class="btn btn-secondary"
        id="prev-page-btn"
        ${currentPage <= 1 ? 'disabled' : ''}
      >
        ← Попередня
      </button>
      <span class="pagination-info">Сторінка ${currentPage} з ${maxPages}</span>
      <button
        type="button"
        class="btn btn-secondary"
        id="next-page-btn"
        ${currentPage >= maxPages ? 'disabled' : ''}
      >
        Наступна →
      </button>
    `;

    paginationEl.querySelector('#prev-page-btn')?.addEventListener('click', () => {
      if (state.page > 1) {
        state = { ...state, page: state.page - 1 };
        void refreshCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    paginationEl.querySelector('#next-page-btn')?.addEventListener('click', () => {
      if (state.page < maxPages) {
        state = { ...state, page: state.page + 1 };
        void refreshCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  function renderFavoritesList(): void {
    if (!resultsEl || !paginationEl) return;
    paginationEl.innerHTML = '';

    let favorites = getFavorites();
    const q = state.query.toLowerCase();
    if (q) {
      favorites = favorites.filter(
        (book) =>
          book.title.toLowerCase().includes(q) ||
          book.authors.some((a) => a.toLowerCase().includes(q)),
      );
    }

    if (statusEl) {
      statusEl.textContent = `Обрані книги: ${favorites.length}`;
    }

    if (favorites.length === 0) {
      renderEmptyState(
        resultsEl,
        'Список обраних книг порожній',
        'Додайте книги до обраних натиснувши кнопку «В обране» на будь-якій картці.',
      );
      return;
    }

    renderBooksGrid(resultsEl, favorites, () => {
      if (state.favoritesOnly) {
        renderFavoritesList();
      }
    });
  }

  async function refreshCatalog(): Promise<void> {
    if (!resultsEl || !paginationEl) return;
    syncUrlWithState(state);
    syncControlsFromState();

    if (state.favoritesOnly) {
      activeController?.abort();
      renderFavoritesList();
      return;
    }

    activeController?.abort();
    activeController = new AbortController();

    if (statusEl) {
      statusEl.textContent = 'Пошук книжок у Open Library...';
    }
    paginationEl.innerHTML = '';
    renderSkeletonGrid(resultsEl, 8);

    try {
      const result = await searchBooks({
        query: state.query,
        genre: state.genre,
        sort: state.sort,
        page: state.page,
        limit: 12,
        signal: activeController.signal,
      });

      if (statusEl) {
        const genreLabel = GENRE_LABELS[state.genre];
        statusEl.textContent = `Знайдено ${result.total.toLocaleString('uk-UA')} результатів (${genreLabel})`;
      }

      if (result.items.length === 0) {
        renderEmptyState(
          resultsEl,
          'Книг за вашим запитом не знайдено',
          'Спробуйте змінити пошуковий запит або обрати інший жанр.',
        );
        return;
      }

      renderBooksGrid(resultsEl, result.items);
      renderPagination(result.page, result.totalPages);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      const message = error instanceof Error ? error.message : 'Не вдалося завантажити каталог.';
      if (statusEl) {
        statusEl.textContent = 'Помилка завантаження';
      }
      renderErrorState(resultsEl, message, () => {
        void refreshCatalog();
      });
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    state = {
      ...state,
      query: searchInput.value.trim(),
      genre: genreSelect.value as GenreKey,
      sort: sortSelect.value as SortOption,
      page: 1,
    };
    void refreshCatalog();
  });

  genreSelect.addEventListener('change', () => {
    state = {
      ...state,
      genre: genreSelect.value as GenreKey,
      page: 1,
    };
    void refreshCatalog();
  });

  sortSelect.addEventListener('change', () => {
    state = {
      ...state,
      sort: sortSelect.value as SortOption,
      page: 1,
    };
    void refreshCatalog();
  });

  resetBtn?.addEventListener('click', () => {
    state = {
      query: '',
      genre: 'all',
      sort: 'relevance',
      page: 1,
      favoritesOnly: false,
    };
    void refreshCatalog();
  });

  favoritesToggleBtn?.addEventListener('click', () => {
    state = {
      ...state,
      favoritesOnly: !state.favoritesOnly,
      page: 1,
    };
    void refreshCatalog();
  });

  void refreshCatalog();
}

document.addEventListener('DOMContentLoaded', initCatalogPage);
