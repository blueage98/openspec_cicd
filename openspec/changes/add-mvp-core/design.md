## Context

The storyboard (`docs/TaskFlow_스토리보드.pdf`) already resolved most architectural ambiguity through an explicit 8-item decision log (users.team_id for 1-user-1-team membership, tasks.assignee_id separate from creator_id, PATCH /tasks/{id}/status split from PUT /tasks/{id}, stateless logout, ACME-style permission rules, qualitative NFR verification, etc.). This design document captures those decisions plus four additional resolutions made during explore mode that the storyboard left open (owner-leave handling, team-size enforcement, chat retry complexity, assignee membership validation).

Stack is user-specified: FastAPI backend (Python), Vanilla JS + Tailwind frontend, SQLite locally / Neon Postgres in production, deployed on Vercel.

## Goals / Non-Goals

**Goals:**
- Implement all 18 API endpoints (Auth 4, Team 5, Task 6, Chat 3) against the 4-table schema (`users`, `teams`, `tasks`, `messages`).
- Enforce the permission model: team-membership required for all `/teams/{id}/*` routes (403 otherwise), task delete restricted to creator-or-owner, message delete restricted to author-only (no owner override).
- Support responsive layouts (desktop side-panel / mobile hamburger+fullscreen) using the same API surface.
- Standardize error responses as `{ error: { code, message, meta? } }`.
- Support environment switching (SQLite ↔ Postgres) via `DATABASE_URL` only.

**Non-Goals:**
- Ownership transfer or team deletion flows.
- Invite-code regeneration or expiration.
- Refresh tokens / session renewal.
- i18n, timezone handling beyond KST, IE support.
- Automated performance measurement (drag latency, onboarding time) — verified qualitatively only.
- Real-time chat (websockets); polling only.

## Decisions

1. **1-user-1-team membership** — `users.team_id` (nullable FK). `NULL` forces the team-selection screen. *Alternative considered*: pure join table for multi-team membership — rejected, out of MVP scope and storyboard explicitly assumes 1:1.
2. **assignee separate from creator** — `tasks.assignee_id` (nullable FK), distinct from `tasks.creator_id`. "My tasks" filter = `WHERE assignee_id = current_user_id`, not creator. *Alternative*: reuse creator_id as assignee — rejected, doesn't match "assign work to someone else" use case.
3. **Status change via dedicated endpoint** — `PATCH /tasks/{id}/status` separate from `PUT /tasks/{id}` (title/assignee edits). Matches REST semantics and lets drag-and-drop fire a narrow, idempotent call. *Alternative*: single `PUT` handling both — rejected, conflates two different UI triggers (drag vs. modal edit) and complicates optimistic-update logic.
4. **Stateless logout** — no JWT blacklist; `POST /auth/logout` returns 200 and the client discards the token from `localStorage`. *Trade-off*: a stolen token remains valid until its 24h expiry; accepted per storyboard decision #5 (simplicity over revocation).
5. **Permission model** — owner can delete any task (creator-or-owner rule); owner can **not** delete other members' chat messages (author-only, no override) — a deliberate "community trust" asymmetry between tasks and messages. Non-members get 403 on any `/teams/{id}/*` route, read or write.
6. **Owner cannot leave the team (new decision, this change)** — `DELETE /teams/{id}/leave` returns 400/403 if the caller is `teams.owner_id`. Ownership transfer and team deletion are non-goals for MVP; blocking is simpler than building a succession flow.
7. **Team size (5/team) stays an assumption, not an enforced constraint (new decision, this change)** — `POST /teams/join` does not count existing members or reject the 6th join. Documented as a planning assumption only, per storyboard's Assumptions section language ("5명/팀 이하" is written as a working assumption, not a Constraint).
8. **Chat retry logic simplified (new decision, this change)** — client uses a fixed retry cap (3 attempts) on polling failure instead of the storyboard's exponential-backoff-to-infinity + offline message queue. Missed-message recovery still relies on the `since=` cursor resync, which alone satisfies the "0 missed messages" metric. *Rationale*: infinite retry / client-side send queue is disproportionate complexity next to the rest of the MVP's deliberately simple choices.
9. **Assignee must be a team member, enforced server-side (new decision, this change)** — `PUT /tasks/{id}` validates that `assignee_id` (if non-null) belongs to the same `team_id` as the task; otherwise 400. *Rationale*: the storyboard only shows this constraint enforced via UI dropdown (team-scoped options), which doesn't stop direct API calls from assigning a task to an outsider — a real data-integrity gap.
10. **Error format** — all 4xx/5xx responses use `{ error: { code: SCREAMING_SNAKE, message: <Korean>, meta?: {...} } }`. Codes enumerated in storyboard slide 38 (e.g., `EMAIL_TAKEN`, `INVALID_CREDENTIALS`, `TOKEN_EXPIRED`, `FORBIDDEN`, `NOT_OWNER`, `TOO_LONG`, `VALIDATION_ERROR`, `NOT_FOUND`).
11. **Environment separation** — `DATABASE_URL` env var is the only switch between local SQLite file and Neon Postgres; same FastAPI codebase deploys as Vercel Serverless Functions in production and via `uvicorn --reload` locally.
12. **Delegated to implementation** — ORM choice (SQLAlchemy/Tortoise), migration tool, test framework, frontend file structure (SPA vs MPA), CSS build approach, state management pattern. These are intentionally left open per storyboard slides 41-42.

## Risks / Trade-offs

- **[Risk]** Owner-leave block (Decision 6) may frustrate a real user who wants to abandon a team → **Mitigation**: none planned for MVP; documented as an explicit non-goal, revisit post-MVP if requested.
- **[Risk]** Unenforced team-size assumption (Decision 7) could let a team grow unbounded → **Mitigation**: acceptable for MVP; add a join-time count check later if it becomes a real constraint.
- **[Risk]** Simplified chat retry (Decision 8) is less resilient to prolonged outages than the storyboard's infinite-backoff design → **Mitigation**: `since=` resync still guarantees eventual consistency once connectivity returns; user manually retries send if 3 attempts are exhausted.
- **[Risk]** Stateless JWT (Decision 4) means no way to force-expire a compromised token before 24h → **Mitigation**: accepted trade-off per storyboard; short-lived token window bounds exposure.
- **[Risk]** SQLite-to-Postgres behavioral differences (e.g., type coercion, concurrency) could surface only in production → **Mitigation**: keep schema simple (no SQLite-specific features), test against Postgres before first deploy.

## Migration Plan

This is a greenfield implementation — no existing data or running system to migrate from. Deployment sequencing:
1. Build and test locally against SQLite.
2. Provision Neon Postgres, set `DATABASE_URL` in Vercel project settings.
3. Deploy via `git push origin main` (Vercel auto-deploys frontend + serverless backend).
4. No rollback data concerns since there is no prior production state; rollback = redeploy previous Vercel deployment.

## Open Questions

- None blocking — all storyboard ambiguities and explore-mode questions have been resolved above. Implementation-level choices (ORM, test framework, file layout) are intentionally deferred to the apply stage.
