## Context

The frontend is a Vanilla JS + Tailwind app (`frontend/*.html`, `frontend/js/*.js`) using a self-vendored copy of the Tailwind Play CDN build (`frontend/vendor/tailwind.js`, pinned v3.4.16, downloaded locally after the CDN's CORS/SRI limitations surfaced during the MVP build). All styling today is hardcoded light-mode utility classes (`bg-white`, `bg-slate-50`, `text-slate-800`, etc.) with no dark variants and a fairly flat, default-Tailwind look across all 9 screens.

## Goals / Non-Goals

**Goals:**
- Add a working dark mode toggle (light / dark / system-auto) that persists across page loads and applies instantly on load with no flash of unstyled/wrong-theme content (FOUC).
- Refresh the visual language to feel more modern: refined palette, consistent elevation (shadows), consistent corner radius, subtle transitions — without changing any interactive behavior or DOM structure that `js/*.js` logic depends on (element IDs, classes used as JS hooks stay stable).
- Apply the theme consistently across every screen: signup, login, team-select, app shell (kanban desktop/mobile, chat, members, modals, forbidden view).

**Non-Goals:**
- No backend, API, or data-model changes.
- No new build tooling (still no bundler/npm build step — stays consistent with the MVP's "vanilla JS + CDN Tailwind, no build" decision).
- No per-user server-persisted theme preference (client-only via `localStorage`, matching the app's existing client-only auth-token storage pattern).
- No redesign of layout/information architecture — same screens, same components, restyled.

## Decisions

1. **Tailwind class-based dark mode (`darkMode: 'class'`)** — configured via `tailwind.config = { darkMode: 'class', ... }` set as a global *before* `vendor/tailwind.js` loads (the Play-CDN build reads `window.tailwind.config` on init). A `dark` class on `<html>` toggles all `dark:` variant utilities across the app. *Alternative considered*: `prefers-color-scheme` media-only strategy — rejected because it can't support a manual override toggle, which the proposal requires.

2. **Theme resolution priority: explicit user choice > OS preference** — `localStorage.theme` holds `'light' | 'dark'` when the user has explicitly toggled; absence of that key means "follow system," resolved via `matchMedia('(prefers-color-scheme: dark)')`. A `matchMedia` change listener keeps auto-mode users in sync live if their OS theme changes while the tab is open.

3. **FOUC prevention via a tiny inline blocking script in `<head>`** — each HTML page gets a small inline `<script>` (before the Tailwind CDN script tag) that reads `localStorage.theme` / `matchMedia` synchronously and sets `document.documentElement.classList.add('dark')` immediately, so the correct theme is applied before first paint. The full toggle logic (click handler, persistence, live system-change listener) lives in a shared `frontend/js/theme.js` loaded normally afterward.

4. **Shared theme module, not per-page duplication** — `js/theme.js` exports `initThemeToggle()` (wires up the toggle button present on every page) and is included on all 6 HTML pages, mirroring how `js/api.js` is already shared. The inline blocking snippet in `<head>` is unavoidable duplication (it must run before any shared script loads) but is kept to ~5 lines.

5. **Modern style refresh, scoped to Tailwind utility classes only** — introduce a small consistent set of tokens applied via utility classes (no custom CSS beyond what's needed for the toggle icon swap):
   - Accent: indigo-600/500 (light) → indigo-400/500 (dark), slightly more saturated than the MVP's default indigo.
   - Elevation: replace flat `shadow` with `shadow-sm` + `dark:shadow-none dark:ring-1 dark:ring-white/10` (rings read better than shadows on dark backgrounds).
   - Radius: standardize on `rounded-lg` for cards/inputs/buttons, `rounded-xl` for modals (was inconsistently `rounded-md`/`rounded-xl` mixed).
   - Motion: add `transition-colors duration-200` to interactive elements (buttons, cards, inputs) and to `<html>` for the theme switch itself, so toggling doesn't feel abrupt.
   - Surfaces: light `bg-slate-50`/`bg-white` ↔ dark `dark:bg-slate-900`/`dark:bg-slate-800`, text `text-slate-800` ↔ `dark:text-slate-100`, borders `border-slate-200` ↔ `dark:border-slate-700`.

6. **Toggle placement** — a sun/moon icon button added next to "로그아웃" in the desktop header and inside the mobile hamburger menu (`app.html`), and near the "로그인/회원가입" links on the auth pages (`login.html`, `signup.html`, `team-select.html`) — every page a user can land on gets a toggle, not just the main app shell.

## Risks / Trade-offs

- **[Risk]** Retrofitting `dark:` variants across ~9 files by hand is mechanical and error-prone (easy to miss a class) → **Mitigation**: go file-by-file, verify each screen visually via Playwright screenshot in both themes before marking its task done.
- **[Risk]** The Play-CDN Tailwind build re-compiles styles client-side on every class change; toggling dark mode triggers a re-scan, which could show a brief flash on very slow devices → **Mitigation**: acceptable trade-off given the MVP's no-build-step constraint; not noticeable in practice since the compiler is fast and scoped to changed classes.
- **[Risk]** JS logic in `kanban.js`/`chat.js` that toggles classes dynamically (e.g., `bg-indigo-100`/`text-indigo-700` for active filter buttons) needs matching dark-mode counterparts added at the same call sites, or those dynamic states will look wrong in dark mode → **Mitigation**: explicitly listed as its own task group in tasks.md so it isn't missed by only updating static HTML.

## Migration Plan

Frontend-only, no data migration. Rollout is just deploying updated static files — reversible by reverting the commit, no server-side coordination needed.

## Open Questions

- None blocking. Exact accent color values are a design judgment call made during implementation, not a decision requiring user sign-off before starting.
