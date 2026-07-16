/**
 * Theme resolution priority: explicit user choice (localStorage.theme) > OS
 * `prefers-color-scheme`. The initial class is already applied by the inline
 * blocking script in <head> (before this file loads) to avoid a flash of the
 * wrong theme; this module only wires up the toggle button and keeps things
 * in sync afterward.
 */
function applyTheme(isDark) {
  document.documentElement.classList.toggle("dark", isDark);
  document.querySelectorAll("[data-theme-icon]").forEach((el) => {
    el.textContent = isDark ? "☀" : "🌙";
  });
  document.querySelectorAll("[data-theme-toggle]").forEach((el) => {
    el.setAttribute("aria-label", isDark ? "라이트 모드로 전환" : "다크 모드로 전환");
  });
}

function currentIsDark() {
  return document.documentElement.classList.contains("dark");
}

function initThemeToggle() {
  applyTheme(currentIsDark());

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = !currentIsDark();
      localStorage.setItem("theme", next ? "dark" : "light");
      applyTheme(next);
    });
  });

  // Keep auto-mode users (no explicit choice stored) in sync with OS changes.
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      if (!localStorage.getItem("theme")) {
        applyTheme(e.matches);
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", initThemeToggle);
