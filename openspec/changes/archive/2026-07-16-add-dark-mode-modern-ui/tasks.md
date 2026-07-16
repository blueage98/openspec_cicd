## 1. Theme Infrastructure

- [x] 1.1 Configure `tailwind.config = { darkMode: 'class', ... }` global before `vendor/tailwind.js` loads on every HTML page
- [x] 1.2 Create `frontend/js/theme.js` with `initThemeToggle()`: resolves theme (stored > OS `prefers-color-scheme`), toggle click handler, `localStorage.theme` persistence, live `matchMedia` change listener for auto mode
- [x] 1.3 Add the small inline FOUC-prevention blocking script to `<head>` of every HTML page (before the Tailwind script tag)
- [x] 1.4 Add a theme toggle button (sun/moon icon) markup to each page and wire it to `initThemeToggle()`

## 2. Auth & Team-Select Screens Restyle

- [x] 2.1 Restyle `signup.html` (dark variants + modern spacing/radius/shadow/transitions) + add theme toggle
- [x] 2.2 Restyle `login.html` + add theme toggle
- [x] 2.3 Restyle `team-select.html` (create-team card, join-team card, notice banner) + add theme toggle

## 3. App Shell Restyle (Desktop)

- [x] 3.1 Restyle desktop header (nav tabs, team name, user email, logout) with dark variants + add theme toggle next to logout
- [x] 3.2 Restyle kanban 3-column board (columns, cards, filter buttons, empty states) with dark variants
- [x] 3.3 Update `kanban.js` dynamic class toggling (active filter button, drag-over highlight) to include matching dark-mode classes
- [x] 3.4 Restyle task detail modal, delete-confirmation modal with dark variants
- [x] 3.5 Restyle chat view (message bubbles, input, char counter, status line) with dark variants
- [x] 3.6 Restyle members list panel with dark variants
- [x] 3.7 Restyle 403 forbidden view with dark variants

## 4. App Shell Restyle (Mobile)

- [x] 4.1 Restyle mobile header + hamburger menu with dark variants + add theme toggle inside the menu
- [x] 4.2 Restyle mobile single-column kanban board + column indicator + FAB button with dark variants
- [x] 4.3 Restyle mobile status-change menu with dark variants
- [x] 4.4 Verify mobile chat fullscreen view dark variants (shares markup with desktop chat view)

## 5. Verification

- [x] 5.1 Playwright: verify toggle switches theme instantly and persists across a page reload, on both an auth page and the app shell
- [x] 5.2 Playwright: verify auto mode follows OS preference when no explicit choice has been made (emulate `prefers-color-scheme`), including live switching without reload
- [x] 5.3 Playwright screenshots: visually confirm no unstyled/light-mode flash on load when dark is active, across at least 3 representative screens
- [x] 5.4 Manual/Playwright pass confirming all existing functional flows (signup, login, kanban CRUD, chat, members) still work unchanged after the restyle
