# pr-submission Specification

## Purpose

Developers can identify the public GitHub pull requests PRism supports, enter a URL and find the preview action on desktop or mobile.

## Requirements

### Requirement: Submission page identifies the review workflow

The home page SHALL identify PRism, state that only public GitHub repositories are supported and explain how the specialists and lead reviewer work together.

#### Scenario: First visit
- **WHEN** a developer opens `/`
- **THEN** the page title identifies PRism and the header shows the product name and public repository restriction
- **AND** the main heading introduces pull request review
- **AND** the page identifies Correctness, Architecture and Testing as the three specialists whose findings the lead reviewer checks
- **AND** no review appears to be running

### Requirement: Responsive submission layout

The submission screen SHALL keep the header, editable URL field and Preview button within the viewport width, with a centered dark layout, muted violet accents and readable typography.

#### Scenario: Desktop layout
- **WHEN** a developer opens the page at 1440 × 900 CSS pixels with a light system theme
- **THEN** the page retains its dark theme with a centered content column no wider than 1000 CSS pixels
- **AND** the URL field and Preview button appear side by side without horizontal page scrolling

#### Scenario: Long input on a narrow screen
- **WHEN** a developer pastes a 300-character URL into the field at 375 × 812 CSS pixels
- **THEN** the field retains the entire value and the developer can edit its end
- **AND** the header, field, Preview button and role labels fit without clipping, overlap or horizontal page scrolling

### Requirement: Keyboard access to submission controls

The URL field and Preview button SHALL have accessible names and visible keyboard focus. The field SHALL retain its name when the developer enters text.

#### Scenario: Keyboard navigation
- **WHEN** a developer tabs to the field, enters a URL and presses Tab
- **THEN** focus moves visibly from the field labelled “GitHub pull request URL” to the button labelled “Preview”
- **AND** Shift+Tab returns visible focus to the named field with its value intact

### Requirement: Explicit preview submission

The home page SHALL request a preview only on explicit submission. It MUST keep the URL editable and communicate loading, success and failure in visible text and to assistive technology. Submission, loading, success, failure, editing and retry MUST keep the browser on `/` without reloading the page.

#### Scenario: Submit from the keyboard or by pointer
- **GIVEN** entering or pasting a URL has sent no request
- **WHEN** the developer presses Enter in the field, clicks Preview or activates the focused button with Enter or Space
- **THEN** the browser sends one JSON POST to `/api/previews` containing only the string field `url` and stays on `/` without reloading
- **AND** while the request is pending the page shows loading feedback, hides any prior result and ignores repeat submissions of the unchanged input

#### Scenario: Reduced motion
- **WHEN** a developer with reduced motion enabled uses the keyboard to request a preview
- **THEN** focus is immediately visible and the team descriptions remain readable
- **AND** the developer can identify loading and the eventual result without animation or color alone

### Requirement: Current revision only

PRism SHALL display only the result of the latest submission that has had no intervening edit. Any URL edit MUST immediately clear the preview, error or loading status and allow another submission.

#### Scenario: A superseded request finishes late
- **GIVEN** a lookup for PR 142 is pending and the developer edits the URL and submits PR 143
- **WHEN** the first lookup succeeds or fails while the second is pending or after it finishes
- **THEN** the first lookup cannot change the field, loading feedback, error or result for PR 143

#### Scenario: Return to the same URL
- **GIVEN** the developer edits a pending URL and restores the original text
- **WHEN** the original response arrives
- **THEN** no result appears until a new submission succeeds or fails
- **AND** a new submission of that URL can show a different pair of commits and counts

### Requirement: Readable pull request details

A successful preview SHALL identify the repository, PR number, title, author, description, source and target branches with their respective commit SHAs, changed files, additions and deletions. PRism MUST treat all repository text as untrusted plain text.

#### Scenario: Long or missing metadata
- **WHEN** a preview includes a long unbroken branch name or title and a null author or absent description text
- **THEN** the page identifies missing values in plain language and keeps the available details readable without horizontal scrolling at 375 × 812 and 1440 × 900 CSS pixels

#### Scenario: Repository text contains markup
- **WHEN** the description contains Markdown and an HTML image tag
- **THEN** the description displays as literal text without creating an image, loading an external resource or executing code

### Requirement: Recoverable preview errors

On failure PRism SHALL show actionable guidance, retain the submitted URL for editing or resubmission, and show no preview. It MUST NOT retry automatically or expose raw failure bodies.

#### Scenario: Invalid URL or inaccessible PR
- **WHEN** the developer submits an empty field, malformed text or an issue URL
- **THEN** the page shows the expected format `https://github.com/owner/repo/pull/123`
- **AND** for a subsequent `pr_unavailable` response it asks the developer to check the current URL and public access without revealing private details

#### Scenario: One or both size limits exceeded
- **WHEN** the service returns `pr_too_large`
- **THEN** the page recommends a smaller PR and shows the actual and maximum counts for each exceeded limit only
- **AND** a response reporting 11 of 10 files and 501 of 500 changed lines shows both comparisons

#### Scenario: Rate limit with or without a delay
- **WHEN** the service returns `github_rate_limited`
- **THEN** the page advises retrying later and includes the delay in seconds only when supplied

#### Scenario: Failed or unreadable lookup
- **WHEN** a server error, timeout, broken connection or malformed response prevents a usable preview
- **THEN** loading ends with safe retry guidance
- **AND** submitting again can replace the error with a fresh preview without a page reload
