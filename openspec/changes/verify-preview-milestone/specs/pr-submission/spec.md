# Spec Delta

## ADDED Requirements

### Requirement: Read-only preview milestone

The complete browser flow through the preview API SHALL work at 1440 × 900 and 375 × 812 CSS pixels. The browser MUST stay on `/` without reloading throughout both scenarios. Every path MUST leave review starts, model calls and repository writes at zero. The browser MUST NOT contact GitHub directly.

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
