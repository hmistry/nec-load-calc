# NECLoadCalc

A free, single-file residential electrical load calculator built to NEC Article 220. No install, no server, no account — open `nec-load-calc.html` in any modern browser and start calculating.

> **Residential use only.** This tool implements NEC Article 220 for single-family dwellings. It is not intended for commercial, industrial, or multi-family occupancies.

---

## Features

- **Three NEC 220 calculation methods:** Optional (220.82), Standard (220.40+), and Measured Load (220.87) for service upgrades
- **Code edition auto-detection:** Identifies the applicable NEC edition (2017 / 2020 / 2023 or state variant) by state, with AHJ disclaimer
- **Demand factors applied automatically:** Table 220.55 (ranges), Table 220.54 (dryers), 220.53 (appliances), NEC 220.60 largest-load HVAC rule
- **Printable report:** Full NEC article citations, connected VA, calculated VA, and recommended service size
- **Panel schedule:** Pre-populate from calculation result; assign circuits to slots; 2P/3P breaker support; load summary bar
- **Save / Load worksheets:** Export and import project state as JSON — no account or server required
- **Solar PV offset:** Negative VA demand reduces total load

---

## How to Use

### 1. Open the file

Download `nec-load-calc.html` and open it directly in Chrome, Safari, or Firefox. No web server needed (CDN-loaded fonts are the only external dependency).

### 2. Fill in project info

Enter the project name, address, state, occupancy type, construction type (new / existing), and floor area (sq ft). The code edition auto-detects from the state selection; you can override it manually.

### 3. Select a calculation method

| Method        | NEC Ref | When to use                                                  |
| ------------- | ------- | ------------------------------------------------------------ |
| Optional      | 220.82  | New or existing residential — simplified, most common        |
| Standard      | 220.40+ | When full tiered demand analysis is required                 |
| Measured Load | 220.87  | Existing service upgrades using 12-month utility demand data |

### 4. Enter loads

- **Fixed loads** — pre-filled rows for lighting, small appliances, laundry, etc. Set qty to 0 to exclude.
- **HVAC loads** — enter nameplate VA; the largest single HVAC load is automatically selected per NEC 220.60.
- **Special loads** — EV charger, solar PV, pool pump, well pump, etc.
- **Custom loads** — add any load not covered by the pre-filled rows.

### 5. Calculate

Click **Calculate Load**. The app switches to the Report tab with the full calculation breakdown.

### 6. Print or proceed to panel schedule

- **Print Report** — prints Tab 2 only (panel schedule hidden).
- **Pre-populate Panel Schedule →** — assigns loads to panel slots, alternating L/R. Adjust as needed, then **Print Panel Schedule**.

### 7. Save your worksheet

Click **Save Worksheet** to download a `.json` project file. Click **Load Worksheet** in a future session to restore all fields, loads, and panel circuits.

---

## Limitations

- **Residential NEC Article 220 only.** Not valid for commercial, industrial, or multi-family occupancies.
- **Single panel.** One panel schedule per project file. Multi-panel or sub-panel layouts are not supported.
- **No automatic NEC code edition enforcement.** The app cites the detected edition in the report but does not restrict or alter calculations based on edition differences — most Article 220 math is identical across 2017/2020/2023.
- **State adoption data as of May 2026.** Auto-detected code editions may not reflect local amendments or recent AHJ adoptions. Always verify with the local building department.
- **Engineering estimate only.** All installations require review by a licensed electrician and AHJ approval. Final service size is subject to utility requirements and field conditions.
- **No offline font fallback.** The app loads fonts from Google Fonts CDN. The UI degrades gracefully to system fonts when offline, but print output may differ.

---

## Screenshots

### Load Calculator Tab

<!-- screenshot: load-calculator.png -->

![Load Calculator][loadCalculator]

_Tab 1 — project info, code edition auto-detection, and load entry for fixed, HVAC, special, and custom loads._

### Report Tab

<!-- screenshot: report.png -->

![Load Calculation Report][loadReport]

_Tab 2 — printable load calculation report with NEC citations, demand factors, and recommended service size._

### Panel Schedule Tab

<!-- screenshot: panel-schedule.png -->

![Panel Schedule][panelSchedule]

_Tab 3 — circuit schedule pre-populated from the calculation result, with load summary bar._

---

## Project Structure

```text
nec-load-calc.html        ← entire application (single file)
foo_bar-nec-load-calc.json ← sample project file for testing import
tests/
  *.spec.js               ← Playwright E2E tests
  helpers.js              ← shared test helpers (fillProjectBasics, calculate)
  fixtures/               ← test fixture data
  playwright.config.js    ← test configuration
docs/
  prod_spec.md            ← product requirements
  tech_spec.md            ← architecture and module reference
  test_plan.md            ← test strategy
  nec-calc-reference.md   ← NEC Article 220 reference notes
  tickets*.md             ← implementation tickets by feature
  code-review*.md         ← code review log
```

---

## Running Tests

Tests use [Playwright](https://playwright.dev/) and require Node.js.

```bash
cd tests
npm install
npx playwright install chromium
npm test
```

The test suite spins up a local static server (`serve`) and runs E2E tests across all calculation methods, demand factor logic, panel schedule behavior, worksheet import/export, and UI interactions.

```bash
# Run with interactive UI
npm run test:ui

# Run a specific file
npx playwright test calc-optional.spec.js

# Run a single test by title
npx playwright test --grep "TC-100"
```

### Test files

| File                             | Coverage                                               |
| -------------------------------- | ------------------------------------------------------ |
| `calc-optional.spec.js`          | Optional method (220.82)                               |
| `calc-standard.spec.js`          | Standard method (220.40+)                              |
| `calc-measured.spec.js`          | Measured Load method (220.87)                          |
| `demand-factors.spec.js`         | Table 220.55, 220.54, 220.53, 220.60                   |
| `panel-schedule.spec.js`         | Slot assignment, 2P/3P locking, load summary           |
| `worksheet-io.spec.js`           | JSON import/export, round-trip fidelity                |
| `ui-behavior.spec.js`            | Row disable, text formatting, UI state                 |
| `ui-report-enhancements.spec.js` | Report service display, disclaimer, custom load casing |

---

## JSON Worksheet Format

Schema version `1.1`, app id `nec-load-calc-residential`. Projects export as a single `.json` file containing project info, load rows (with demand factor mode and values), and the panel circuit schedule. The `panel` key is optional on import.

See [`docs/tech_spec.md`](docs/tech_spec.md) §8 for the full schema.

---

## MIT License

[MIT License][license] — free to use, modify, and distribute. Provided as-is, without warranty of any kind. You are solely responsible for all calculations and compliance with your local code.

[loadCalculator]: <docs/load-calc-tab.png>
[loadReport]: <docs/report-tab.png>
[panelSchedule]: <docs/panel-schedule-tab.png>
[license]: <LICENSE>
