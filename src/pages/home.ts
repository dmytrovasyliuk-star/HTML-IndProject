import { fetchFeaturedBooks } from '../api/openLibrary';
import {
  renderBooksGrid,
  renderEmptyState,
  renderErrorState,
  renderSkeletonGrid,
} from '../components/bookCard';
import { initHeader } from '../components/header';

async function loadFeaturedBooks(container: HTMLElement): Promise<void> {
  renderSkeletonGrid(container, 6);
  try {
    const books = await fetchFeaturedBooks('fiction', 6);
    if (books.length === 0) {
      renderEmptyState(
        container,
        'Добірка наразі порожня',
        'Спробуйте перейти до повного каталогу для пошуку книжок.',
      );
      return;
    }
    renderBooksGrid(container, books);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Сталася невідома помилка під час завантаження.';
    renderErrorState(container, message, () => {
      void loadFeaturedBooks(container);
    });
  }
}

function initHomePage(): void {
  initHeader();

  const featuredContainer = document.getElementById('featured-books-container');
  if (featuredContainer) {
    void loadFeaturedBooks(featuredContainer);
  }
}

document.addEventListener('DOMContentLoaded', initHomePage);
