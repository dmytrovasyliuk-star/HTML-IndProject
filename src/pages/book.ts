import { fetchBookDetails } from '../api/openLibrary';
import { renderErrorState } from '../components/bookCard';
import { initHeader, updateFavoritesBadge } from '../components/header';
import type { BookDetails, BookSummary } from '../types/book';
import { escapeHtml, getCoverUrl } from '../utils/format';
import { isFavorite, toggleFavorite } from '../utils/storage';

function toBookSummary(details: BookDetails): BookSummary {
  return {
    workKey: details.workKey,
    workId: details.workId,
    title: details.title,
    authors: details.authors.map((a) => a.name),
    firstPublishYear: details.firstPublishDate
      ? Number.parseInt(details.firstPublishDate, 10) || null
      : null,
    coverId: details.coverId,
    editionCount: null,
    subjects: details.subjects.slice(0, 4),
    rating: null,
  };
}

function renderDetailSkeleton(container: HTMLElement): void {
  container.setAttribute('aria-busy', 'true');
  container.innerHTML = `
    <div class="book-detail-layout" aria-hidden="true">
      <div class="skeleton-card">
        <div class="skeleton-box skeleton-cover"></div>
      </div>
      <div class="detail-content">
        <div class="skeleton-box skeleton-line"></div>
        <div class="skeleton-box skeleton-line short" style="margin-top: 1rem;"></div>
        <div class="skeleton-box skeleton-line" style="margin-top: 2rem; height: 6rem;"></div>
      </div>
    </div>
  `;
}

function renderBookDetails(container: HTMLElement, details: BookDetails): void {
  container.setAttribute('aria-busy', 'false');
  document.title = `${details.title} — Читальня`;

  const breadcrumbTitle = document.getElementById('breadcrumb-title');
  if (breadcrumbTitle) {
    breadcrumbTitle.textContent = details.title;
  }

  const coverUrl = getCoverUrl(details.coverId, 'L');
  const favorite = isFavorite(details.workId);
  const authorNames =
    details.authors.length > 0 ? details.authors.map((a) => a.name).join(', ') : 'Автор невідомий';

  const coverMarkup = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="Обкладинка книги «${escapeHtml(details.title)}»" />`
    : `<div class="book-cover-placeholder" style="aspect-ratio: 2 / 3;" aria-hidden="true">
        <span>📖</span>
        <span>Обкладинка відсутня</span>
      </div>`;

  const subjectsMarkup =
    details.subjects.length > 0
      ? `<section class="detail-section" aria-labelledby="subjects-heading">
          <h2 id="subjects-heading">Теми та жанри</h2>
          <ul class="tag-list">
            ${details.subjects
              .map(
                (subject) =>
                  `<li><a class="tag-link" href="catalog.html?q=${encodeURIComponent(subject)}">${escapeHtml(subject)}</a></li>`,
              )
              .join('')}
          </ul>
        </section>`
      : '';

  const authorsBioMarkup = details.authors.some((a) => a.bio)
    ? `<section class="detail-section" aria-labelledby="authors-heading">
        <h2 id="authors-heading">Про автора</h2>
        ${details.authors
          .filter((a) => a.bio)
          .map(
            (a) => `
            <div>
              <h3>${escapeHtml(a.name)}</h3>
              <p>${escapeHtml(a.bio ?? '')}</p>
            </div>`,
          )
          .join('')}
      </section>`
    : '';

  container.innerHTML = `
    <article class="book-detail-layout">
      <div class="detail-cover-card">
        ${coverMarkup}
      </div>

      <div class="detail-content">
        <h1 class="detail-title">${escapeHtml(details.title)}</h1>
        <p class="detail-authors">
          ${escapeHtml(authorNames)}
          ${details.firstPublishDate ? ` · Перше видання: ${escapeHtml(details.firstPublishDate)}` : ''}
        </p>

        <div class="detail-actions">
          <button
            type="button"
            class="btn btn-secondary"
            id="detail-favorite-btn"
            aria-pressed="${String(favorite)}"
          >
            ${favorite ? '★ В обраному' : '☆ Додати в обране'}
          </button>
          <a
            class="btn btn-primary"
            href="${escapeHtml(details.openLibraryUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            Відкрити на Open Library ↗
          </a>
          <a class="btn btn-secondary" href="catalog.html">← Повернутися до каталогу</a>
        </div>

        <section class="detail-section" aria-labelledby="description-heading">
          <h2 id="description-heading">Опис</h2>
          <p>${escapeHtml(details.description ?? 'Опис для цього видання наразі відсутній у базі Open Library.')}</p>
        </section>

        ${subjectsMarkup}
        ${authorsBioMarkup}
      </div>
    </article>
  `;

  const favBtn = document.getElementById('detail-favorite-btn') as HTMLButtonElement | null;
  favBtn?.addEventListener('click', () => {
    const { added } = toggleFavorite(toBookSummary(details));
    favBtn.setAttribute('aria-pressed', String(added));
    favBtn.textContent = added ? '★ В обраному' : '☆ Додати в обране';
    updateFavoritesBadge();
  });
}

async function loadBookPage(container: HTMLElement, workId: string): Promise<void> {
  renderDetailSkeleton(container);
  try {
    const details = await fetchBookDetails(workId);
    renderBookDetails(container, details);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Не вдалося завантажити інформацію про книгу.';
    renderErrorState(container, message, () => {
      void loadBookPage(container, workId);
    });
  }
}

function initBookPage(): void {
  initHeader();

  const container = document.getElementById('book-detail-container');
  if (!container) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const workId = params.get('id')?.trim() ?? '';

  if (!workId) {
    renderErrorState(container, 'Не передано ідентифікатор книги. Оберіть книгу з каталогу.');
    return;
  }

  void loadBookPage(container, workId);
}

document.addEventListener('DOMContentLoaded', initBookPage);
