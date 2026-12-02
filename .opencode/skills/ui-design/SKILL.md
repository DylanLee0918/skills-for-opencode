---
name: UI/UX Design
description: "UX flows, information architecture, wireframes, component specs, design tokens, responsive behavior, UX copy, accessibility, and usability review for React/Vite apps."
---

# UI/UX Design

Use this skill when designing a screen, flow, component, empty state, form, navigation, or design-system change.

Boundaries:

- `ui-ux-designer` — decides the experience and writes the spec.
- `frontend-developer` — implements the spec.
- `frontend-accessibility` — verifies WCAG and keyboard behavior.
- `performance-web` — verifies performance impact.
- `system-design` — system architecture, not UI.

## Start With the User Job

Write:

- Who the user is.
- What they are trying to accomplish.
- What they do today.
- Where they get stuck.
- What success looks like.
- What is out of scope.

Do not start with a layout. Start with the job.

## User Flows

Map the happy path, then the branches:

```mermaid
flowchart TD
  A[Open tasks] --> B{Any tasks?}
  B -- no --> C[Empty state + New task]
  B -- yes --> D[Task list]
  D --> E[Select task]
  E --> F[Edit task]
  F --> G{Valid?}
  G -- no --> H[Inline field errors]
  G -- yes --> I[Save + success feedback]
  D --> J[Filter/search]
  J --> K{Results?}
  K -- no --> L[No results + clear filters]
  K -- yes --> D
```

Include:

- Empty, loading, error, success, and permission states.
- Back/cancel behavior.
- What happens on refresh or retry.
- Destructive confirmation.

## Information Architecture

- Keep the primary job at most two clicks from the main screen.
- Use one dominant navigation pattern: top nav, sidebar, or tabs.
- Use breadcrumbs only for deep hierarchies.
- Group related actions; separate destructive actions.
- Name destinations by what the user controls, not internal jargon.

## Screen Inventory

For every screen:

| Field | Example |
| --- | --- |
| Purpose | Find and open a project |
| Primary action | Create project |
| Secondary actions | Search, filter, archive |
| States | loading, empty, error, populated, forbidden |
| Entry points | nav, dashboard, deep link |
| Exit points | project detail, back |

A data screen without loading, empty, error, and success states is incomplete.

## Layout and Hierarchy

- One primary action per screen.
- Use size, weight, and contrast for hierarchy, not color alone.
- Group related fields and actions with proximity.
- Use consistent alignment and a spacing scale.
- Avoid dense walls of controls.
- Prefer progressive disclosure over a massive form.
- Put destructive actions away from primary actions and confirm them.

### Responsive Behavior

Design mobile-first:

| Breakpoint | Typical layout |
| --- | --- |
| < 768 | Single column, stacked actions, bottom or inline CTA |
| 768-1023 | Two columns where useful, wider cards |
| 1024-1279 | Sidebar/top nav, multi-column grids |
| 1280+ | Max-width container, avoid ultra-wide text lines |

Specify what moves, hides, collapses, or becomes a drawer. Do not just shrink the desktop layout.

## Design Tokens

Reuse the existing system first.

### Portfolio-style repo

- Tokens live in `src/themes/types.ts`, `themes/default/components/light/*`, and `dark/*`.
- Tailwind class strings are the token values.
- Motion variants live in `src/constants/variants`.
- Fonts are already loaded; do not add a new family without a reason.
- Add a token to **both** light and dark themes.

### MUI app

- Use the MUI theme and styled-components where the repo already does.
- Do not introduce Tailwind into a MUI app.

### Token categories

| Category | Examples |
| --- | --- |
| Color roles | background, surface, text, muted, border, primary, success, warning, danger, focus |
| Typography | family, display/heading/body/caption scale, weight, line height |
| Spacing | 4/8-point scale |
| Radius | sm, md, lg, full |
| Shadow | card, overlay, focus ring |
| Motion | fast/base/slow, easing, reduced-motion fallback |

Prefer semantic roles over raw colors. Do not create five near-identical blues.

## Component Specifications

Every new/changed component needs:

- Anatomy.
- Variants.
- States: default, hover, focus, active, disabled, loading, error, selected.
- Behavior.
- Responsive behavior.
- Content limits.
- Accessibility.
- Tokens.
- Props/contract for the frontend developer.

### Buttons

- One primary button per area.
- Verb-first labels: “Save task”, “Send invite”, “Delete project”.
- Loading state keeps the label or shows a spinner with an accessible name.
- Disabled state is not a substitute for explaining what is wrong.
- Icon-only buttons need an accessible name and a tooltip if the icon is ambiguous.

### Inputs and Forms

- Visible label; placeholders are examples, not labels.
- Help text before the error, error next to the field.
- Error message says what happened and how to fix it.
- Required fields are marked in text.
- Group related fields.
- Preserve input on error.
- Disable submit while pending and prevent double submit.
- Show a form-level error when the failure is not field-specific.

### Dialogs

- Use for focused decisions or destructive confirmation, not for every form.
- Trap focus, restore it on close, and support Escape.
- Title describes the decision.
- Primary action is explicit; cancel is clear.
- Do not stack dialogs.

### Tables and Lists

- Columns match the user's decisions, not the database.
- Sort and filter visibly.
- Paginate or virtualize large lists.
- Row actions are discoverable; destructive actions are separated.
- Empty state explains the next action.
- Mobile: switch to cards or a responsive column priority.

### Navigation

- Current location is visible.
- Labels are short and concrete.
- Mobile menu is keyboard accessible and closes on navigation.
- Do not hide primary navigation behind an icon without a label on desktop.

### Empty, Loading, and Error States

| State | Requirement |
| --- | --- |
| Loading | Skeleton or spinner; preserve layout; avoid layout shift |
| Empty | Explain what will appear and offer the primary action |
| Error | Safe message, retry, and a way to get help |
| No results | Show the active filters and a clear-filters action |
| Forbidden | Explain access, not internal policy details |
| Success | Confirm the result without blocking the next action |

## UX Copy

- Be concise, specific, and action-oriented.
- Use the user's language, not internal terms.
- Buttons: verb + object.
- Errors: what happened + what to do next.
- Empty states: what is missing + how to start.
- Confirmations: consequence + explicit action.
- Avoid blame (“You entered invalid data”) and vague messages (“Something went wrong”).
- Do not use fake urgency or dark patterns.

Examples:

```text
Empty: No tasks yet. Create your first task to get started. [New task]
Error: We couldn't load tasks. Check your connection and try again. [Retry]
Delete: Delete "Ship release"? This action can't be undone. [Cancel] [Delete]
Field: Title is required.
```

## Accessibility

- Semantic elements first.
- Every input has a label.
- Keyboard flow and visible focus.
- Dialogs trap and restore focus.
- Icon-only controls have accessible names.
- Contrast meets WCAG AA.
- State is not conveyed by color alone.
- Reduced motion is respected.
- Touch targets are at least 24×24 CSS pixels (44×44 preferred).

Load the `frontend-accessibility` skill for the full checklist.

## Motion

- Use motion to explain change, not decorate everything.
- Keep durations short (roughly 150-300ms for UI transitions).
- Respect `prefers-reduced-motion`.
- Reuse the portfolio's `src/constants/variants`.
- Do not animate layout properties that cause jank; prefer transform/opacity.

## Usability Review

A lightweight test:

- 5 representative users or teammates.
- 3-5 tasks tied to the primary job.
- Ask them to perform the task, not to predict what they would do.
- Observe where they hesitate, misclick, or ask questions.
- Record success, time, and blockers.
- Prioritize fixes by impact.

Do not claim research that did not happen.

## Handoff Checklist

- [ ] User job and success criteria are clear.
- [ ] Flow covers happy path and branches.
- [ ] Screen inventory includes all states.
- [ ] Wireframe covers mobile and desktop.
- [ ] Component specs include variants and states.
- [ ] Tokens reuse the existing system and cover light/dark.
- [ ] Copy is final or explicitly marked as draft.
- [ ] Accessibility requirements are listed.
- [ ] Performance risks are noted.
- [ ] Acceptance criteria are testable.
- [ ] Open questions are listed.

## Critique Checklist

- [ ] Is the primary action obvious?
- [ ] Is the hierarchy clear at a glance?
- [ ] Are loading, empty, error, and success states covered?
- [ ] Is it usable on a narrow screen?
- [ ] Is it keyboard accessible?
- [ ] Is the copy clear and specific?
- [ ] Does it match the existing design system?
- [ ] Is motion purposeful and reduced-motion safe?
- [ ] Is there any dark pattern or unnecessary friction?
- [ ] Does it create a performance risk?

## Anti-Patterns

- Placeholder used as a label.
- Icon-only buttons without accessible names.
- Low-contrast text or focus rings.
- Modal for every action.
- Disabled submit as the only validation feedback.
- Generic “Something went wrong” with no recovery.
- Too many accent colors or inconsistent spacing.
- Desktop layout simply squeezed onto mobile.
- Motion that ignores reduced-motion.
- Fake urgency, forced continuity, or misleading copy.
- Designing a new design system when one already exists.
