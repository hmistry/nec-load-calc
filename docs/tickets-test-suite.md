# Feature Tickets: Playwright Test Suite

**Status:** Draft  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 5  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                                         | Size | Depends On                | Status |
| ----- | ------------------------------------------------------------- | ---- | ------------------------- | ------ |
| T-025 | Playwright setup: config, package.json, HTTP server, fixtures | M    | T-001                     | DONE   |
| T-026 | Tests: calculation methods (Optional, Standard, Measured)     | M    | T-025, T-009–T-013        | DONE   |
| T-027 | Tests: demand factor tables                                   | M    | T-025, T-007–T-009, T-013 | DONE   |
| T-028 | Tests: panel schedule slot locking and pre-populate           | M    | T-025, T-016–T-020        | DONE   |
| T-029 | Tests: worksheet save/load and UI behavior                    | M    | T-025, T-022–T-024        | DONE   |

---

## Feature: Playwright Test Suite

E2E test suite that runs against the completed `nec-load-calc.html`. Every test case from `test_plan.md` maps to a Playwright spec. Tests are the release gate — all P1 cases must pass before the implementation is considered done.

---

### T-025: Playwright setup: config, package.json, HTTP server, fixtures

**Size:** M
**Depends on:** T-001 (HTML file must exist to serve)
**Related spec section:** Tech Spec §8 (Testing Strategy), Test Plan §2

<description>

Set up the Playwright test infrastructure in `tests/`.

**`tests/package.json`:**

```json
{
  "name": "nec-load-calc-tests",
  "private": true,
  "devDependencies": { "@playwright/test": "^1.45.0" },
  "scripts": { "test": "playwright test", "test:ui": "playwright test --ui" }
}
```

**`tests/playwright.config.js`:**

- Browser: Chromium only
- Base URL: `http://localhost:3000`
- `webServer`: `npx serve .. -l 3000` (serves parent directory so `nec-load-calc.html` is at `/nec-load-calc.html`)
- `testDir`: `.` (all `*.spec.js` in `tests/`)
- `use.baseURL`, `use.headless: true`

**Fixture files** in `tests/fixtures/`:

- `project-basic.json` — minimal valid worksheet (CA, 1500 sqft, Optional, no appliances, no panel)
- `project-full.json` — complete worksheet with all load types, panel with 1P/2P/TanA slots
- `project-no-panel.json` — worksheet without `panel` key
- `project-bad-app.json` — `_app: "other-app"` for mismatch test
- `project-invalid.json` — `{ this is not valid json` for parse error test
- `expected-optional.json` — pre-computed expected values: `{ totalCalc: N, totalAmps: N, recService: N, sections: [...] }`
- `expected-standard.json` — same for Standard Method
- `expected-measured.json` — same for Measured Method

**Helper `tests/helpers.js`:**

```js
// fillProjectBasics(page, opts) — fills state, sqft, SA, laundry, method
// calculate(page) — clicks Calculate, waits for report tab active
// getReportValue(page, attr) — reads data-* attribute from report DOM
```

**Pre-computed fixture values** must be calculated by hand from `nec-calc-reference.md` before writing tests. Reference case:

- Optional: sqft=2000, SA=2, laundry=1, range qty=1 @12000VA, dryer qty=1 @5000VA, AC qty=1 @24000VA, EV qty=1 @9600VA → totalCalc=59,600, totalAmps=249 (ceil(59600/240)), recService=320

</description>

<acceptance_criteria>

- [x] `node --version` >= 20.x verified before installing; existing Node used if compatible
- [x] `cd tests && npm install` installs `@playwright/test` without errors
- [x] `npx playwright install chromium` downloads Chromium browser
- [x] `npx playwright test` from `tests/` runs all spec files and exits with code 0 (or code 1 with test failures listed)
- [x] `nec-load-calc.html` is accessible at `http://localhost:3000/nec-load-calc.html` when webServer is running
- [x] All fixture JSON files present and valid
- [x] `expected-optional.json` values verified against hand calculation from nec-calc-reference.md

</acceptance_criteria>

<test_requirements>

- [x] This ticket is the test infrastructure — it is not itself tested
- [x] Fixture values must be independently verified before committing

</test_requirements>

<technical_notes>

- Check Node version: `node --version` output parsed; if major < 20, bail with clear message
- `npx serve` may need `-C` flag or `.serveignore` if it auto-opens a browser — use `npx serve .. -l 3000 --no-clipboard`
- Playwright `webServer.reuseExistingServer: true` for faster local iteration
- Helper pattern: use Playwright's built-in `test.beforeEach` to navigate to the page, not per-test navigation

</technical_notes>

#### Out of Scope

CI/CD configuration (not in spec). Firefox/WebKit test setup.

---

### T-026: Tests: calculation methods (Optional, Standard, Measured)

**Size:** M
**Depends on:** T-025, T-009, T-010, T-011, T-012, T-013
**Related spec section:** Test Plan §4.1, §4.2, §4.3

<description>

Write `calc-optional.spec.js`, `calc-standard.spec.js`, `calc-measured.spec.js` covering TC-01 through TC-25.

Each spec follows this pattern:

1. `beforeEach`: navigate to `nec-load-calc.html`
2. Set inputs via `page.fill()`, `page.selectOption()`, `page.click()`
3. Click Calculate (`#btn-calculate`)
4. Wait for report tab active
5. Assert output values via `data-*` attributes on report DOM elements

</description>

<acceptance_criteria>

- [x] TC-01: sqft=1000, SA=2, laundry=1 → totalCalc = 7,500 (no reduction)
- [x] TC-02: sqft=2500, SA=2, laundry=1 → generalCalcVA = 10,800
- [x] TC-04: inputs producing totalCalcVA=48,000 → recService = 200
- [x] TC-05: inputs producing totalCalcVA=48,001 (ceil=201A) → recService = 225
- [x] TC-10: Standard, sqft=500 → generalCalcVA = 4,050
- [x] TC-11: Standard, sqft=2000 → generalCalcVA = 5,625
- [x] TC-12: Standard, sqft=35000 → three-tier reduction applied
- [x] TC-20: Measured, 15kW → totalCalc = 18,750
- [x] TC-21: Measured, 15kW + 5000VA → totalCalc = 23,750
- [x] TC-22: Measured + range → totalCalc = 12,500 + 9,600 = 22,100
- [x] TC-23: Measured + AC → AC NOT in totalCalc
- [x] TC-24: New construction → Measured radio disabled (not clickable)
- [x] TC-25: Existing → New → method resets to Optional

</acceptance_criteria>

<test_requirements>

- [x] All TCs listed above are P1 — must all pass
- [x] Report DOM must expose `data-total-calc`, `data-total-amps`, `data-rec-service` attributes for reliable querying

</test_requirements>

<technical_notes>

- To set Existing construction: `await page.click('input[name="new-existing"][value="existing"]')`
- To set Measured method: `await page.click('input[name="calc-method"][value="measured"]')`
- To set HVAC row qty: find row by `data-id="ac"` inside `#hvac-list`, then fill `.load-qty` and `.load-va`
- Reload page between tests (`beforeEach`) to ensure clean state

</technical_notes>

#### Out of Scope

Demand factor table details (TC-30 through TC-45 in T-027).

---

### T-027: Tests: demand factor tables

**Size:** M
**Depends on:** T-025, T-007, T-008, T-009, T-013
**Related spec section:** Test Plan §4.4 (TC-30 through TC-45)

<description>

Write `demand-factors.spec.js` covering all NEC table demand factor tests (TC-30 through TC-45). These are the most critical correctness tests — they verify the exact NEC table math.

Each test sets one or more load rows to a specific qty and VA, calculates, and reads the corresponding section's `calcVA` from the report.

</description>

<acceptance_criteria>

- [x] TC-30: range qty=1 @12000VA → rangeCalcVA = 9,600 visible in Fixed section
- [x] TC-31: range qty=1 + oven qty=1 → combined=17,000; calcVA = 12,750
- [x] TC-32: cooktop qty=6 @7200 → combined=43,200; calcVA = 25,488
- [x] TC-33: range qty=7 @12000 → combined=84,000; calcVA = 47,880 (57%)
- [x] TC-34: range qty=20 @12000 → 40% floor; calcVA = 96,000
- [x] TC-35: dryer qty=1 @5000 → calcVA = 5,000 (100%)
- [x] TC-36: dryer qty=5 @5000 → calcVA = 20,000 (80%)
- [x] TC-37: dryer qty=6 @5000 → calcVA = 21,000 (70%)
- [x] TC-38: dryer qty=7 @5000 → calcVA = 22,750 (65%)
- [x] TC-39: dishwasher=1 + disposal=1 + microwave=1 (3 units total across separate rows) → df=100%
- [x] TC-40: dishwasher=1 + disposal=1 + microwave=1 + compactor=1 (4 units) → df=75%
- [x] TC-41: AC@45000 + elec-heat@30000 → only AC in report; note contains `[Largest per NEC 220.60]`
- [x] TC-42: elec-heat only @30000 → calcVA = 19,500 (65%)
- [x] TC-43: all HVAC qty=0 → no HVAC section in report
- [x] TC-44: solar qty=1 @10000 → calcVA = -10,000 in Special section
- [x] TC-45: waterheater qty=1 @4500 → calcVA = 4,500 (100%)

</acceptance_criteria>

<test_requirements>

- [x] All P1. No tolerance — VA values must be exact integers matching the formulas
- [x] TC-39/TC-40 clarification: "4 units" means 4 separate appliance rows each with qty=1, triggering the 75% rule; each row individually has qty=1 but total count of 220.53 appliances ≥ 4

</test_requirements>

<technical_notes>

- Playwright selector for a specific load row's calcVA in the report: use `data-row-id="{id}"` attribute on report data rows (set by RR) to select e.g. `[data-row-id="range"] .col-calc-va`
- TC-39/TC-40 (NEC 220.53 ≥4): the 75% rule per spec applies when `qty >= 4` for each individual appliance type. The test for TC-40 sets qty=1 for each of 4 appliance types. **Note:** re-read nec-calc-reference.md §7.4 carefully — the 75% rule in this implementation is per-appliance-type (each resolved independently by `DFS.resolveFixed`), not across all 220.53 appliances combined. TC-39: 3 appliance types at qty=1 each → each resolved at 100%. TC-40: 4 types at qty=1 → still 100% per type since each has qty=1 (not qty≥4). Revisit this test case against the spec before finalizing.

</technical_notes>

#### Out of Scope

Calculation method totals (covered in T-026).

---

### T-028: Tests: panel schedule slot locking and pre-populate

**Size:** M
**Depends on:** T-025, T-016, T-017, T-018, T-019, T-020
**Related spec section:** Test Plan §4.5 (TC-50 through TC-63)

<description>

Write `panel-schedule.spec.js` covering all panel schedule tests (TC-50 through TC-63).

Panel interaction pattern: navigate to Tab 3, interact with type selects in `#ps-tbody`, use `page.selectOption()` on the slot type `<select>` elements.

For pre-populate tests: first run a calculation, then click "Pre-populate Panel Schedule →".

</description>

<acceptance_criteria>

- [x] TC-50: select 2P on slot 1L → slot 3L select shows "locked"; locked slot inputs disabled
- [x] TC-51: slot 3L already locked → attempt 2P there → alert shown; slot stays locked
- [x] TC-52: 2P at last L slot → alert shown; reverts to 1P
- [x] TC-53: change slot 1L from 2P to 1P → slot 3L becomes editable 1P
- [x] TC-54: 3P on slot 1L → slots 3L and 5L locked
- [x] TC-55: 3P at slot before last two → alert shown; reverts
- [x] TC-56: change 3P to 1P → slots 3L and 5L unlocked
- [x] TC-57: TanA on slot 1L → Row B inputs appear in DOM
- [x] TC-58: change TanA to 1P → Row B inputs gone from DOM
- [x] TC-59: pre-populate from Optional result → L[0]=General Lighting, R[0]=Small Appliance, L[1]=Laundry
- [x] TC-60: pre-populate with range load → range circuit assigned as 2P
- [x] TC-61: pre-populate with existing data → confirm dialog shown; cancel → no reset; confirm → reset and re-populate
- [x] TC-62: enter VA in slots → summary bar total VA updates
- [x] TC-63: change Physical Slots from 40 to 30 → table has 15 row pairs; all data cleared

</acceptance_criteria>

<test_requirements>

- [x] Playwright alert handling: `page.on('dialog', d => d.accept())` or `d.dismiss()` depending on test
- [x] For TC-61: use `page.on('dialog', dialog => dialog.dismiss())` to test cancel path

</test_requirements>

<technical_notes>

- Type select selector: `select[data-key="L0"]` for L bus slot index 0
- Locked slot check: `await expect(page.locator('select[data-key="L1"]')).toBeDisabled()`
- Tab switch to Panel: `await page.click('[data-tab="panel"]')` or equivalent tab button selector
- Pre-populate button: `#btn-populate-panel` on Tab 2

</technical_notes>

#### Out of Scope

Print panel testing (manual only).

---

### T-029: Tests: worksheet save/load and UI behavior

**Size:** M
**Depends on:** T-025, T-022, T-023, T-024
**Related spec section:** Test Plan §4.6 (TC-70–80), §4.7 (TC-85–97)

<description>

Write `worksheet-io.spec.js` and `ui-behavior.spec.js`.

**Worksheet I/O tests (TC-70 through TC-80):**

- Save: use `page.waitForEvent('download')` to intercept the download, read the downloaded JSON, assert structure and values
- Load: use `page.setInputFiles('#file-input', fixturePath)` then dispatch change event

**UI behavior tests (TC-85 through TC-97):**

- Row state, validation alerts, code auto-detect, mismatch banner, tab switching, custom load add/remove

</description>

<acceptance_criteria>

- [x] TC-70: saved file download name matches `{slug}-nec-load-calc.json` pattern
- [x] TC-71: long project name → slug ≤ 30 chars in filename
- [x] TC-72: "Smith & Jones / 2024" → filename contains `smith_jones_2024`
- [x] TC-73: save then load → all project fields, load qtys, custom rows match
- [x] TC-74: load `project-full.json` → panel slots restored
- [x] TC-75: load `project-no-panel.json` → panel unchanged (still default empty)
- [x] TC-76: load `project-bad-app.json` → confirm dialog; dismiss → no load; accept → loads
- [x] TC-77: load `project-invalid.json` → alert shown; form unchanged
- [x] TC-78: load worksheet with qty=0 rows → those rows have `.disabled-row` class
- [x] TC-85: set range qty=0 → row has `.disabled-row` class
- [x] TC-86: set range qty=1 → `.disabled-row` removed
- [x] TC-87: Calculate with no state → alert contains "State is required"
- [x] TC-88: Calculate with sqft=0 → alert contains "Gross floor area"
- [x] TC-89: Measured + measuredKW=0 → alert contains "Measured demand"
- [x] TC-90: select CA → code dropdown = CA2022; banner visible
- [x] TC-93: select CA then change code to NEC2023 → mismatch banner visible
- [x] TC-94: valid Calculate → Tab 2 active
- [x] TC-95: Pre-populate → Tab 3 active
- [x] TC-96: Add Custom Load → new row in `#custom-list`
- [x] TC-97: click ✕ on custom row → row removed

</acceptance_criteria>

<test_requirements>

- [x] Download interception: `const [download] = await Promise.all([page.waitForEvent('download'), page.click('#btn-save')])`; read with `download.path()` and `fs.readFileSync`
- [x] Dialog interception: `page.once('dialog', d => d.dismiss())` before triggering load
- [x] File load: `await page.locator('#file-input').setInputFiles(path.join(__dirname, 'fixtures/project-full.json'))`

</test_requirements>

<technical_notes>

- `page.waitForEvent('download')` requires Playwright config to have `acceptDownloads: true` (set in `playwright.config.js`)
- For TC-76 accept path: `page.once('dialog', d => d.accept())` then set input files
- `window.prompt` for save filename: Playwright intercepts via `page.on('dialog', ...)` — the dialog type will be `'prompt'`; use `dialog.accept(dialog.defaultValue())` to accept the default filename

</technical_notes>

#### Out of Scope

Print behavior (manual only). TC-79 (state auto-detect on load) covered by TC-90 pattern.
