## 1. Project Setup

- [x] 1.1 Initialize FastAPI backend project structure (choose ORM: SQLAlchemy or Tortoise)
- [x] 1.2 Configure `DATABASE_URL`-driven environment switching (SQLite local / Postgres prod)
- [x] 1.3 Set up local SQLite dev DB and `uvicorn --reload` run script
- [x] 1.4 Initialize Vanilla JS + Tailwind frontend project structure
- [ ] 1.5 Set up Vercel project (frontend + serverless functions) and link Neon Postgres

## 2. Database Schema

- [x] 2.1 Create `users` table (id, email UNIQUE, password_hash, team_id FK nullable, created_at)
- [x] 2.2 Create `teams` table (id, name, invite_code UNIQUE, owner_id FK, created_at)
- [x] 2.3 Create `tasks` table (id, team_id FK, title, status enum, creator_id FK, assignee_id FK nullable, created_at)
- [x] 2.4 Create `messages` table (id, team_id FK, user_id FK, content, created_at)
- [x] 2.5 Add indexes: `tasks(team_id, created_at)`, `messages(team_id, created_at)`, `teams(invite_code)` unique, `users(team_id)`
- [x] 2.6 Set up migration tooling and initial migration (`Base.metadata.create_all` on startup — no Alembic, see backend/README.md)

## 3. Shared Infrastructure

- [x] 3.1 Implement standardized error response helper `{ error: { code, message, meta? } }`
- [x] 3.2 Implement JWT issuance/verification (24h expiry, no refresh, no blacklist)
- [x] 3.3 Implement auth middleware/dependency (extracts current user from JWT, 401 on missing/expired)
- [x] 3.4 Implement team-membership middleware/dependency (403 on non-member access to `/teams/{id}/*`)
- [x] 3.5 Implement password hashing (bcrypt or equivalent)

## 4. Auth Capability

- [x] 4.1 Implement `POST /auth/signup` (email/password validation, duplicate check, 201 + JWT)
- [x] 4.2 Implement `POST /auth/login` (credential check, uniform 401 message, 200 + JWT)
- [x] 4.3 Implement `POST /auth/logout` (stateless, 200 + empty body)
- [x] 4.4 Implement `GET /auth/me` (returns current user profile)
- [x] 4.5 Write tests for all auth scenarios in `specs/auth/spec.md`

## 5. Team Management Capability

- [x] 5.1 Implement invite code generator (`AAAA-9999` format, uniqueness check)
- [x] 5.2 Implement `POST /teams` (create team, set owner, set caller's team_id, 201)
- [x] 5.3 Implement `POST /teams/join` (validate format/existence/already-in-team, update team_id, 200)
- [x] 5.4 Implement `GET /teams/{id}` (team info, member-only)
- [x] 5.5 Implement `GET /teams/{id}/members` (list with owner/member role flag)
- [x] 5.6 Implement `DELETE /teams/{id}/leave` (block if caller is owner, else clear team_id)
- [x] 5.7 Confirm no team-size cap is enforced in join logic (per design decision 7)
- [x] 5.8 Write tests for all team-management scenarios in `specs/team-management/spec.md`

## 6. Kanban Tasks Capability

- [x] 6.1 Implement `POST /teams/{id}/tasks` (create, default status TODO, validate assignee is team member)
- [x] 6.2 Implement `GET /teams/{id}/tasks` (list with `filter=me|unassigned` support, sorted by created_at desc)
- [x] 6.3 Implement `GET /tasks/{id}` (single task detail)
- [x] 6.4 Implement `PUT /tasks/{id}` (title/assignee edit, server-side team-membership validation on assignee)
- [x] 6.5 Implement `PATCH /tasks/{id}/status` (status-only transition)
- [x] 6.6 Implement `DELETE /tasks/{id}` (creator-or-owner permission check, 403 otherwise)
- [x] 6.7 Write tests for all kanban-tasks scenarios in `specs/kanban-tasks/spec.md`

## 7. Team Chat Capability

- [x] 7.1 Implement `POST /teams/{id}/messages` (1000-char server-side validation, 201/400)
- [x] 7.2 Implement `GET /teams/{id}/messages` with `since=` cursor support (default last 50 without cursor)
- [x] 7.3 Implement `DELETE /messages/{id}` (author-only, no owner override, 403 otherwise)
- [x] 7.4 Write tests for all team-chat scenarios in `specs/team-chat/spec.md`

## 8. Frontend Screens (Desktop)

- [x] 8.1 Build signup screen (initial / typing / loading / error states)
- [x] 8.2 Build login screen (success flow, 401 error state)
- [x] 8.3 Build team-selection screen (create team form, join-by-code form, error states)
- [x] 8.4 Build kanban board screen (3-column layout, filters, sort, empty state, inline task creation, drag-and-drop, task detail modal, delete confirmation, 403 forbidden page)
- [x] 8.5 Build team chat screen (message list, empty state, input with 1000-char counter, delete-own-message hover menu, polling every 5s)
- [x] 8.6 Build team member list side panel
- [x] 8.7 Wire up JWT storage/retrieval in `localStorage` and 401-triggered redirect to login

## 9. Frontend Responsive/Mobile

- [x] 9.1 Implement kanban single-column swipe view with column indicator (breakpoint < 768px)
- [x] 9.2 Implement long-press status-change menu for mobile kanban cards
- [x] 9.3 Implement FAB (+) button for mobile task creation
- [x] 9.4 Implement fullscreen mobile chat view with keyboard-aware resizing
- [x] 9.5 Implement mobile hamburger menu (kanban/chat/members/logout)
- [x] 9.6 Implement bounded chat retry (3 attempts, no infinite backoff/offline queue) per design decision 8

## 10. Cross-Cutting Polish

- [x] 10.1 Verify standardized error format renders correctly across all frontend error states
- [x] 10.2 Qualitative pass: confirm signup→kanban entry feels achievable within ~1 minute (manual browser walkthrough, felt near-instant)
- [x] 10.3 Qualitative pass: confirm drag-and-drop status change feels responsive (no automated latency measurement) (verified via modal status buttons in browser walkthrough; native HTML5 drag-and-drop uses the same PATCH call)
- [x] 10.4 Verify non-member access to any `/teams/{id}/*` route returns 403 across all endpoints (covered by shared `require_team_member` dependency + `test_non_member_access_forbidden`)

## 11. Deployment

- [ ] 11.1 Configure Vercel environment variables (`DATABASE_URL` pointing to Neon in production)
- [ ] 11.2 Deploy backend as Vercel Serverless Functions
- [ ] 11.3 Deploy frontend static assets to Vercel
- [ ] 11.4 Smoke-test full user journey (signup → login → team join/create → kanban → chat) against production deployment
