# Feature Tickets: UI & Report Enhancements

**Status:** TODO
**Date:** 2026-06-16
**Version:** 1.0
**Total tickets:** 4
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                         | Size | Depends On          | Status |
| ----- | --------------------------------------------- | ---- | ------------------- | ------ |
| T-030 | FMT — Title Case for custom load descriptions | S    | T-005, T-004        | DONE   |
| T-031 | Residential disclaimer in Report tab          | S    | T-013, T-014        | DONE   |
| T-032 | Service size display: auto vs user-specified  | M    | T-013, T-014        | DONE   |
| T-033 | Tests: UI & Report Enhancements               | S    | T-030, T-031, T-032 | DONE   |

---

## Feature: UI & Report Enhancements

Small usability improvements to the Custom Loads section and Report tab.

---

### T-030: FMT — Title Case for custom load descriptions

**Size:** S
**Depends on:** T-005, T-004
**Related spec section:** Tech Spec §4.2 (FMT module, LRB module)

<description>

Extend the `FMT` module to apply Title Case to custom load `.load-desc` fields, consistent with how project name, address, and city fields are formatted.

**On blur:** when a `.load-desc` input in `#custom-list` loses focus, apply `FMT.title()` to its value.

**On `FMT.applyAll()`:** sweep all `.load-desc` inputs in `#custom-list` and apply `FMT.title()`.

Because custom rows are added dynamically, use **event delegation** on `#custom-list` (listening for `blur` on the container with a target check for `.load-desc`) rather than attaching per-row. This ensures rows added after page load are covered without needing to re-attach.

</description>

<acceptance_criteria>

- [x] Typing `"smith kitchen panel"` in a custom description and tabbing away formats it to `"Smith Kitchen Panel"`
- [x] All-caps input `"HVAC UNIT"` on blur becomes `"Hvac Unit"` (same Title Case as project fields)
- [x] Adding a second custom row and blurring its description also applies Title Case (event delegation works on dynamically added rows)
- [x] `FMT.applyAll()` applies Title Case to all existing custom descriptions before Calculate and before Save
- [x] Fixed/HVAC/Special row descriptions (readonly) are unaffected

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-98: type lowercase desc in custom row, blur → Title Case applied
- [x] E2E TC-99: add two custom rows; blur each desc → both formatted independently

</test_requirements>

<technical_notes>

- Delegation pattern (add once after LRB.init()):
  
  ```js
  document.getElementById("custom-list").addEventListener(
    "blur",
    (e) => {
      if (e.target.classList.contains("load-desc"))
        e.target.value = FMT.title(e.target.value);
    },
    true,
  ); // capture phase so blur bubbles
  ```
  
- `FMT.applyAll()` already sweeps project fields and note fields — add a sweep of `#custom-list .load-desc` to the same function
- Do NOT use `addEventListener` inside `LRB._customRow()` — that requires re-attaching on every new row and would not fire for rows added via `IO.load()`

</technical_notes>

#### Out of Scope

Note fields on custom rows (already handled by the existing Sentence Case blur delegation). Fixed/HVAC/Special descriptions (readonly, driven by def labels).

---

### T-031: Residential disclaimer in Report tab

**Size:** S
**Depends on:** T-013, T-014
**Related spec section:** Tech Spec §4.2 (RR module), PRD FR-19

<description>

Add the residential-scope disclaimer to the Report tab (Tab 2), rendered as part of the report body. It appears only after a calculation is run — not on the empty report state.

The disclaimer text is the same as on Tab 1:

> "For residential electrical load calculations only — NEC Article 220. Not for commercial or multi-family use."

The disclaimer is rendered dynamically by `RR.render()` inside `#rpt-notes`, positioned directly below the "engineering estimate only" alert and above the action buttons.

</description>

<acceptance_criteria>

- [x] The residential disclaimer is NOT visible before a calculation is run (empty report state)
- [x] After Calculate is clicked, the disclaimer appears in the rendered report
- [x] It appears directly below the "engineering estimate only" alert, above the Print/Pre-populate buttons
- [x] It uses alert-warn styling consistent with the engineering estimate alert
- [x] The disclaimer prints when `body.print-report` is active

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-100: switch to Report tab before calculating — assert `#rpt-residential-disclaimer` is NOT visible; then fill project basics, calculate, and assert it IS visible and contains "NEC Article 220"

</test_requirements>

<technical_notes>

- Rendered inside `rpt-notes` by `RR.render()` as the second alert block, after the engineering estimate alert.
- Uses `.alert.alert-warn` styling with `id="rpt-residential-disclaimer"`.
- No static HTML placement — purely dynamic.

</technical_notes>

#### Out of Scope

Panel Schedule tab disclaimer (not requested).

---

### T-032: Service size display — auto vs user-specified

**Size:** M
**Depends on:** T-013, T-014
**Related spec section:** Tech Spec §4.2 (RR module, CE, IR), PRD FR-10

<description>

Change the Report service summary block behavior based on whether the user selected `"Auto"` or a specific service size in the `#service-size` dropdown.

**Mode A — Auto (current behavior, unchanged):**

- Title: "Recommended Service"
- Value: calculated recommended service (amps), from `DFS.recService(totalAmps)`
- Sub-label: "Amps" (or current label)
- Data attribute: `data-rec-service` on the value element

**Mode B — User Specified:**

- Title: "User Specified Service"
- Value: the user's selected size (amps) from `#service-size`
- Sub-label: `"Recommended Size: {recService}A"` where `recService` is `DFS.recService(totalAmps)` — the calculated recommendation independent of the user's choice
- Data attributes: `data-user-service` on the value element; `data-rec-service` on a hidden or inline element for test access

The styling of the block (font size, weight, color) must be **identical** in both modes — only the title and sub-label text change.

**Implementation notes:**

- `IR.project()` already reads `serviceSize`; it is available in `result.project.serviceSize`
- CE already computes `recommendedService = DFS.recService(...)` and stores it in CalcResult — keep this; it is the "calculated recommendation" used in Mode B's sub-label
- `RR._buildService()` checks `result.project.serviceSize === 'auto'` to choose the display mode
- In Mode B, the displayed value is `parseInt(result.project.serviceSize)`, not `result.recommendedService`
- `data-rec-service` must always hold the calculated recommended service value (in both modes) so existing tests (TC-04, TC-05, TC-18, TC-19) keep passing

</description>

<acceptance_criteria>

- [x] When `service-size = auto`: title is "Recommended Service"; value = calculated recommendation; no sub-label change from current
- [x] When `service-size = 200`: title is "User Specified Service"; value = 200; sub-label = "Recommended Size: {calculated}A"
- [x] When `service-size = 100` and calculated recommendation is 200A: sub-label reads "Recommended Size: 200A" — visually flags the panel is undersized
- [x] When `service-size = 400` and calculated recommendation is 200A: sub-label reads "Recommended Size: 200A" — shows oversize margin
- [x] `data-rec-service` attribute always holds the calculated recommendation (not the user value) — existing TC-04, TC-05, TC-18, TC-19 pass unchanged
- [x] Styling (font, weight, color) is identical between auto and user-specified modes

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-101: service-size=auto, sqft=1000, no appliances → title = "Recommended Service"; `data-rec-service` = 100
- [x] E2E TC-102: service-size=200, sqft=1000 (calculated=100A) → title contains "User Specified Service"; displayed value = 200; sub-label contains "Recommended Size: 100A"
- [x] E2E TC-103: service-size=100, sqft=1000, AC@40500VA (calculated=200A) → sub-label contains "Recommended Size: 200A" (undersized flag)
- [x] Existing TC-04 and TC-18 (`data-rec-service` assertions) must still pass with service-size=auto

</test_requirements>

<technical_notes>

- `#service-size` select options: `auto`, `100`, `125`, `150`, `200`, `225`, `320`, `400`
- Mode check: `result.project.serviceSize === 'auto'` (the string literal from the select value)
- Sub-label format: `` `Recommended Size: ${result.recommendedService}A` ``
- Do not change the value of `result.recommendedService` — CE computes it from `DFS.recService()` regardless of what the user has specified; this is the source of truth for the sub-label in Mode B
- `data-user-service` is optional but useful for Mode B test assertions; `data-rec-service` must be present in both modes for backward-compatible test selectors

</technical_notes>

#### Out of Scope

Changing the service size select dropdown behavior. Validating whether the user-specified size is safe for the calculated load (that is a judgment left to the engineer). Panel Schedule summary bar — it already reads from `#panel-main-breaker`, not from the report service size.

---

### T-033: Tests — UI & Report Enhancements

**Size:** S
**Depends on:** T-030, T-031, T-032
**Related spec section:** Test Plan

<description>

Write Playwright E2E tests for T-030 (custom description casing), T-031 (disclaimer in report), and T-032 (service size display modes). Tests go in a new file `tests/ui-report-enhancements.spec.js`.

</description>

<acceptance_criteria>

- [x] TC-98: custom load desc blur → Title Case applied
- [x] TC-99: two custom rows; each desc formatted independently on blur
- [x] TC-100: Disclaimer is NOT shown on empty report; after calculation it appears in report with "NEC Article 220" text
- [x] TC-101: service-size=auto → title "Recommended Service" visible in report
- [x] TC-102: service-size=200, calculated<200 → "User Specified Service" title; displayed value 200; sub-label contains "Recommended Size:"
- [x] TC-103: service-size=100, calculated>100 → sub-label contains undersized recommendation
- [x] All existing calc tests (TC-04, TC-05, TC-18, TC-19) still pass with auto mode

</acceptance_criteria>

<test_requirements>

- [x] New file: `tests/ui-report-enhancements.spec.js`
- [x] TC-98: fill custom desc with lowercase, trigger blur (click elsewhere), assert Title Case
- [x] TC-99: add two custom rows, fill each desc, blur each, assert both formatted
- [x] TC-100: navigate to Report tab before calculating — assert `#rpt-residential-disclaimer` not visible; fill project basics + calculate — assert disclaimer visible and contains "NEC Article 220"
- [x] TC-101–103: use `fillProjectBasics` + `calculate` helpers; optionally `page.selectOption('#service-size', value)` before calculate; read service title and sub-label text from report
- [x] TC-104 (regression): run TC-04 equivalent with service-size=auto; assert `data-rec-service` is still the calculated value

</test_requirements>

<technical_notes>

- Report service title selector: needs a stable element — add `id="rpt-service-title"` or `data-service-mode` attribute in T-032 so tests can query it without brittle text matching
- Sub-label selector: add `id="rpt-service-sub"` or `data-service-sub` attribute
- Add `beforeEach` with `page.goto('/nec-load-calc.html')` as in other spec files

</technical_notes>

#### Out of Scope

Visual regression tests. Print layout testing (covered by existing manual test list).

---
