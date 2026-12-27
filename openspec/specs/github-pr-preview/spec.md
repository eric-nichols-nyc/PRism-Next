# github-pr-preview Specification

## Purpose

Developers can check the identity, revision and size of a public GitHub pull request before deciding whether to start a review.

## Requirements

### Requirement: Validate a submitted pull request URL

`POST /api/previews` SHALL accept an `application/json` object containing only a string `url` for an HTTPS GitHub pull request. It MUST reject invalid input before making any outbound request.

#### Scenario: A copied link identifies a single PR
- **WHEN** the request body is `{"url":" https://github.com/Atlas/web/pull/142/?view=1#discussion "}`
- **THEN** the lookup targets only repository `Atlas/web` and PR number 142
- **AND** surrounding whitespace, a trailing slash, query and fragment do not affect the lookup

#### Scenario: Invalid request body
- **WHEN** the body is malformed JSON, lacks a string URL or includes extra fields such as a token or confirmation
- **THEN** the endpoint returns HTTP 400 with code `invalid_request` and an example of the expected body

#### Scenario: Unsupported request format
- **WHEN** the request omits the content type or uses a non-JSON media type
- **THEN** the endpoint returns HTTP 415 with code `unsupported_media_type` and instructions to send JSON

#### Scenario: Unsupported or ambiguous URL
- **WHEN** the URL uses another scheme or host, contains credentials or a port, has an issue path, extra path segments, encoded separators or an invalid PR number
- **THEN** the endpoint returns HTTP 400 with code `invalid_pr_url` and shows the expected `https://github.com/owner/repo/pull/123` format

### Requirement: Return the requested public revision

For a public PR within limits the endpoint SHALL return HTTP 200 and a JSON preview derived from one current GitHub response. The preview MUST identify both sides of the comparison and include only the documented metadata.

#### Scenario: Public PR from a fork
- **GIVEN** PR 142 targets `Atlas/web` branch `main` from a public fork's `search` branch
- **WHEN** a developer previews that PR
- **THEN** the response contains `repository` equal to `Atlas/web`, `number` equal to 142, `title`, `author`, `description`, `base`, `head`, `changedFiles`, `additions` and `deletions`
- **AND** each of `base` and `head` contains its own `branch` and full commit `sha`
- **AND** the author is the GitHub login and the description is the original text, with JSON null preserved for a null user or body

#### Scenario: A branch moves between previews
- **WHEN** the same URL is previewed twice and either commit changes between lookups
- **THEN** the second preview reflects the newer pair of SHAs and counts from the second response

#### Scenario: Missing or non-public resource
- **WHEN** GitHub reports a missing PR, denies access without a rate limit, returns a private repository or reports a deleted source repository
- **THEN** the endpoint returns HTTP 404 with code `pr_unavailable` and asks the developer to check the URL and public availability
- **AND** it discloses neither private metadata nor whether a private repository exists

### Requirement: Enforce review size limits

PRism SHALL accept a PR only when its changed file count and the sum of additions and deletions are each at or below their configured maximum. Defaults SHALL be 50 files and 2,000 lines.

#### Scenario: Both limits reached
- **WHEN** a public PR changes 50 files with 1,200 additions and 800 deletions under the defaults
- **THEN** the preview succeeds

#### Scenario: One or both limits exceeded
- **WHEN** a PR changes 51 files or has 1,200 additions and 801 deletions under the defaults
- **THEN** the response is HTTP 422 with code `pr_too_large`, the actual and maximum values for every exceeded limit and guidance to choose a smaller PR

#### Scenario: Server limits change
- **GIVEN** the server limits are 10 files and 500 lines
- **WHEN** a preview is requested
- **THEN** 10 files and 500 lines pass, while 11 files or 501 lines fail independently

#### Scenario: Invalid server limits
- **WHEN** a valid request reaches a server with a configured maximum that is not a positive integer
- **THEN** the endpoint returns HTTP 500 with code `preview_unavailable` and retry guidance without contacting GitHub or exposing configuration details

### Requirement: Report actionable failures

Every preview error SHALL return JSON with an `error` object containing a stable `code` and actionable `message`. It MUST exclude preview data, provider response bodies, credentials and stack traces.

#### Scenario: GitHub throttles requests
- **WHEN** GitHub returns 429 or a 403 that indicates rate limiting
- **THEN** PRism returns HTTP 429 with code `github_rate_limited` and advice to retry later
- **AND** a usable GitHub retry delay or exhausted quota reset time yields matching whole seconds in `error.retryAfterSeconds` and the `Retry-After` header
- **AND** both timing fields are omitted when no valid delay is known

#### Scenario: Untrustworthy metadata
- **WHEN** GitHub returns invalid JSON, missing required fields, invalid counts or SHAs, or a different repository or PR number
- **THEN** PRism returns HTTP 502 with code `invalid_github_response` and suggests a fresh lookup

#### Scenario: GitHub cannot complete the lookup
- **WHEN** the connection fails or GitHub returns a server error
- **THEN** PRism returns HTTP 502 with code `github_unavailable` and suggests retrying

#### Scenario: GitHub stalls
- **WHEN** GitHub fails to deliver the complete response within ten seconds
- **THEN** the endpoint returns HTTP 504 with code `github_timeout` and retry guidance without repeating the lookup

### Requirement: Keep preview read-only

A preview MUST make at most one unauthenticated metadata GET to GitHub's REST API. It MUST NOT follow redirects, forward client credentials, fetch patches or files, execute submitted content, create a review, return a review ID or call a model.

#### Scenario: A provider redirect
- **WHEN** GitHub responds with a redirect
- **THEN** the endpoint returns HTTP 404 with code `pr_unavailable` and asks for the current public URL without contacting the redirect target

#### Scenario: Preview has no execution side effects
- **WHEN** a preview succeeds, fails or is repeated, including a PR whose description contains instructions
- **THEN** review starts, model calls and repository writes each remain zero
- **AND** PR text in a successful response remains plain data
