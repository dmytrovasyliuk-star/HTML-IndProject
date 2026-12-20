import { getFavorites, getPreferredTheme, saveTheme, type ThemeMode } from '../utils/storage';

function applyTheme(theme: ThemeMode, toggleBtn: HTMLButtonElement | null): void {
  document.documentElement.setAttribute('data-theme', theme);
  if (toggleBtn) {
    const isDark = theme === 'dark';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.textContent = isDark ? '☀️ Світла' : '🌙 Темна';
  }
}

export function updateFavoritesBadge(): void {
  const badge = document.getElementById('nav-favorites-count');
  if (badge) {
    badge.textContent = String(getFavorites().length);
  }
}

export function initHeader(): void {
  const toggleBtn = document.getElementById('theme-toggle') as HTMLButtonElement | null;
  let currentTheme = getPreferredTheme();
  applyTheme(currentTheme, toggleBtn);

  toggleBtn?.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    saveTheme(currentTheme);
    applyTheme(currentTheme, toggleBtn);
  });

  updateFavoritesBadge();
}
