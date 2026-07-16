# team-chat Specification

## Purpose
Team-scoped chat: message posting with a 1000-character limit, incremental polling via a `since=` cursor, and author-only message deletion (no owner override).

## Requirements

### Requirement: Message posting with length limit
The system SHALL let team members post chat messages up to 1000 characters, validated on both client and server.

#### Scenario: Successful post
- **WHEN** a team member submits `POST /teams/{id}/messages` with content of 1000 characters or fewer
- **THEN** the system creates a `messages` row with `team_id = {id}`, `user_id` = caller, and returns `201`

#### Scenario: Content exceeds limit
- **WHEN** a team member submits content longer than 1000 characters
- **THEN** the system returns `400` with `{ error: { code: "TOO_LONG", message: "메시지는 1000자 이내", limit: 1000, actual: <length> } }`

### Requirement: Message polling with incremental fetch
The system SHALL let clients fetch new messages via a `since=` cursor to avoid re-fetching the full history.

#### Scenario: Initial fetch (no cursor)
- **WHEN** a team member calls `GET /teams/{id}/messages` with no `since` parameter
- **THEN** the system returns the most recent 50 messages for that team

#### Scenario: Incremental fetch
- **WHEN** a team member calls `GET /teams/{id}/messages?since=<timestamp>`
- **THEN** the system returns only messages created after `<timestamp>`, or an empty array if none

#### Scenario: No missed messages after reconnect
- **WHEN** a client resumes polling after a connectivity gap and passes `since=<last known message timestamp>`
- **THEN** every message that was successfully posted (`201`) during the gap is included in the response — zero message loss

### Requirement: Message deletion restricted to author only
The system SHALL let only a message's author delete it; the team owner has no override for messages (unlike tasks).

#### Scenario: Author deletes own message
- **WHEN** a message's `user_id` matches the caller and they call `DELETE /messages/{id}`
- **THEN** the system deletes the message and returns `200`

#### Scenario: Owner attempts to delete another member's message
- **WHEN** the team owner (not the message's author) calls `DELETE /messages/{id}`
- **THEN** the system returns `403` with `{ error: { code: "NOT_OWNER", message: "본인 메시지만 삭제 가능" } }`

#### Scenario: Non-author member attempts to delete
- **WHEN** any member other than the message's author calls `DELETE /messages/{id}`
- **THEN** the system returns `403` with `{ error: { code: "NOT_OWNER", message: "본인 메시지만 삭제 가능" } }`

### Requirement: Client retry on polling failure is bounded
The system's client SHALL retry a failed poll a fixed number of times (3 attempts) rather than retrying indefinitely, relying on the `since=` cursor for eventual message recovery.

#### Scenario: Polling fails repeatedly
- **WHEN** the chat poll request fails 3 consecutive times
- **THEN** the client stops automatic retries and surfaces a connection-issue indicator to the user, without queuing unsent messages for automatic replay
