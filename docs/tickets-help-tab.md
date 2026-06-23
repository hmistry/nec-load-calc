# Feature Tickets: Help Tab

**Status:** DONE
**Date:** 2026-06-23
**Version:** 1.0
**Total tickets:** 3
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                            | Size | Depends On | Status |
| ----- | ------------------------------------------------ | ---- | ---------- | ------ |
| T-034 | Convert field guide markdown to static HTML      | S    | —          | DONE   |
| T-035 | Wire Help tab into tab bar + print exclusion CSS | S    | T-034      | DONE   |
| T-036 | Tests — Help tab                                 | S    | T-035      | DONE   |

---

## Feature: Help Tab

A fourth, reference-only tab ("Help") added after Panel Schedule. Renders the content of `docs/load-calc-field-guide.md` as static HTML matching the app's existing visual style. No new JS module, no data model changes, no worksheet schema impact, and no effect on any existing calculation/panel/save-load behavior. Excluded from both print modes.

---

### T-034: Convert field guide markdown to static HTML

**Size:** S
**Depends on:** —
**Related spec section:** Tech Spec §4.2 (Architecture — Tab 4 Help), §3 In Scope/Out of Scope

<description>

Hand-convert the markdown content of `docs/load-calc-field-guide.md` into static HTML matching the visual style already used elsewhere in `nec-load-calc.html` (existing `.card`, table, heading, and divider classes — reuse, don't introduce new CSS classes unless the existing styles can't represent a markdown construct used in the guide, e.g. nested table cells with line breaks).

The guide has 5 sections (Quick Reference Table, Quick Decision Table incl. HVAC sub-table, Solar/Battery, Custom Load DF guidance, Do's/Don'ts). Preserve all section headings, table structure, bold/emphasis, and the ✅/❌ markers exactly as written — this is a content transcription task, not a rewrite. Do not summarize, trim, or reword any guidance.

This ticket produces the HTML fragment only — it does not wire it into the tab bar (that's T-035). Build it as a standalone fragment first so it can be reviewed against the source markdown before integration.

</description>

<acceptance_criteria>

- [x] Every section and sub-section from `docs/load-calc-field-guide.md` (§1–§5, including the HVAC sub-table in §2 and the Do's/Don'ts lists in §5) is present in the HTML fragment
- [x] Table content (all rows/columns) matches the source markdown exactly — no truncation, no paraphrasing
- [x] Visual style (fonts, colors, spacing, table borders) is visually consistent with existing Tab 1–3 content when previewed in-browser
- [x] No new external dependencies introduced (no markdown library, no CDN addition)

</acceptance_criteria>

<test_requirements>

- [x] Manual: open the converted fragment in a browser alongside the rendered markdown (e.g. GitHub preview) and diff content section-by-section — verified via Playwright screenshot and a row/phrase-count script (39/39 table rows, 27/27 key phrases matched)
- [x] Edge cases: multi-line table cells (the §1 "Gross / outside sq ft" and "Use in calculator?" cells contain embedded `<br>`-equivalent line breaks in the source — verify these render as intended, not collapsed onto one line) — confirmed in screenshot

</test_requirements>

<technical_notes>

- Reuse existing CSS classes from `nec-load-calc.html` (e.g. `.card`, `.divider`, `.text-sm`, `.text-muted`) so the fragment inherits the app's existing look with zero new CSS.
- The source markdown's `<br>` (written as literal `<br>` inside table cells in `load-calc-field-guide.md`) should carry over as literal `<br>` in the HTML table cells — no transformation needed there.
- Keep this as a plain HTML block (headings, `<table>`, `<ul>`/`<li>`) — no JS-driven rendering.

</technical_notes>

#### Out of Scope

Wiring into the tab bar (T-035). Any styling not already present in the app's existing CSS. Automated sync with the source markdown file going forward (per Tech Spec §3 Out of Scope) — this is a one-time conversion.

---

### T-035: Wire Help tab into tab bar + print exclusion CSS

**Size:** S
**Depends on:** T-034
**Related spec section:** Tech Spec §4.2 (Tab 4 — Help), §4 Key Algorithms (Help Tab Print Exclusion)

<description>

Add the Help tab button and panel to `nec-load-calc.html`:

1. Add `<button class="tab-btn" data-tab="help">Help</button>` to `.tab-bar`, after the Panel Schedule button (`nec-load-calc.html` ~L194).
2. Add `<div class="tab-panel" id="tab-help">` containing the HTML fragment from T-034, after `#tab-panel` (~L502+).
3. No JS changes are needed for tab switching — the existing generic listener (`document.querySelectorAll('.tab-btn')...`, ~L664) already handles any `.tab-btn`/`.tab-panel` pair via the `data-tab` attribute convention.
4. Add the print exclusion rule so the Help tab never appears in either print mode, per Tech Spec "Help Tab Print Exclusion":

   ```css
   @media print {
     #tab-help {
       display: none !important;
     }
   }
   ```

   Add this inside the existing `@media print{...}` block (~L162-171), after the existing `print-report`/`print-panel` selector rules.

</description>

<acceptance_criteria>

- [x] Help tab button appears in the tab bar after "Panel Schedule", before nothing (last position)
- [x] Clicking the Help tab button shows `#tab-help` and hides the other three tab panels; clicking any other tab button hides `#tab-help`
- [x] No existing tab's behavior changes (Load Calculator, Report, Panel Schedule continue to switch exactly as before)
- [x] Triggering `body.print-report` (Print Report) does not show `#tab-help` content in print preview
- [x] Triggering `body.print-panel` (Print Panel Schedule) does not show `#tab-help` content in print preview
- [x] No console errors on page load or tab switching

</acceptance_criteria>

<test_requirements>

- [x] Manual: click through all four tabs in the browser; verify only one `.tab-panel` is visible at a time — verified via Playwright script
- [x] Manual: run Print Report and Print Panel Schedule and confirm Help content is absent in both — verified via `emulateMedia({ media: 'print' })` + computed style check
- [x] Edge cases: Help tab active, then Print Report triggered directly — verified Tab 2 (Report) remains the visible printed content, not a blank page

</test_requirements>

<technical_notes>

- This ticket touches only `nec-load-calc.html` — no other files.
- Do not add a click handler — the existing delegation-free `forEach` listener at ~L664 is fully generic and already covers any new `.tab-btn`. Adding a duplicate listener would double-fire tab switches.
- Verify `.tab-panel{display:block!important}` (the base print rule, ~L165) is what makes `#tab-help` visible by default during print — the new `#tab-help{display:none!important}` rule must come after it in source order to win the CSS specificity/cascade tie (both are `!important`; later rule wins when specificity is equal).

</technical_notes>

#### Out of Scope

A `print-help` mode (explicitly out of scope per PRD/Tech Spec). Any change to how Tab 1–3 print or switch.

---

### T-036: Tests — Help tab

**Size:** S
**Depends on:** T-035
**Related spec section:** Test Plan §4.8 (Help Tab)

<description>

Write Playwright E2E tests for the Help tab in a new file `tests/help-tab.spec.js`, covering TC-100 through TC-104 from the Test Plan.

</description>

<acceptance_criteria>

- [x] TC-100: clicking the Help tab button makes `#tab-help` the active panel and the Help button the active tab button; other panels/buttons lose `.active`
- [x] TC-101: with `body.print-report` set, `#tab-help` computes to `display: none` (and `#tab-report` remains visible)
- [x] TC-102: with `body.print-panel` set, `#tab-help` computes to `display: none` (and `#tab-panel` remains visible)
- [x] TC-103: Help tab content loads with no console errors; at least one expected table/heading from the field guide is present in `#tab-help`'s DOM
- [x] TC-104: after running a calculation (Report tab populated), visiting Help and returning to Report leaves the Report tab's rendered content unchanged

</acceptance_criteria>

<test_requirements>

- [x] New file: `tests/help-tab.spec.js`
- [x] TC-100: `page.click('.tab-btn[data-tab="help"]')`; assert `#tab-help` has class `active` and other `.tab-panel`s do not
- [x] TC-101/TC-102: set `document.body.className` via `page.evaluate()` to `'print-report'` / `'print-panel'`; assert computed style of `#tab-help` via `toHaveCSS('display', 'none')`
- [x] TC-103: assert `page.locator('#tab-help table').first()` is visible and text contains "Quick Reference"; assert no console error events fired during navigation
- [x] TC-104: run a minimal Optional Method calculation (reuse `fillProjectBasics` + `calculate` helpers), capture `#tab-report` innerHTML, click Help, click Report, re-capture innerHTML, assert equality

</test_requirements>

<technical_notes>

- Add `beforeEach` with `page.goto('/nec-load-calc.html')` matching the pattern in other spec files (e.g. `tests/ui-behavior.spec.js`).
- Print-mode tests don't need to call `window.print()` (which would hang on a headless dialog) — setting `body.className` directly and reading computed style is sufficient, matching how `@media print` CSS is exercised; if other spec files already have an established pattern for testing print CSS via `page.emulateMedia({ media: 'print' })`, prefer that for consistency — check `tests/*.spec.js` for precedent before introducing a new approach.

</technical_notes>

#### Out of Scope

Visual regression tests. Testing the literal accuracy of the Help tab's transcribed content against the source markdown (covered manually in T-034).

---
