# kanban-tasks Specification

## Purpose
Team-scoped kanban task management: create/list/edit/delete tasks, TODO/DOING/DONE status transitions, and assignee handling restricted to team members.

## Requirements

### Requirement: Task creation
The system SHALL let team members create tasks scoped to their team, defaulting to `TODO` status.

#### Scenario: Successful creation
- **WHEN** a team member submits `POST /teams/{id}/tasks` with a title (1-100 chars) and optional `assignee_id`
- **THEN** the system creates a `tasks` row with `team_id = {id}`, `creator_id` = caller, `status = 'TODO'`, and returns `201`

### Requirement: Task listing with filters
The system SHALL let team members list their team's tasks, filterable by assignment.

#### Scenario: List all tasks
- **WHEN** a team member calls `GET /teams/{id}/tasks` with no filter
- **THEN** the system returns all tasks where `team_id = {id}`, ordered by `created_at desc`

#### Scenario: Filter by @me
- **WHEN** a team member calls `GET /teams/{id}/tasks?filter=me`
- **THEN** the system returns only tasks where `assignee_id = current_user_id` (not `creator_id`)

#### Scenario: Filter by unassigned
- **WHEN** a team member calls `GET /teams/{id}/tasks?filter=unassigned`
- **THEN** the system returns only tasks where `assignee_id IS NULL`

### Requirement: Task status transition
The system SHALL let team members move a task between `TODO`, `DOING`, and `DONE` via a dedicated status endpoint, independent of title/assignee edits.

#### Scenario: Drag-and-drop status change
- **WHEN** a team member calls `PATCH /tasks/{id}/status` with a new status value
- **THEN** the system updates only the `status` column and returns `200`

### Requirement: Task detail edit
The system SHALL let team members update a task's title and assignee via a separate endpoint from status changes.

#### Scenario: Edit title and assignee
- **WHEN** a team member calls `PUT /tasks/{id}` with an updated `title` and/or `assignee_id`
- **THEN** the system updates those fields and returns `200`

### Requirement: Assignee must be a team member
The system SHALL validate, server-side, that any non-null `assignee_id` provided in a task create/update belongs to the same team as the task.

#### Scenario: Assign to a non-member
- **WHEN** a task create or update request specifies an `assignee_id` for a user whose `team_id` does not match the task's `team_id`
- **THEN** the system returns `400` with `{ error: { code: "VALIDATION_ERROR", message: "팀 멤버만 담당자로 지정할 수 있습니다" } }` and does not persist the change

#### Scenario: Assign to null (unassign)
- **WHEN** a task create or update request specifies `assignee_id: null`
- **THEN** the system accepts it and the task is treated as unassigned (available to any member)

### Requirement: Task deletion restricted to creator or team owner
The system SHALL let only a task's creator or the team owner delete it; all other members receive a forbidden response.

#### Scenario: Creator deletes own task
- **WHEN** the task's `creator_id` calls `DELETE /tasks/{id}`
- **THEN** the system deletes the task and returns `200`

#### Scenario: Owner deletes another member's task
- **WHEN** the team owner (not the task's creator) calls `DELETE /tasks/{id}`
- **THEN** the system deletes the task and returns `200` (owner override)

#### Scenario: Non-creator, non-owner member attempts delete
- **WHEN** a member who is neither the task's creator nor the team owner calls `DELETE /tasks/{id}`
- **THEN** the system returns `403` with `{ error: { code: "FORBIDDEN", message: "권한이 없습니다" } }`

### Requirement: Single task detail lookup
The system SHALL let team members fetch a single task's full details.

#### Scenario: Fetch existing task
- **WHEN** a team member calls `GET /tasks/{id}` for a task in their team
- **THEN** the system returns `200` with the task's title, status, creator, assignee, and timestamps
