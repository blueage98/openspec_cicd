# ui-theme Specification

## Purpose
Light/dark theme support: OS-preference detection by default, manual override via toggle, and persistence across page loads.

## Requirements

### Requirement: System theme detection
The system SHALL default to the operating system's color scheme preference when the user has not made an explicit choice.

#### Scenario: No stored preference, OS is dark
- **WHEN** a user with no `theme` value in `localStorage` loads any page and their OS/browser reports `prefers-color-scheme: dark`
- **THEN** the page renders in dark mode with no flash of light-mode content

#### Scenario: No stored preference, OS is light
- **WHEN** a user with no `theme` value in `localStorage` loads any page and their OS/browser reports `prefers-color-scheme: light`
- **THEN** the page renders in light mode

#### Scenario: OS preference changes while auto mode is active
- **WHEN** a user has no explicit stored preference and their OS theme changes while a TaskFlow tab is open
- **THEN** the open tab updates to match the new OS theme without a page reload

### Requirement: Manual theme toggle with persistence
The system SHALL let a user manually override the theme via a toggle control, and SHALL persist that choice across page loads and browser sessions.

#### Scenario: User toggles to dark mode
- **WHEN** a user clicks the theme toggle while in light mode
- **THEN** the page switches to dark mode immediately and `localStorage.theme` is set to `"dark"`

#### Scenario: User toggles to light mode
- **WHEN** a user clicks the theme toggle while in dark mode
- **THEN** the page switches to light mode immediately and `localStorage.theme` is set to `"light"`

#### Scenario: Stored preference persists across navigation
- **WHEN** a user has an explicit stored `theme` value and navigates to a different TaskFlow page (e.g., from login to team-select)
- **THEN** the new page loads directly in the stored theme, overriding the OS preference if they differ

### Requirement: Theme toggle available on every screen
The system SHALL expose the theme toggle control on all user-facing screens, not only the authenticated app shell.

#### Scenario: Toggle present on auth screens
- **WHEN** a user visits the signup, login, or team-select screen
- **THEN** a theme toggle control is visible and functional on that screen

#### Scenario: Toggle present on app shell
- **WHEN** an authenticated user is on the kanban, chat, or members view (desktop or mobile layout)
- **THEN** a theme toggle control is reachable (in the header on desktop, in the hamburger menu on mobile)
