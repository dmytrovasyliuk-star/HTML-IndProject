import type { BookSummary } from '../types/book';
import { buildBookDetailUrl, escapeHtml, formatAuthors, getCoverUrl } from '../utils/format';
import { isFavorite, toggleFavorite } from '../utils/storage';
import { updateFavoritesBadge } from './header';

export function renderSkeletonGrid(container: HTMLElement, count = 6): void {
  container.setAttribute('aria-busy', 'true');
  const cards = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-box skeleton-cover"></div>
        <div class="skeleton-body">
          <div class="skeleton-box skeleton-line"></div>
          <div class="skeleton-box skeleton-line short"></div>
          <div class="skeleton-box skeleton-line short"></div>
        </div>
      </div>`,
    )
    .join('');

  container.innerHTML = `<div class="books-grid">${cards}</div>`;
}

export function renderErrorState(
  container: HTMLElement,
  message: string,
  onRetry?: () => void,
): void {
  container.setAttribute('aria-busy', 'false');
  container.innerHTML = `
    <div class="state-box state-box--error" role="alert">
      <h2>Не вдалося завантажити дані</h2>
      <p>${escapeHtml(message)}</p>
      ${
        onRetry
          ? '<button type="button" class="btn btn-primary" id="retry-action-btn">Спробувати ще раз</button>'
          : ''
      }
    </div>
  `;

  if (onRetry) {
    const retryBtn = container.querySelector('#retry-action-btn');
    retryBtn?.addEventListener('click', onRetry);
  }
}

export function renderEmptyState(container: HTMLElement, title: string, description: string): void {
  container.setAttribute('aria-busy', 'false');
  container.innerHTML = `
    <div class="state-box">
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(description)}</p>
    </div>
  `;
}

export function createBookCardElement(
  book: BookSummary,
  onFavoriteChange?: (workId: string, added: boolean) => void,
): HTMLElement {
  const article = document.createElement('article');
  article.className = 'book-card';

  const detailUrl = buildBookDetailUrl(book.workId);
  const coverUrl = getCoverUrl(book.coverId, 'M');
  const favorite = isFavorite(book.workId);
  const authorsText = formatAuthors(book.authors);

  const coverHtml = coverUrl
    ? `<img
        class="book-cover"
        src="${escapeHtml(coverUrl)}"
        alt="Обкладинка книги «${escapeHtml(book.title)}»"
        loading="lazy"
      />`
    : `<div class="book-cover-placeholder" aria-hidden="true">
        <span>📖</span>
        <span>Без обкладинки</span>
      </div>`;

  const metaParts: string[] = [];
  if (book.firstPublishYear) {
    metaParts.push(`<span class="meta-pill">${book.firstPublishYear} р.</span>`);
  }
  if (book.editionCount) {
    metaParts.push(`<span class="meta-pill">${book.editionCount} вид.</span>`);
  }
  if (book.rating) {
    metaParts.push(`<span class="meta-pill">★ ${book.rating}</span>`);
  }

  article.innerHTML = `
    <a class="book-cover-wrap" href="${escapeHtml(detailUrl)}" tabindex="-1" aria-hidden="true">
      ${coverHtml}
    </a>
    <div class="book-card-body">
      <h3 class="book-card-title">
        <a href="${escapeHtml(detailUrl)}">${escapeHtml(book.title)}</a>
      </h3>
      <p class="book-card-author">${escapeHtml(authorsText)}</p>
      ${metaParts.length > 0 ? `<div class="book-card-meta">${metaParts.join('')}</div>` : ''}
      <div class="book-card-actions">
        <a class="btn btn-secondary" href="${escapeHtml(detailUrl)}">Детальніше</a>
        <button
          type="button"
          class="btn btn-secondary js-favorite-btn"
          aria-pressed="${String(favorite)}"
          aria-label="${
            favorite
              ? `Прибрати «${escapeHtml(book.title)}» з обраних`
              : `Додати «${escapeHtml(book.title)}» до обраних`
          }"
        >
          ${favorite ? '★ В обраному' : '☆ В обране'}
        </button>
      </div>
    </div>
  `;

  const favBtn = article.querySelector('.js-favorite-btn') as HTMLButtonElement | null;
  favBtn?.addEventListener('click', () => {
    const { added } = toggleFavorite(book);
    favBtn.setAttribute('aria-pressed', String(added));
    favBtn.textContent = added ? '★ В обраному' : '☆ В обране';
    favBtn.setAttribute(
      'aria-label',
      added ? `Прибрати «${book.title}» з обраних` : `Додати «${book.title}» до обраних`,
    );
    updateFavoritesBadge();
    onFavoriteChange?.(book.workId, added);
  });

  return article;
}

export function renderBooksGrid(
  container: HTMLElement,
  books: BookSummary[],
  onFavoriteChange?: (workId: string, added: boolean) => void,
): void {
  container.setAttribute('aria-busy', 'false');
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'books-grid';

  for (const book of books) {
    grid.appendChild(createBookCardElement(book, onFavoriteChange));
  }

  container.appendChild(grid);
}
