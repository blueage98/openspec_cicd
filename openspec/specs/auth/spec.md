# auth Specification

## Purpose
Authenticate users via email/password with stateless JWT sessions (24h expiry, no refresh, no server-side blacklist).

## Requirements

### Requirement: User signup
The system SHALL allow a new user to create an account with an email and password, immediately activating the account without email verification.

#### Scenario: Successful signup
- **WHEN** a user submits a valid, unused email and a password of 8+ characters to `POST /auth/signup`
- **THEN** the system creates a `users` row, returns `201 Created` with a JWT (24h expiry) and the user object (`id`, `email`, `team_id: null`)

#### Scenario: Duplicate email
- **WHEN** a user submits an email that already exists in `users`
- **THEN** the system returns `409` with `{ error: { code: "EMAIL_TAKEN", message: "이미 가입된 이메일입니다" } }`

#### Scenario: Invalid email format
- **WHEN** a user submits a malformed email
- **THEN** the system returns `400` with `{ error: { code: "VALIDATION_ERROR", message: "올바른 이메일 형식이 아닙니다" } }`

#### Scenario: Weak password
- **WHEN** a user submits a password shorter than 8 characters
- **THEN** the system returns `400` with `{ error: { code: "VALIDATION_ERROR", message: "8자 이상 입력해주세요" } }`

### Requirement: User login
The system SHALL authenticate a user by email and password and issue a JWT valid for 24 hours.

#### Scenario: Successful login
- **WHEN** a user submits a correct email/password pair to `POST /auth/login`
- **THEN** the system returns `200` with a JWT (24h expiry) and the user object including current `team_id`

#### Scenario: Invalid credentials
- **WHEN** a user submits an email/password pair that does not match any account, or a wrong password for an existing email
- **THEN** the system returns `401` with `{ error: { code: "INVALID_CREDENTIALS", message: "이메일 또는 비밀번호가 일치하지 않습니다" } }` in both cases, without revealing whether the email exists

### Requirement: Stateless logout
The system SHALL treat JWTs as stateless; logout does not invalidate the token server-side.

#### Scenario: Logout call
- **WHEN** an authenticated client calls `POST /auth/logout`
- **THEN** the system returns `200` with an empty body and performs no server-side token invalidation (no blacklist); the client is responsible for discarding the token locally

### Requirement: Current user lookup
The system SHALL expose the authenticated user's own profile.

#### Scenario: Valid token
- **WHEN** a request to `GET /auth/me` includes a valid, non-expired JWT
- **THEN** the system returns `200` with the current user's `id`, `email`, and `team_id`

### Requirement: JWT expiry handling
The system SHALL reject requests bearing an expired or missing JWT on any protected route.

#### Scenario: Expired token
- **WHEN** a request is made with a JWT whose `exp` has passed
- **THEN** the system returns `401` with `{ error: { code: "TOKEN_EXPIRED", message: "인증이 만료되었습니다" } }`

#### Scenario: Missing token
- **WHEN** a request to a protected route omits the `Authorization` header
- **THEN** the system returns `401` with `{ error: { code: "TOKEN_EXPIRED", message: "인증이 만료되었습니다" } }`
