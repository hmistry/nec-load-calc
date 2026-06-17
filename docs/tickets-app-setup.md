# Feature Tickets: App Setup & UI Shell

**Status:** Draft  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 5  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                                           | Size | Depends On   | Status |
| ----- | --------------------------------------------------------------- | ---- | ------------ | ------ |
| T-001 | HTML file scaffold, CSS design system, three-tab layout         | M    | —            | DONE   |
| T-002 | Code edition selector with state auto-detect and AHJ disclaimer | M    | T-001        | DONE   |
| T-003 | Building & service parameters form                              | M    | T-001        | DONE   |
| T-004 | Load grid sections: Fixed, HVAC, Special, Custom (LRB module)   | M    | T-001, T-005 | DONE   |
| T-005 | FMT module: Title Case / Sentence Case + residential disclaimer | S    | T-001        | DONE   |

---

## Feature: App Setup & UI Shell

The foundational HTML file, CSS design system, tab navigation, and all Tab 1 form sections. This is the shell that all other features build into.

---

### T-001: HTML file scaffold, CSS design system, three-tab layout

**Size:** M
**Depends on:** —
**Related spec section:** Tech Spec §4.2, PRD §8.2

<description>

Create `nec-load-calc.html` — the single output file for the entire application. Implement the complete CSS design system (custom properties, typography, form controls, card layout, load grid, buttons, alerts, print modes) and the three-tab navigation shell (Load Calculator / Report / Panel Schedule). Tabs switch by toggling `.active` on `.tab-panel` and `.tab-btn` elements. The app header includes the app name and top-bar action buttons (Save Worksheet, Load Worksheet). No JavaScript logic in this ticket — structure and styles only.

Use IBM Plex Sans (body) and IBM Plex Mono (monospace/stamps) from Google Fonts CDN. Define CSS custom properties for all colors, radii, and font families so the entire design is themeable from `:root`.

</description>

<acceptance_criteria>

- [x] File is named `nec-load-calc.html` and opens correctly from the filesystem in Chrome
- [x] Three tabs render: "Load Calculator", "Report", "Panel Schedule"; clicking each shows only that panel
- [x] CSS custom properties defined in `:root` for all colors (`--bg`, `--surface`, `--accent`, `--danger`, etc.), fonts, and border radii
- [x] Card layout (`.card`, `.card-header`, `.card-body`) renders correctly with header icon + title
- [x] Load grid header (7-column: Description | VA | Voltage | Qty | Demand Factor | Note | Remove) renders at correct proportions
- [x] `.disabled-row` class sets `opacity: 0.4`
- [x] Print media: `body.print-report` shows only Tab 2; `body.print-panel` shows only Tab 3; neither shows Tab 1
- [x] Google Fonts load from CDN; app is still functional (readable) if CDN unavailable
- [x] App header shows "NECLoadCalc" logo and top-bar action buttons (non-functional placeholders in this ticket)

</acceptance_criteria>

<test_requirements>

- [x] E2E (TC-94): Tab switching shows correct panel
- [ ] Manual: verify print CSS hides inactive tabs in Chrome print preview

</test_requirements>

<technical_notes>

- Sticky header: `.top-bar` at top (z-index 200), `.tab-bar` below it (z-index 190), both `position: sticky`
- `body.className = 'print-report'` / `'print-panel'` is set before `window.print()` and reset after — implement this pattern in the print button handlers (not this ticket, but CSS must support it)
- Reference `electrical-load-calculator.html` for the existing CSS — it can be ported nearly wholesale; focus on renaming where needed

</technical_notes>

#### Out of Scope

JavaScript event handlers, form logic, calculation modules — all in later tickets.

---

### T-002: Code edition selector with state auto-detect and AHJ disclaimer

**Size:** M
**Depends on:** T-001
**Related spec section:** Tech Spec §4.2 (CM module), nec-calc-reference.md §1

<description>

Implement the `STATE_CODES` lookup and `CM` (Code Manager) module. The project info card on Tab 1 includes a State dropdown (all 50 states + DC) and a Code Edition dropdown (7 options: NEC2023, NEC2020, NEC2017, CA2022, NY2020, FL2023, TX2023).

When State changes: auto-set Code dropdown to the mapped edition; show an info banner with the amendment note (if any) and "Verify with local AHJ." If the user subsequently changes Code to a different value: show a mismatch warning banner.

An always-visible disclaimer block must appear below the code card: "Code adoption varies by AHJ. Always verify the applicable edition with your local building department. Auto-detection is based on state-level adoption data as of May 2026 and may not reflect local amendments."

</description>

<acceptance_criteria>

- [x] Selecting state CA sets code to CA2022 and shows info banner mentioning "CEC 2022" and California amendments
- [x] Selecting state MA sets code to NEC2020
- [x] Selecting state TX sets code to TX2023
- [x] All remaining states (not CA/NY/FL/TX/AK/CT/HI/MA/MN/MS/NM/VT) set code to NEC2023
- [x] Changing Code dropdown after auto-detect shows mismatch warning banner
- [x] AHJ disclaimer is always visible regardless of state selection
- [x] Info banner is dismissed/replaced when a new state is selected

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-90: CA → CA2022 + banner
- [x] E2E TC-91: TX → TX2023
- [x] E2E TC-92: MA → NEC2020
- [x] E2E TC-93: override code → mismatch warning

</test_requirements>

<technical_notes>

- `STATE_CODES` is a plain object: `{ CA: { e: 'CA2022', n: 'CEC 2022 based on NEC 2020...' }, ... }`
- `CM.detect()` reads state value, looks up `STATE_CODES`, sets code dropdown, renders banner
- Banner IDs: `#code-info-banner`, `#code-mismatch-banner` — toggle `display:none` to show/hide
- Mismatch: compare current code dropdown value to `STATE_CODES[state].e` on code `change` event

</technical_notes>

#### Out of Scope

ZIP code field auto-detect (ZIP → state mapping not in spec).

---

### T-003: Building & service parameters form

**Size:** M
**Depends on:** T-001
**Related spec section:** Tech Spec §4.2, nec-calc-reference.md §2

<description>

Implement the full project info and building parameters card on Tab 1. Fields: Project Name, Street Address, City, State, ZIP, Calculated By, Occupancy Type (select), Construction Type (radio: New / Existing), Gross Floor Area (sqft), Voltage System (radio: 120/240V / 120/208V), Service Size (select: Auto + standard sizes), Panels/Subpanels (select: 1–3), Small Appliance Circuits (select: 2–5, minimum 2), Laundry Circuits (select: 1–2, minimum 1), Calculation Method (radio: Optional / Standard / Measured Load).

Construction Type gates the Measured Load method: when New is selected, the Measured radio is disabled and dimmed. When Existing is selected, all three methods are available. Switching back to New resets method to Optional.

When Measured Load is selected, show additional fields: `measured-kw` (Max 12-month demand, kW) and `measured-add-va` (Additional load VA). Hide these fields for Optional and Standard.

</description>

<acceptance_criteria>

- [x] All fields render with correct input types, labels, and default values
- [x] Construction Type = New: Measured Load radio is disabled; Optional selected by default
- [x] Construction Type = Existing: all three method radios are enabled
- [x] Switching New → Existing → New: method resets to Optional; Measured radio re-disables
- [x] Selecting Measured Load method shows `#measured-fields` section; deselecting hides it
- [x] SA Circuits minimum selectable value is 2; Laundry minimum is 1
- [x] Voltage system radio defaults to 120/240V

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-24: Measured Method radio disabled on New construction
- [x] E2E TC-25: Switching Existing → New resets method
- [x] E2E TC-87, TC-88, TC-89: validation (handled in IR ticket, but form structure needed here)

</test_requirements>

<technical_notes>

- Element IDs must match what IR reads: `proj-name`, `proj-address`, `proj-city`, `proj-state`, `proj-zip`, `proj-by`, `occupancy`, `new-existing` (radio name), `sqft`, `voltage` (radio name), `service-size`, `panel-count`, `sa-circuits`, `laundry-circuits`, `calc-method` (radio name), `measured-kw`, `measured-add-va`, `code-select`
- Construction type change handler: `document.querySelector('[name="new-existing"]').addEventListener('change', ...)`
- Measured fields wrapper: `#measured-fields` div with `display:none` toggled by method radio change

</technical_notes>

#### Out of Scope

Form validation (in IR ticket T-007). Code auto-detect (T-002).

---

### T-004: Load grid sections — Fixed, HVAC, Special, Custom (LRB module)

**Size:** M
**Depends on:** T-001, T-005
**Related spec section:** Tech Spec §4.2 (LRB module), nec-calc-reference.md §11

<description>

Implement the `LRB` (Load Row Builder) module and populate the four load sections on Tab 1: Fixed Appliances, HVAC Loads, Special Loads, Custom Loads.

`LRB._row(def)` builds a `.load-grid-row` div with 7 columns. Fixed/HVAC/Special rows use `readonly` description inputs, an "Auto (NEC)" badge for `dfAuto:true` rows (with tooltip), and a hidden remove button. Custom rows have an editable description, numeric demand factor input, and a functional remove button.

Each section has an info box explaining its behavior. The Custom section has an "Add Custom Load" button. All pre-defined rows start with `qty=0` and `.disabled-row` class. The qty `input` event toggles `.disabled-row` based on `parseInt(qty.value) === 0`.

Pre-defined rows populated from `FIXED_DEFS`, `HVAC_DEFS`, `SPECIAL_DEFS` arrays on page load.

</description>

<acceptance_criteria>

- [x] Fixed Appliances section renders 9 rows (range through compactor) from `FIXED_DEFS`; all start qty=0 and dimmed
- [x] HVAC section renders 5 rows from `HVAC_DEFS`; all start qty=0 and dimmed
- [x] Special Loads section renders 7 rows from `SPECIAL_DEFS`; all start qty=0 and dimmed
- [x] Setting qty to 1 on any row removes `.disabled-row`; setting back to 0 restores it
- [x] Rows with `dfAuto:true` show "Auto (NEC)" badge with tooltip; rows with `dfAuto:false` show numeric input
- [x] "Add Custom Load" appends a blank custom row; clicking ✕ removes only that row
- [x] Custom rows have editable description, VA, voltage, qty (min 1), demand factor, note fields
- [x] Info boxes display correct text for each section

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-85: qty=0 adds .disabled-row
- [x] E2E TC-86: qty=1 removes .disabled-row
- [x] E2E TC-96: Add Custom Load appends row
- [x] E2E TC-97: ✕ removes custom row

</test_requirements>

<technical_notes>

- `data-id` attribute on each row must match the def's `id` (e.g. `data-id="range"`) so IR can query by id
- dfAuto tooltip: `title="NEC demand factor auto-applied. Default: {dfVal*100}%. Override by entering a number."`
- Custom row ids: auto-incrementing `c1`, `c2`, etc. via `LRB._cidx`
- List container IDs: `#fixed-list`, `#hvac-list`, `#special-list`, `#custom-list`
- FIXED_DEFS, HVAC_DEFS, SPECIAL_DEFS must be defined before LRB runs on page load

</technical_notes>

#### Out of Scope

Reading values from rows (IR ticket T-007). Demand factor computation (DFS ticket T-006).

---

### T-005: FMT module: text casing and residential scope disclaimer

**Size:** S
**Depends on:** T-001
**Related spec section:** Tech Spec §4.2 (FMT module), PRD FR-17, FR-19

<description>

Implement the `FMT` (Format) module with Title Case and Sentence Case utilities. Apply casing on `blur` events for project fields and load description/note fields. Apply `FMT.applyAll()` before Calculate and before Save Worksheet.

Also add the residential-only scope disclaimer to the UI — a permanently visible notice on Tab 1 stating this tool is for residential NEC Article 220 calculations only.

</description>

<acceptance_criteria>

- [x] `FMT.title("smith residence")` returns `"Smith Residence"`
- [x] `FMT.sentence("NEED TO VERIFY")` returns `"Need to verify"`
- [x] Project fields (name, address, city, calculated-by) apply Title Case on blur
- [x] Load note fields apply Sentence Case on blur
- [x] Residential disclaimer is visible on Tab 1: text includes "Residential" and "NEC Article 220"
- [x] `FMT.applyAll()` is callable and applies formatting to all relevant fields

</acceptance_criteria>

<test_requirements>

- [x] No dedicated E2E tests for casing; covered incidentally by worksheet round-trip tests
- [ ] Manual: type lowercase in project name field, tab away → Title Case applied

</test_requirements>

<technical_notes>

- Title Case: `s.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())`
- Sentence Case: `const t = s.trim(); t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()`
- Disclaimer text: "For residential electrical load calculations only — NEC Article 220. Not for commercial or multi-family use."
- Apply blur listeners after LRB builds rows (or use event delegation on the list containers)

</technical_notes>

#### Out of Scope

Panel schedule description field casing (handled in panel ticket T-014).
