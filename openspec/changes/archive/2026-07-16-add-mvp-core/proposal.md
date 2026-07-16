## Why

TaskFlow currently has no implementation — only a 42-slide storyboard (`docs/TaskFlow_스토리보드.pdf`) describing the target MVP. We need to turn that storyboard into a working product: a small team can sign up, form a team, track tasks on a kanban board, and coordinate over a lightweight team chat.

## What Changes

- Add user auth: signup, login, logout (stateless), current-user lookup, JWT-based session (24h expiry, no refresh token).
- Add team management: create team (auto-generates invite code), join team via invite code, list team members, leave team (owner cannot leave without transferring or deleting the team first — **out of scope for MVP, so ownership transfer is not implemented; owner leave is blocked**).
- Add kanban task management: create/list/update/delete tasks scoped to a team, drag-and-drop style status transitions (`TODO`/`DOING`/`DONE`) via a dedicated status endpoint, nullable assignee, filter by `@me` / unassigned.
- Add team chat: post messages (1000 char limit, enforced client + server), poll for new messages via `since=` cursor, delete own messages only (no owner override).
- Add mobile-responsive layouts for kanban (swipeable single-column), chat (fullscreen), and navigation (hamburger menu) — same APIs, presentation-only differences.
- Add standardized error response shape (`{ error: { code, message, meta? } }`) across all endpoints.
- Add environment separation: local dev (FastAPI + SQLite file) vs. production (Vercel + Neon Postgres), switched via `DATABASE_URL`.

## Capabilities

### New Capabilities
- `auth`: signup, login, logout, current-user, JWT issuance/verification (24h expiry, stateless logout, no blacklist)
- `team-management`: team creation, invite-code join, member listing, membership enforcement (403 for non-members), leave (owner blocked), 1-user-1-team constraint
- `kanban-tasks`: task CRUD, status transitions, nullable assignee with team-membership validation, `@me`/unassigned filters, creator-or-owner delete permission
- `team-chat`: message post/list/delete, `since=` polling, 1000-char limit, delete restricted to message author only

### Modified Capabilities
(none — no existing specs yet)

## Impact

- **New backend**: FastAPI service implementing 18 endpoints (Auth 4, Team 5, Task 6, Chat 3) against 4 tables (`users`, `teams`, `tasks`, `messages`).
- **New frontend**: Vanilla JS + Tailwind CSS, 9 screens, responsive breakpoints at 768px/1024px.
- **New DB schema**: `users.team_id` (nullable FK), `tasks.assignee_id` (nullable FK), `tasks.created_at` for sort ordering, unique `teams.invite_code`.
- **Deployment**: Vercel (frontend + serverless backend) + Neon Postgres for production; SQLite file for local dev.
- **No existing code affected** — this is the first implementation.
