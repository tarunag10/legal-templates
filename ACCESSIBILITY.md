# Accessibility Statement

This project aims to meet WCAG 2.2 AA. The current build uses semantic HTML, visible focus styles, labelled controls, high contrast colours, and responsive layouts.

## What has been checked

- Every form control has an associated `<label>`; labelled groups and regions
  carry an explicit `role` so their names are exposed to assistive tech.
- `scripts/check-static.mjs` fails the build if a control loses its label, an
  `aria-*` reference or `href="#..."` anchor points at a missing id, or an
  `aria-label` is placed on a `<div>` with no role.
- Category filters and search results announce a live count
  ("N of 8 templates shown.") through `aria-live="polite"`.
- The skip link moves focus to `#tool` (`tabindex="-1"`) and shows a visible
  focus ring.
- All interactive targets meet the 44px minimum height, including the mobile
  header controls and the theme toggle, which keeps a visible text label at
  every width.
- Printing hides navigation, form controls and browser chrome; only the letter
  prints, with 18mm page margins.
- Animations respect `prefers-reduced-motion`.
- Colour tokens meet 4.5:1 for body text in both light and dark themes.

## Known gaps

- No automated axe/Lighthouse run in CI yet (no dependency is added for it).
- The mobile nav toggle does not trap focus or close on Escape; it is a simple
  disclosure, not a modal, so the menu remains in normal tab order.

Known gaps should be filed as issues with the label `accessibility`.
