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

### Requirement: Unavailable preview preserves local input

While preview is unavailable, PRism SHALL communicate that state in visible text and to assistive technology. Interacting with the controls MUST leave the URL editable and initiate no submission.

#### Scenario: Attempt to preview before the service is connected
- **GIVEN** preview is unavailable and the field is empty, contains incomplete text or contains a public PR URL
- **WHEN** the developer presses Enter in the field, clicks Preview or activates the focused button with Enter or Space
- **THEN** the button remains identifiable as unavailable and the field retains its value
- **AND** the page neither reloads nor navigates and sends no preview, GitHub, review or model request
- **AND** no loading indicator, validation result or simulated preview appears

#### Scenario: Reduced motion
- **WHEN** a developer enables reduced motion and navigates between the field and Preview
- **THEN** the preview availability message and role descriptions remain visible as text
- **AND** focus is immediately visible without animation
