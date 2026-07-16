# team-management Specification

## Purpose
Team lifecycle: creation with auto-generated invite codes, joining via invite code, membership enforcement (1 user = 1 team), member listing, and owner-restricted team leave.

## Requirements

### Requirement: One user belongs to at most one team
The system SHALL enforce that each user has at most one team at a time via `users.team_id` (nullable). A `NULL` value means the user is not in a team and must go through team creation or join before accessing team-scoped features.

#### Scenario: Unassigned user accesses a team route
- **WHEN** a user with `team_id = NULL` requests any `/teams/{id}/*` route
- **THEN** the system returns `403` (or redirects client-side to team selection) since the user has no team membership to satisfy

### Requirement: Team creation
The system SHALL let any authenticated, team-less user create a new team, automatically becoming its owner and receiving a generated invite code.

#### Scenario: Successful team creation
- **WHEN** a user with `team_id = NULL` submits `POST /teams` with a name (1-30 chars)
- **THEN** the system creates a `teams` row with `owner_id` set to the caller, generates a unique invite code in format `AAAA-9999`, sets the caller's `users.team_id`, and returns `201` with the team object including `invite_code`

### Requirement: Join team via invite code
The system SHALL let a team-less user join an existing team by submitting a valid invite code.

#### Scenario: Successful join
- **WHEN** a team-less user submits a valid, existing invite code to `POST /teams/join`
- **THEN** the system sets the user's `users.team_id` to the matching team's id and returns `200` with the team info and a redirect target

#### Scenario: Malformed invite code
- **WHEN** a submitted code does not match the format `^[A-Z]{4}-[0-9]{4}$`
- **THEN** the system returns `400` with `{ error: { code: "VALIDATION_ERROR", message: "형식이 올바르지 않습니다" } }`

#### Scenario: Invite code not found
- **WHEN** a submitted code is correctly formatted but does not match any team
- **THEN** the system returns `404` with `{ error: { code: "NOT_FOUND", message: "해당 초대코드를 찾을 수 없습니다" } }`

#### Scenario: User already belongs to a team
- **WHEN** a user with a non-null `team_id` submits any invite code
- **THEN** the system returns `409` with `{ error: { code: "VALIDATION_ERROR", message: "이미 다른 팀에 소속되어 있습니다" } }`

### Requirement: Team membership enforcement
The system SHALL restrict every `/teams/{id}/*` route (read and write) to users whose `team_id` matches `{id}`.

#### Scenario: Non-member direct access
- **WHEN** an authenticated user whose `team_id` does not equal `{id}` (or is `NULL`) calls any `/teams/{id}/*` endpoint
- **THEN** the system returns `403` with `{ error: { code: "FORBIDDEN", message: "이 팀의 멤버가 아닙니다" } }`

### Requirement: Team member listing
The system SHALL let team members view the full member list of their team, distinguishing the owner.

#### Scenario: Member list request
- **WHEN** a team member calls `GET /teams/{id}/members`
- **THEN** the system returns `200` with all users where `team_id = {id}`, each flagged as `owner` or `member`

### Requirement: Owner cannot leave without transferring or deleting the team
The system SHALL block the team owner from leaving the team, since ownership transfer and team deletion are not supported in this scope.

#### Scenario: Owner attempts to leave
- **WHEN** the team owner calls `DELETE /teams/{id}/leave`
- **THEN** the system returns `403` (or `400`) and does not clear `users.team_id`, since no successor-owner mechanism exists

#### Scenario: Regular member leaves
- **WHEN** a non-owner member calls `DELETE /teams/{id}/leave`
- **THEN** the system sets that user's `users.team_id` to `NULL` and returns `200`

### Requirement: Team size is a planning assumption, not an enforced limit
The system SHALL NOT reject team joins based on member count; the "5 members per team" figure is a design assumption only.

#### Scenario: Sixth member joins
- **WHEN** a team that already has 5 members receives a 6th valid join request
- **THEN** the system accepts the join exactly as it would for the 1st-5th member, with no count-based rejection
