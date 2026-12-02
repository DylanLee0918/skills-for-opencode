---
name: Frontend Accessibility
description: Practical WCAG 2.2 AA checklist for React/Vite apps covering semantics, keyboard flow, focus, forms, ARIA, color, and automated testing.
---

# Frontend Accessibility

Use this skill when building or reviewing UI. Target WCAG 2.2 AA unless the project requires a different level. Use the `ui-design` skill for the component spec and UX copy that the accessibility checks apply to.

## Semantics First

- Use the element that matches the behavior: `button` for actions, `a` for navigation, `label` for inputs, `nav`/`main`/`header`/`footer` for landmarks, `table` for tabular data.
- Do not attach click handlers to non-interactive elements. If you must, add the correct role and keyboard handling, but prefer the native element.
- Headings form a logical hierarchy. Do not skip levels for visual sizing; style the heading instead.
- Lists use `ul`/`ol`. Do not use `div` soup for a list of items.
- Page has one `h1` and a meaningful document title.

## Keyboard

- Every interactive element is reachable and operable with Tab, Shift+Tab, Enter, Space, and arrow keys where expected.
- No keyboard traps. Dialogs and menus trap focus intentionally and release it on close.
- Focus order follows visual order.
- Custom comboboxes, menus, tabs, and dialogs follow the ARIA Authoring Practices pattern.
- Skip links are available for long navigation.
- Do not use positive `tabIndex`.
- Do not remove focus outlines without a visible replacement.

## Focus Management

- After route changes, move focus to the page heading or main content when appropriate.
- After opening a dialog, focus the dialog or its first meaningful control.
- After closing a dialog, return focus to the trigger.
- After deleting a row or item, move focus to a sensible neighbor or the list heading.
- Error summaries receive focus when a form submission fails.

## Forms

- Every input has a visible, associated `label` (`htmlFor` + `id`).
- Placeholders are not labels.
- Required fields are marked in text, not only with color or an asterisk.
- Errors are associated with the field via `aria-describedby` and announced.
- Do not disable submit as the only way to communicate validation errors.
- Group related controls with `fieldset` and `legend`.
- Autocomplete attributes are set for common fields (name, email, address, one-time code).

```tsx
<label htmlFor="email">Email</label>
<input
  id="email"
  type="email"
  autoComplete="email"
  aria-invalid={Boolean(error)}
  aria-describedby={error ? "email-error" : undefined}
/>
{error ? <p id="email-error" role="alert">{error}</p> : null}
```

## Images and Media

- Informative images have concise, meaningful `alt`.
- Decorative images use `alt=""` and are hidden from assistive tech.
- Complex images have a longer description nearby.
- Icons used as buttons have an accessible name (`aria-label` or visible text).
- Video has captions; audio has a transcript.
- Do not autoplay media with sound.

## Color and Contrast

- Body text meets 4.5:1; large text meets 3:1.
- UI boundaries, icons, and focus indicators meet 3:1 against adjacent colors.
- Color is never the only indicator of state. Pair it with text, icon, or pattern.
- Test both light and dark themes.

## Motion

- Respect `prefers-reduced-motion`.
- Avoid large parallax, auto-playing carousels, and rapid flashing.
- Provide pause/stop for moving content that lasts more than five seconds.

## ARIA

- Prefer native semantics. ARIA is a patch, not a replacement.
- Do not add redundant roles (`role="button"` on `button`).
- `aria-label` replaces the accessible name; do not duplicate visible text unnecessarily.
- Use `aria-live="polite"` for status updates and `assertive` only for urgent errors.
- Keep `aria-expanded`, `aria-controls`, `aria-selected`, and `aria-current` in sync with state.
- Hide decorative icons with `aria-hidden="true"`.

## Responsive and Zoom

- Content remains usable at 200% zoom and 320 CSS pixels wide.
- Do not lock orientation.
- Touch targets are at least 24x24 CSS pixels (44x44 preferred).
- Text remains readable when the user increases font size.

## Testing

### Automated

```bash
# one-time dev dependency
yarn add -D @axe-core/cli
yarn axe http://localhost:5173
# or add jest-axe / vitest-axe to component tests
```

Automated tools catch only part of the problem. Do not treat a clean scan as complete.

### Manual

1. Tab through the whole flow. Can you reach and operate everything?
2. Check focus visibility and focus order.
3. Use a screen reader (NVDA, VoiceOver, or Narrator) for one critical flow.
4. Zoom to 200% and test a narrow viewport.
5. Check contrast with a contrast checker.
6. Test forms with errors and keyboard-only submission.
7. Test dialogs, menus, and tabs for focus behavior.

## Review Checklist

- [ ] Semantic elements used correctly.
- [ ] Every input labeled.
- [ ] Keyboard-only flow works.
- [ ] Visible focus everywhere.
- [ ] Dialog/menu focus management correct.
- [ ] Images have appropriate alt text.
- [ ] Contrast meets AA.
- [ ] State is not conveyed by color alone.
- [ ] Reduced motion respected.
- [ ] Works at 200% zoom and narrow widths.
- [ ] Automated accessibility test passes.
