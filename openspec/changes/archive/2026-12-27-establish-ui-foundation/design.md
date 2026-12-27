# Design

## Context

The starter supplies Geist Sans and Mono in `app/layout.tsx`, but `app/globals.css` selects Arial and follows the system color scheme. The home page contains starter links. There are no test scripts or review endpoints. See the [proposal](proposal.md) and [submission requirements](specs/pr-submission/spec.md).

## Goals / Non-Goals

Keep the first screen useful for checking layout, focus and input before a backend exists. Preserve a clear place for change 03 to connect preview. Leave validation, data fetching, live agent states and a general component library out of this change.

## Decisions

### Use the existing App Router and Tailwind setup

Keep the layout and page as Server Components. Update the title, description and starter icon. Define dark surfaces, borders, text, muted violet and focus colors in the existing Tailwind theme. Use Geist Sans for interface copy and Geist Mono for URL text. Native controls and a few decorative SVGs keep the dependency list small. A UI kit would add a second styling convention for just two controls.

### Follow the submission composition

Use the [design guide](../../../../docs/DESIGN.md) and [submission mockup](../../../../docs/images/PRism%20pull%20request%20review%20screen-1.png). Preserve the slim header, triangular brand mark, centered heading, URL row and static three-to-one reviewer diagram. Use a compact column capped at 1000px, with side padding and space for text wrapping. Stack the controls and role labels when space runs out. Allow the input to shrink and scroll its value internally. Keep the specialist names before the lead in reading order and hide decorative connectors from assistive technology.

The mockup's “Try an example” link implies a working preview. Show an example URL as a placeholder instead. Keep a separate associated label so the field remains identifiable after typing. Use static text for availability and suppress optional transitions under reduced motion.

### Keep the unavailable action discoverable

A native disabled button drops out of the tab order. Use a focusable `type="button"` with `aria-disabled="true"` and `aria-describedby` pointing to visible text such as “Preview is not available yet.” Give the button a distinct unavailable style and a visible focus ring. ARIA alone cannot prevent activation. Group the controls outside a submitting form and attach no action or handler. The field can stay uncontrolled, with no client state or implicit Enter submission. Change 03 will introduce form submission and replace the unavailable state when the preview service is connected.

### Separate interaction checks from layout checks

Use Vitest with jsdom, React Testing Library and user-event for accessible names, focus order and editing. Keep Playwright files outside Vitest discovery. Run Chromium against the local app at 1440 × 900 and 375 × 812. Check control bounds as well as document width so hidden overflow cannot mask a clipped button. Observe requests and navigations during interactions. No credentials or external fixtures are needed.

## Risks / Trade-offs

- **Placeholder mistaken for a label** → Keep the accessible label independent of the example and test it again after typing.
- **A static diagram suggests active work** → Use explanatory copy and omit progress indicators, activity timestamps and animated connectors.
- **Temporary behavior becomes permanent** → Scope the unavailable scenarios to that state. In change 03, exercise the enabled action with simulated GitHub responses and verify preview starts no review.

## Migration Plan

Ship the page and styles together. The test dependencies are development-only. Reverting the change restores the starter without a data migration.
