# Spec Delta

## REMOVED Requirements

### Requirement: Unavailable preview preserves local input

**Reason**: The read-only preview service is available. The temporary requirement forbids the request needed to use it.
**Migration**: Replace the unavailable notice and inactive button with explicit submission and accessible feedback. Preserve keyboard focus, reduced-motion support and editable input throughout.

## ADDED Requirements

### Requirement: Explicit preview submission

The home page SHALL request a preview only on explicit submission. It MUST keep the URL editable and communicate loading, success and failure in visible text and to assistive technology.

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

### Requirement: Read-only preview milestone

The complete browser flow through the preview API SHALL work at 1440 × 900 and 375 × 812 CSS pixels. Every path MUST leave review starts, model calls and repository writes at zero. The browser MUST NOT contact GitHub directly.

#### Scenario: Preview and edit a public PR end to end
- **GIVEN** GitHub returns public PR 142 for Atlas/web with title “Add search”, author sam, description “Search all pages”, source search at commit B and target main at commit A
- **WHEN** the developer submits `https://github.com/Atlas/web/pull/142` on the home page
- **THEN** loading gives way to the matching PR details, both corresponding commits and the fixture counts of 6 files, 128 additions and 42 deletions after one server metadata GET
- **AND** editing one character immediately removes the preview without another request or a Start review action

#### Scenario: Correct an issue URL and encounter invalid GitHub data
- **WHEN** the developer submits `https://github.com/Atlas/web/issues/144` through the form
- **THEN** the preview API returns HTTP 400 with zero GitHub requests and the browser shows a URL correction
- **WHEN** the developer changes the path to `/pull/144` and submits again but GitHub returns PR 143
- **THEN** the API returns HTTP 502 after one metadata GET and the browser shows retry guidance with the corrected URL still editable and no PR details
