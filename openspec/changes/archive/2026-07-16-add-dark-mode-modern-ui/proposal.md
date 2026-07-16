## Why

TaskFlow's current UI is a functional but plain light-only Tailwind default look (flat slate/white palette, no elevation or motion). Users increasingly expect a dark-mode option and a more polished, modern visual language. This is a presentation-layer upgrade with no backend or data-model impact.

## What Changes

- Add a dark mode that follows the OS `prefers-color-scheme` by default, with a manual toggle that overrides and persists the choice in `localStorage`.
- Apply the dark/light theme consistently across all 9 screens (signup, login, team-select, kanban desktop/mobile, chat, members, modals, forbidden view).
- Refresh the visual style to feel more modern: refined color palette (light + dark variants), consistent spacing/radius/shadow scale, subtle transitions on hover/focus/theme-switch, improved typography hierarchy.
- No changes to API contracts, data model, or functional behavior of any existing capability — this is styling and a new theme-preference capability only.

## Capabilities

### New Capabilities
- `ui-theme`: light/dark theme detection, manual toggle, and persistence of the user's theme preference across page loads

### Modified Capabilities
(none — existing capabilities' functional requirements are unchanged; only visual presentation changes, which is implementation detail, not a spec-level requirement change)

## Impact

- **Frontend only**: `frontend/*.html`, `frontend/js/*.js` (new `js/theme.js`), `frontend/vendor/tailwind.js` config (dark mode variant strategy), no backend (`backend/`) changes.
- No API, database, or deployment impact.
- Note: `openspec/specs/` is currently empty — the capability specs from the archived `add-mvp-core` change were never synced to main specs. This proposal's `ui-theme` spec will be the first entry there; syncing the earlier archived specs is a separate follow-up, not part of this change.
