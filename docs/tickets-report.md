# Feature Tickets: Load Calculation Report

**Status:** Draft  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 3  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                         | Size | Depends On          | Status |
| ----- | --------------------------------------------- | ---- | ------------------- | ------ |
| T-013 | RR — Report Renderer                          | M    | T-009, T-010, T-011 | DONE   |
| T-014 | Report: service summary and footer disclaimer | S    | T-013               | DONE   |
| T-015 | Print report CSS and print button             | S    | T-001, T-013        | DONE   |

---

## Feature: Load Calculation Report

Tab 2: rendered from a `CalcResult`, displays all sections with NEC citations, service summary, and engineering disclaimer. Printable.

---

### T-013: RR — Report Renderer

**Size:** M
**Depends on:** T-009, T-010, T-011
**Related spec section:** Tech Spec §4.2 (RR module), PRD §8.1 Flow 1, FR-10

<description>

Implement `RR.render(result)` which writes the complete Tab 2 report HTML from a `CalcResult`. The report is hidden until first calculation; after that it's always visible.

**Header block (two-column):**

- Left: title (`Load Calculation — {name}` or `Residential Load Calculation`), meta line (address, city/state/zip, sqft, new/existing, occupancy)
- Right (monospace stamp): Code, Method, System (120/{voltageSystem}V), Date, By (omit if blank)

**Calculation table** (5 columns: Load Description | Connected VA | Demand Factor | Calculated VA | NEC Reference):

- Section header row: section label + NEC ref (spans all columns)
- Data rows: one per `load` in `section.rows`; description + sub-note below in smaller monospace if note present
- Subtotal row: label, connVA, —, calcVA; subtotal note inline if present
- Grand total row (highlighted): TOTAL CALCULATED LOAD | totalConn | — | totalCalc

**Number formatting:** All VA values formatted with `toLocaleString()` (comma-separated).

</description>

<acceptance_criteria>

- [x] Report hidden (`display:none`) on page load; visible after first Calculate
- [x] Report title = `"Load Calculation — Smith Residence"` when project name is "Smith Residence"
- [x] Report title = `"Residential Load Calculation"` when project name is empty
- [x] Stamp shows Code, Method, System, Date; omits "By" line if calculatedBy is empty
- [x] Each section renders a header row with section label and NEC reference
- [x] Each load row shows connectedVA, \_dfLabel, \_cv, necRef
- [x] Load note (e.g. `[Largest per NEC 220.60]`) appears as sub-text below description
- [x] Section subtotal row shows correct connVA and calcVA sums
- [x] Grand total row is visually distinct (bold/highlighted)
- [x] VA numbers use locale formatting (commas): 12,000 not 12000
- [x] "Pre-populate Panel Schedule →" button is visible and switches to Tab 3

</acceptance_criteria>

<test_requirements>

- [x] All calculation E2E tests (TC-01 through TC-45) read output from the report table DOM to assert correctness
- [x] Playwright selectors: use `data-` attributes or stable element IDs on total rows for reliable querying
- [x] E2E TC-94: Calculate → Tab 2 active

</test_requirements>

<technical_notes>

- Add `data-` attributes on key output elements for Playwright: `data-total-calc`, `data-total-amps`, `data-rec-service` on the service summary boxes; `data-section-calc` on subtotal rows
- `RR.fmt = n => Math.round(n).toLocaleString()` — helper used throughout
- Section note displayed as: `<div class="section-note">${section.note}</div>` in subtotal row
- Load note displayed as: `<div class="load-subnote">${load.note}</div>` below description cell
- `#report-empty` placeholder hidden; `#report-content` shown on first render

</technical_notes>

#### Out of Scope

Service summary boxes and engineering disclaimer (T-014). Print CSS (T-015).

---

### T-014: Report service summary and engineering disclaimer

**Size:** S
**Depends on:** T-013
**Related spec section:** PRD FR-18, FR-20, §6 (report spec)

<description>

Render the three service summary boxes below the calculation table and the engineering disclaimer footer.

**Service summary (3-box grid):**

- Total Connected: `totalConn VA`
- Calculated Load: `totalCalc VA / totalAmps A`
- Recommended Service (highlighted): `{recService}A` or `User specified: {n}A` if service size was manually set

**Footer disclaimer:**

> Engineering estimate only. All installations require review by a licensed electrician and AHJ approval. Final service size subject to utility requirements and field conditions.

</description>

<acceptance_criteria>

- [x] Three service boxes render below the table with correct values from `CalcResult`
- [x] Recommended Service box is visually highlighted (accent color background)
- [x] When `project.serviceSize !== 'auto'`: box shows `User specified: {n}A`
- [x] When `project.serviceSize === 'auto'`: box shows `{recService}A`
- [x] Engineering disclaimer text is present in the report
- [x] `data-rec-service` attribute on Recommended Service box contains the numeric value for Playwright

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-04, TC-05: service size boundary values read from `data-rec-service`

</test_requirements>

<technical_notes>

- Service grid: CSS grid with 3 equal columns; middle box for Calculated Load; right box highlighted with `.service-highlight` class
- `recService` from `result.recService`; user-specified display from `result.project.serviceSize`

</technical_notes>

#### Out of Scope

Print formatting (T-015).

---

### T-015: Print report CSS and print button

**Size:** S
**Depends on:** T-001, T-013
**Related spec section:** PRD FR-11, NFR-4

<description>

Implement print-friendly CSS for the report and the Print Report button behavior.

`body.print-report` CSS: hides Tab 1 and Tab 3, nav bars, action buttons (`.no-print`); shows only the report content. Sets appropriate font sizes, page margins, and ensures the calculation table prints without horizontal overflow. Removes background colors from most elements (except service summary highlight which should print with a light shading).

**Print button handler:**

```js
body.className = "print-report";
window.print();
body.className = "";
```

</description>

<acceptance_criteria>

- [x] Clicking "Print Report" calls `window.print()` (testable via Playwright page event)
- [x] `body.className` is reset to empty string after print (even if user cancels)
- [x] Print CSS: `.no-print` elements are hidden in `print-report` mode
- [x] Table font size is legible (≥ 10px) in print
- [x] Report content fits US Letter width without horizontal scrollbar

</acceptance_criteria>

<test_requirements>

- [ ] Manual print test: open Chrome print preview; verify layout on US Letter, portrait
- [ ] Playwright: can assert `body.className === 'print-report'` briefly during print trigger (may require intercept)

</test_requirements>

<technical_notes>

- Use `@media print { body:not(.print-report) #tab-report { display:none } }` pattern
- `window.print()` is synchronous on most browsers; className reset after the call is sufficient
- Monospace stamp on report should use `font-family: var(--mono)` for AHJ-professional appearance

</technical_notes>

#### Out of Scope

Panel schedule print CSS (T-022).
