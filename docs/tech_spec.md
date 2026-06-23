# Tech Spec: NECLoadCalc — NEC Residential Electrical Load Calculator

**Status:** Approved  
**Version:** 1.0  
**Date:** 2026-06-23  
**Author:** HM / Claude Code  
**Reviewers:** —  
**Related PRD:** [prod_spec.md](prod_spec.md)

---

## Table of Contents

- [1. Overview](#1-overview)
- [2. Context](#2-context)
- [3. Requirements](#3-requirements)
- [4. Architecture](#4-architecture)
- [5. Implementation Plan](#5-implementation-plan)
- [6. Security & Privacy](#6-security--privacy)
- [7. Observability](#7-observability)
- [8. Testing Strategy](#8-testing-strategy)
- [9. Risks & Mitigations](#9-risks--mitigations)
- [10. Open Questions](#10-open-questions)
- [11. References](#11-references)

---

## 1. Overview

### 1.1 Summary

NECLoadCalc is a single-file HTML application implementing NEC Article 220 residential electrical load calculations with an integrated panel schedule and JSON worksheet save/load. The app is implemented in vanilla JS (no framework, no build step) organized as a pipeline of plain module objects. A Playwright E2E test suite runs against the HTML file directly to verify calculation correctness against known NEC 220 reference values. This is a clean-break rewrite of a prior partial implementation (`electrical-load-calculator.html`), retaining the module architecture but fixing calculation correctness, completing the panel schedule, and adding full test coverage.

---

## 2. Context

### Constraints

- **Single HTML file** — the entire application (HTML, CSS, JS) ships as `nec-load-calc.html`. No build step, no package manager, no bundler.
- **No backend** — all computation is client-side. No API calls for calculation logic.
- **CDN dependency** — Google Fonts (IBM Plex Sans + IBM Plex Mono) loaded at runtime. App is functional without them (fonts degrade gracefully).
- **Testing** — Playwright E2E tests run headlessly against the HTML file served via a local HTTP server (`npx serve` or equivalent). Tests run on **Chromium only** (Playwright's bundled Chromium; no system browser required). Firefox and Safari are manual-test targets. Test files live in `tests/` alongside the HTML file. The `tests/` folder has its own `package.json` with `@playwright/test` as the only dev dependency — the app HTML itself has zero dependencies. Use the system Node.js installation if `node --version` reports >= 20.x; only install a newer version if the system version is below that.
- **Browser targets** — Chrome, Firefox, Safari, Edge (current stable). Automated tests run on Chromium; cross-browser is manual.
- **Prior implementation** — `electrical-load-calculator.html` exists and is ~90% complete. Module structure and most logic are sound. Known issues: calculation correctness unverified, panel schedule incomplete, import/export uses old schema (`eleccalc-residential` v1.0). This spec targets a verified, complete implementation.

### NEC Reference

All demand factor formulas, table values, and code edition mappings are in [`nec-calc-reference.md`](nec-calc-reference.md). The Tech Spec references section numbers there (e.g. `§7.2`) rather than repeating formulas.

---

## 3. Requirements

### In Scope

All FR-1 through FR-22 from `prod_spec.md`. Key technical requirements:

- Three calculation methods: Optional (220.82), Standard (220.40+), Measured (220.87)
- Demand factor tables: NEC 220.53, 220.54, 220.55 (Column C simplified), 220.60
- Panel schedule: 1P / 2P / 3P / Tandem breaker types with slot locking
- Worksheet schema: `nec-load-calc-residential` v1.1 (clean break from prior `eleccalc-residential` v1.0)
- Save filename default: `{project-slug}-nec-load-calc.json`, user-editable before download
- Playwright test suite covering all three calc methods and panel slot logic
- Help tab (FR-22): fourth tab, static HTML reference content hand-converted from `docs/load-calc-field-guide.md`; no JS module, no data model, no worksheet schema impact; excluded from both print modes

### Out of Scope

Matches PRD §12. Additionally:

- Migration path from `eleccalc-residential` v1.0 JSON files (clean break)
- IE11 or legacy browser support
- Offline font bundling (CDN fonts acceptable)
- Markdown parsing/rendering at runtime for the Help tab (content is hand-converted to static HTML once; see §4.2)
- Keeping the Help tab in sync automatically if `docs/load-calc-field-guide.md` changes later (manual re-conversion required)
- Search/filter within the Help tab; print-help mode; contextual inline help (tooltips) elsewhere in the UI

### Assumptions

- Users run the file from a local filesystem or simple HTTP server — no deployment infrastructure required
- Print testing is manual; Playwright does not verify print output
- NEC calculation correctness is validated against the formulas in `nec-calc-reference.md`, not against third-party software output

---

## 4. Architecture

### 4.1 Current Implementation

`electrical-load-calculator.html` implements the full module pipeline with the following status:

| Module | Status | Notes |
| -------- | -------- | ------- |
| `FIXED_DEFS`, `HVAC_DEFS`, `SPECIAL_DEFS` | Complete | Static load definition arrays |
| `STATE_CODES` | Complete | All 50 states + DC mapped |
| `Load` (class) | Complete | `connectedVA` getter correct |
| `DFS` | Needs audit | Demand factor math implemented; Table 220.55 and 220.54 logic needs E2E verification |
| `CE` | Needs audit | All three methods implemented; correctness unverified against known values |
| `FMT` | Complete | Title Case / Sentence Case on blur |
| `LRB` | Complete | DOM row builders for all section types |
| `IR` | Needs audit | Reads form → Load objects; dfAuto detection path needs review |
| `RR` | Needs audit | Report renders; NEC citation display needs review |
| `CM` | Complete | State auto-detect and mismatch banner |
| `PC` | Incomplete | Panel render and slot locking partially implemented; Tandem Row B rendering incomplete |
| `IO` | Incomplete | Import/export exists under old schema; needs rename + new schema |

### 4.2 Proposed Architecture

No structural changes to the module pipeline. Output file renamed `nec-load-calc.html`. Modules retained with targeted fixes:

```text
[HTML Form — Tab 1]
       │
       ▼
  IR.project()          → ProjectParams
  IR.fixed()            → Load[]   (with _cv, _dfLabel pre-computed)
  IR.hvac()             → Load[]
  IR.special()          → Load[]
  IR.custom()           → Load[]
       │
       ▼
  CE.optional()         ┐
  CE.standard()         ├─ → CalcResult { sections[], totalConn, totalCalc,
  CE.measured()         ┘              totalAmps, recService, generatedAt }
       │
       ├──────────────────────────────────────┐
       ▼                                      ▼
  RR.render(result)                    PC.populate(result)
  [Tab 2 — Report]                     [Tab 3 — Panel Schedule]
       │                                      │
       ▼                                      ▼
  window.print()                        window.print()
  (print-report CSS)                    (print-panel CSS)
       │
       ▼
  IO.save() / IO.load()
  [Worksheet JSON]

  [Tab 4 — Help]  (static HTML, no module, no data flow in/out)
```

**Tab 4 — Help** is a static content panel only. It is wired into the existing generic tab-switching listener (`.tab-btn` / `.tab-panel`, `nec-load-calc.html` data-tab attribute pattern) with no new JS required beyond adding the button and panel markup. It receives no data from `IR`/`CE`/`IO` and exports nothing to the worksheet schema.

<api_design>

### Module Interface Contracts

#### IR — Input Reader

```js
IR.project()  → ProjectParams
IR.fixed()    → Load[]      // active rows only (qty > 0); _cv + _dfLabel set
IR.hvac()     → Load[]      // active rows only
IR.special()  → Load[]      // active rows only
IR.custom()   → Load[]      // rows where desc or va is non-empty
IR.validate(p: ProjectParams) → string[]  // error messages; empty = valid
```

#### CE — Calculation Engine

```js
CE.optional(p, fixed, hvac, special, custom)  → CalcResult
CE.standard(p, fixed, hvac, special, custom)  → CalcResult
CE.measured(p, fixed, _hvac, _special, custom) → CalcResult
  // measured: hvac and special args accepted but ignored
```

#### DFS — Demand Factor Service

```js
DFS.rangeCalcVA(totalNameplateVA: number, qty: number)   → number
DFS.dryerCalcVA(totalNameplateVA: number, qty: number)   → number
DFS.resolveFixed(id: string, connectedVA: number, qty: number)
  → { calcVA: number, dfLabel: string, necRef: string }
DFS.lightingDemand(va: number)  → number   // Standard Method tiered demand
DFS.recService(amps: number)    → number   // smallest standard size ≥ amps
```

#### RR — Report Renderer

```js
RR.render(result: CalcResult) → void   // mutates Tab 2 DOM
```

#### PC — Panel Controller

```js
PC.L: PanelSlot[]
PC.R: PanelSlot[]
PC._render()               → void   // rebuilds ps-tbody from PC.L / PC.R
PC.populate(result: CalcResult) → void  // resets slots, assigns loads, renders
```

#### IO — Worksheet I/O

```js
IO.save()              → void   // prompts filename, triggers download
IO.load(file: File)    → void   // parses JSON, restores all form state
```

#### FMT — Casing Utilities

```js
FMT.title(s: string)    → string
FMT.sentence(s: string) → string
FMT.applyAll()          → void   // applies to all project + load + panel fields
```

</api_design>

<data_model>

### Data Model

#### ProjectParams (runtime object)

```js
ProjectParams {
  name:             string
  address:          string
  city:             string
  state:            string           // 2-letter postal abbreviation
  zip:              string
  calculatedBy:     string
  codeEdition:      string           // 'NEC2023' | 'NEC2020' | 'NEC2017' | 'CA2022' | 'NY2020' | 'FL2023' | 'TX2023'
  occupancy:        string           // 'single-family' | 'condo' | 'adu'
  isNew:            boolean          // true = New, false = Existing
  sqft:             number
  voltageSystem:    240 | 208
  serviceSize:      string           // 'auto' | '100' | '125' | '150' | '200' | '225' | '320' | '400'
  panelCount:       number           // 1 | 2 | 3
  saCircuits:       number           // 2–5
  laundryCircuits:  number           // 1–2
  calcMethod:       string           // 'optional' | 'standard' | 'measured'
  measuredKW:       number           // 0 if not used
  measuredAddVA:    number           // 0 if not used
}
```

#### Load (class)

```js
Load {
  id:           string
  description:  string
  ratedVA:      number
  voltage:      120 | 240
  quantity:     number
  dfAuto:       boolean    // true = NEC table DF applied by DFS; false = use dfVal
  dfVal:        number     // manual override; -1.0 for solar offset
  note:         string
  necRef:       string

  // Set by IR before passing to CE:
  _cv:          number     // calculated VA for this load
  _dfLabel:     string     // display string e.g. 'Auto (Tbl 220.55)', '75%', '-100%'

  // Getter:
  connectedVA:  number     // ratedVA × quantity (not demand-adjusted)
}
```

#### CalcResult

```js
CalcResult {
  method:         string       // e.g. 'Optional Method (NEC 220.82)'
  codeEdition:    string
  voltageSystem:  240 | 208
  project:        ProjectParams
  sections:       Section[]
  totalConn:      number       // sum of all section connVA
  totalCalc:      number       // sum of all section calcVA
  totalAmps:      number       // ceil(totalCalc / voltageSystem)
  recService:     number       // from DFS.recService(totalAmps)
  generatedAt:    Date
}

Section {
  label:   string
  necRef:  string
  rows:    Load[]
  connVA:  number
  calcVA:  number
  note:    string    // subtotal annotation e.g. 'First 10,000 VA @ 100%; remainder @ 40%'
}
```

#### PanelSlot

```js
PanelSlot {
  num:   number      // physical slot number; L = 1,3,5,…  R = 2,4,6,…
  side:  'L' | 'R'
  type:  '1P' | '2P' | '3P' | 'TanA' | 'locked'
  desc:  string
  amps:  string
  va:    number
  tanB:  { desc: string, amps: string, va: number } | null
}
```

#### Worksheet JSON Schema (v1.1)

```jsonc
{
  "_app": "nec-load-calc-residential", // validates on import
  "_schema": "1.1",
  "_exported": "ISO 8601 timestamp",

  "project": {
    // All ProjectParams fields serialized as strings
    "name": "Smith Residence",
    "state": "CA",
    "sqft": "2400",
    "voltageSystem": "240",
    "isNew": true, // boolean preserved
    "calcMethod": "optional",
    // ... all other ProjectParams fields
  },

  "loads": {
    "fixed": [
      {
        "id": "range",
        "va": "12000",
        "voltage": "240",
        "qty": "1",
        "dfMode": "auto", // "auto" | "manual"
        "dfValue": "", // numeric string if manual, empty if auto
        "note": "",
      },
      // one entry per FIXED_DEFS item, including qty=0 rows
    ],
    "hvac": [
      /* same shape, one per HVAC_DEFS */
    ],
    "special": [
      /* same shape, one per SPECIAL_DEFS */
    ],
    "custom": [
      {
        "desc": "Shop Compressor",
        "va": "3000",
        "voltage": "240",
        "qty": "1",
        "df": "1.00",
        "note": "",
      },
      // only user-added rows exported
    ],
  },

  "panel": {
    // optional key — omitted if panel is empty/default
    "name": "Panel A — Main",
    "mainBreaker": "200",
    "slots": "40",
    "voltage": "240",
    "bus": "200",
    "location": "",
    "L": [
      { "num": 1, "type": "1P", "desc": "", "amps": "", "va": 0, "tanB": null },
    ],
    "R": [
      /* same shape */
    ],
  },
}
```

**Import validation:**

1. Parse JSON — alert `Invalid JSON file.` and abort on parse error
2. Check `_app === 'nec-load-calc-residential'` — if mismatch, `confirm()` `This may not be a NECLoadCalc file. Import anyway?`
3. Restore fields — null / undefined / empty-string values skip the element (leave unchanged)
4. Fire `input` events on qty fields to update disabled-row state
5. Call `CM.detect()` if state field was restored

**Save filename:** Default `{slug}-nec-load-calc.json` where:

```js
slug =
  name
    .replace(/[^a-z0-9]+/gi, "_")
    .toLowerCase()
    .slice(0, 30)
    .replace(/_$/, "") || "project";
// "Smith Residence - 123 Main St" → "smith_residence_123_main_st"
```

Slug capped at 30 characters, runs of non-alphanumeric chars collapsed to single underscore, trailing underscore trimmed. User is presented with an editable filename prompt before download.

</data_model>

### Key Algorithms

#### HVAC Largest-Load Selection (NEC 220.60)

```text
activeHVAC = hvacLoads.filter(l => l.quantity > 0 && l._cv > 0)
if activeHVAC is empty: omit HVAC section entirely

largest = activeHVAC.reduce((a, b) => a.connectedVA > b.connectedVA ? a : b)
largest.note += ' [Largest per NEC 220.60]'
// Only `largest` is included in the HVAC section; others discarded
```

#### Panel Slot Locking (2P / 3P)

```text
On type select change to '2P':
  if arr[idx+1] does not exist OR arr[idx+1].type is 'locked' or 'TanA':
    alert("Cannot place 2P at slot {n} — insufficient adjacent free slots.")
    revert select to '1P'
  else:
    arr[idx].type = '2P'
    arr[idx+1].type = 'locked'

On type select change to '3P':
  if arr[idx+1] or arr[idx+2] missing OR either is 'locked' or 'TanA':
    alert(...)
    revert to '1P'
  else:
    arr[idx].type = '3P'
    arr[idx+1].type = 'locked'
    arr[idx+2].type = 'locked'

On type select change away from '2P':
  arr[idx+1].type = '1P'   // unlock

On type select change away from '3P':
  arr[idx+1].type = '1P'
  arr[idx+2].type = '1P'

On type select change away from 'TanA':
  arr[idx].tanB = null
```

#### Pre-Populate Panel Assignment

**Guard:** If the panel schedule has any non-empty slots (any `desc`, `amps`, or `va` set), show `confirm("Re-populating will reset all circuit assignments. Continue?")` before proceeding. Abort if cancelled.

**Decoupling rule:** Modifying loads on Tab 1 after a panel schedule has been populated does NOT automatically update Tab 3. The panel schedule is intentionally decoupled — users may have manually edited circuits. The user must click "Pre-populate Panel Schedule" again (triggering the guard above) to re-sync from a new calculation result.

**Load Worksheet behavior:** If the imported JSON includes a `panel` key, the panel schedule IS restored from file. Subsequent load changes on Tab 1 still do not auto-update the restored panel.

```js
// Guard check
hasData = PC.L.concat(PC.R).some(s => s.desc || s.amps || s.va)
if hasData && !confirm("Re-populating will reset all circuit assignments. Continue?"): return

assigns = [
  { desc: 'General Lighting',   amps: '15', va: generalCalcVA, voltage: 120 },
  { desc: 'Small Appliance 1',  amps: '20', va: 1500,          voltage: 120 },
  { desc: 'Laundry',            amps: '20', va: 1500,          voltage: 120 },
  ...result.sections.flatMap(s => s.rows)  // all non-general load rows
]

assigns.forEach((a, i) => {
  const side = i % 2 === 0 ? 'L' : 'R'
  const slotIdx = Math.floor(i / 2)
  if (a.voltage >= 240 && arr[slotIdx+1] is free):
    assign as 2P (lock next slot)
  else:
    assign as 1P
})
```

#### Service Size Recommendation

```js
candidates = [100, 125, 150, 200, 225, 320, 400]
recService = candidates.find(s => s >= totalAmps) ?? 400
```

#### Help Tab Print Exclusion

The existing `@media print{ .tab-panel{display:block!important} }` rule (`nec-load-calc.html` ~L165) makes every tab panel visible during print by default; `print-report`/`print-panel` body classes then selectively hide the *other* tabs. `#tab-help` must be added to that exclusion so it never appears in either printed output, regardless of which print mode is active:

```css
@media print{ #tab-help{display:none!important} }
```

This single unconditional rule (rather than adding `#tab-help` to both the `print-report` and `print-panel` selector lists) covers both print modes and any future one.

---

## 5. Implementation Plan

### 5.1 Feature Breakdown

| F-ID | Feature                                                       | Status             | Complexity | Dependencies         |
| ---- | ------------------------------------------------------------- | ------------------ | ---------- | -------------------- |
| F-1  | Code edition select + state auto-detect + AHJ disclaimer      | Existing           | S          | —                    |
| F-2  | Building & service parameters form                            | Existing           | S          | —                    |
| F-3  | Optional Method (NEC 220.82)                                  | Existing / Audit   | M          | F-2, F-6, F-7, F-8   |
| F-4  | Standard Method (NEC 220.40+)                                 | Existing / Audit   | M          | F-2, F-6, F-7, F-8   |
| F-5  | Measured Load Method (NEC 220.87)                             | Existing / Audit   | M          | F-2                  |
| F-6  | Fixed appliances + demand factor tables                       | Existing / Audit   | M          | DFS                  |
| F-7  | HVAC section + largest-load rule                              | Existing / Audit   | S          | DFS                  |
| F-8  | Special loads (incl. solar offset)                            | Existing / Audit   | S          | DFS                  |
| F-9  | Custom loads (user-defined rows)                              | Existing           | S          | —                    |
| F-10 | Load calculation report (Tab 2)                               | Existing / Audit   | M          | CE                   |
| F-11 | Print report (print-report CSS)                               | Existing / Fix     | S          | F-10                 |
| F-12 | Panel schedule: slot data model + table render                | Existing / Fix     | L          | —                    |
| F-13 | Panel schedule: 2P / 3P / Tandem breaker types + slot locking | Existing / Fix     | M          | F-12                 |
| F-14 | Panel schedule: load summary bar                              | Existing           | S          | F-12                 |
| F-15 | Pre-populate panel from calc result                           | Existing / Fix     | M          | CE, F-12             |
| F-16 | Print panel schedule (print-panel CSS)                        | Existing / Fix     | S          | F-12                 |
| F-17 | Save Worksheet (new schema v1.1, filename prompt)             | Existing / Rewrite | M          | F-18                 |
| F-18 | Load Worksheet (new schema v1.1, import validation)           | Existing / Rewrite | M          | —                    |
| F-19 | Residential-only scope disclaimer in UI                       | Missing            | S          | —                    |
| F-20 | Engineering disclaimer on report                              | Existing           | S          | —                    |
| F-21 | Text casing (Title Case / Sentence Case)                      | Existing           | S          | —                    |
| F-22 | Code mismatch warning banner                                  | Existing           | S          | —                    |
| F-23 | Playwright test suite                                         | New                | L          | All F-1 through F-18 |
| F-24 | Help tab: static content + print exclusion                    | New                | S          | —                    |

### 5.2 Rollout Strategy

Single release. No feature flags, no phased rollout. Output is a single HTML file; the Playwright test suite must pass before the file is considered complete.

---

## 6. Security & Privacy

- No user data is transmitted — all computation and storage is local to the browser
- No authentication or authorization
- Import path: JSON is parsed with `JSON.parse()` — no `eval()`, no remote fetch
- Download path: uses `URL.createObjectURL(blob)` + synthetic anchor click — no server upload
- No XSS risk beyond standard DOM manipulation of user-controlled field values (inputs are read via `.value`, not `innerHTML`)

---

## 7. Observability

N/A — static client-side HTML file with no server, no logging infrastructure.

Browser `console.error()` may be used during development for error states (e.g. failed JSON parse) but no production logging is required.

---

## 8. Testing Strategy

### Framework

**Playwright** E2E tests running against a locally served `nec-load-calc.html`. Test runner: `@playwright/test`. Tests live in `tests/` alongside the HTML file.

```text
tests/
  calc-optional.spec.js    // Optional Method (NEC 220.82) verification
  calc-standard.spec.js    // Standard Method (NEC 220.40+) verification
  calc-measured.spec.js    // Measured Load Method (NEC 220.87) verification
  demand-factors.spec.js   // Table 220.55, 220.54, 220.53, HVAC 220.60
  panel-schedule.spec.js   // Slot locking, Tandem, pre-populate
  worksheet-io.spec.js     // Save/Load round-trip, schema validation
  ui-behavior.spec.js      // Row disabled state, tab switching, code mismatch banner
```

### Test Approach

Each calculation test provides known inputs and asserts exact output values derived from `nec-calc-reference.md` formulas. No rounding tolerance — calculated VA must match formula output exactly.

### Key Test Cases

<test_cases>

| ID | Spec | Scenario | Key Assertions |
| ---- | ------ | ---------- | ---------------- |
| TC-01 | §4 | Optional Method: 2,000 sq ft, 2 SA circuits, 1 laundry, no appliances | generalCalcVA = 10,000 + (9,000 − 0) × 0.40 = 10,000 + (9,000 × 0.40) ... verify formula |
| TC-02 | §4 | Optional Method: generalTotal ≤ 10,000 VA (small dwelling) | generalCalcVA = generalTotal (100%, no reduction) |
| TC-03 | §5 | Standard Method: 2,000 sq ft, 2 SA, 1 laundry | Tier 1: 3,000 × 1.0; Tier 2: remainder × 0.35 |
| TC-04 | §5 | Standard Method: generalTotal > 120,000 VA | Three-tier reduction applied correctly |
| TC-05 | §6 | Measured Load Method: 15 kW measured, 0 additional | calcVA = 15,000 × 1.25 = 18,750 |
| TC-06 | §6 | Measured Load Method: 15 kW + 5,000 VA additional | calcVA = 18,750 + 5,000 = 23,750 |
| TC-07 | §7.2 | Table 220.55: 1 range @ 12,000 VA | calcVA = round(12,000 × 0.80) = 9,600 |
| TC-08 | §7.2 | Table 220.55: 2 units (range + oven) combined nameplate 17,000 VA | calcVA = round(17,000 × 0.75) = 12,750 |
| TC-09 | §7.2 | Table 220.55: qty = 7, combined nameplate VA | pct = max(40, 59 − 1×2) = 57%; verify |
| TC-10 | §7.3 | Table 220.54: 1 dryer @ 5,000 VA | calcVA = 5,000 × 1.00 = 5,000 |
| TC-11 | §7.3 | Table 220.54: 5 dryers @ 5,000 VA each | calcVA = round(25,000 × 0.80) = 20,000 |
| TC-12 | §7.4 | NEC 220.53: 3 appliances (qty < 4) | df = 100%; calcVA = connectedVA |
| TC-13 | §7.4 | NEC 220.53: 4 appliances (dishwasher + disposal + microwave + compactor, qty=1 each) | df = 75%; calcVA = round(connectedVA × 0.75) |
| TC-14 | §8 | HVAC: AC @ 45,000 VA + elec-heat @ 30,000 VA | Only AC selected (largest connectedVA); note contains '[Largest per NEC 220.60]' |
| TC-15 | §8 | HVAC: elec-heat demand factor = 65% | calcVA = round(connectedVA × 0.65) when selected as largest |
| TC-16 | §8 | HVAC: all qty = 0 | HVAC section omitted from report |
| TC-17 | §9 | Solar PV offset: 10,000 VA nameplate | calcVA = −10,000 (reduces total) |
| TC-18 | §10 | Service size: totalAmps = 150 | recService = 150 |
| TC-19 | §10 | Service size: totalAmps = 151 | recService = 200 |
| TC-20 | §10 | Service size: totalAmps = 401 | recService = 400 |
| TC-21 | — | Full Optional Method calculation: known project inputs | totalCalc, totalAmps, recService all match expected |
| TC-22 | — | Panel: select 2P at last slot on a bus | Alert shown; slot reverts to 1P |
| TC-23 | — | Panel: select 2P at valid slot | Adjacent slot becomes locked; locked slot not independently editable |
| TC-24 | — | Panel: change away from 2P | Previously locked adjacent slot reverts to 1P |
| TC-25 | — | Panel: pre-populate from Optional Method result | General Lighting, SA, Laundry in first three slots; 240V loads assigned as 2P |
| TC-26 | — | Worksheet round-trip: save then load | All project params, load rows, panel data restored exactly |
| TC-27 | — | Load Worksheet: wrong _app value | confirm() prompt shown; import proceeds only if accepted |
| TC-28 | — | Row qty = 0 | Row has .disabled-row class; load excluded from calculation total |
| TC-29 | — | Code auto-detect: select CA | Code = CA2022; info banner mentions CEC 2022 |
| TC-30 | — | Code mismatch: select CA then change code to NEC2023 | Mismatch warning banner shown |
| TC-31 | — | Help tab: click Help tab button | `#tab-help` becomes the active `.tab-panel`; other tab panels lose `.active` |
| TC-32 | — | Help tab: print exclusion in both print modes | With `body.print-report` or `body.print-panel` set, `#tab-help` has `display:none` in print media |

</test_cases>

### Pass Criteria

All 30+ test cases pass with no failures before the implementation is considered complete. New features or bug fixes require corresponding new or updated test cases.

---

## 9. Risks & Mitigations

| Likelihood | Impact | Risk | Mitigation |
| ------------ | -------- | ------ | ------------ |
| M | H | Table 220.55 Column C applied per-appliance rather than to combined nameplate VA (common misimplementation) | TC-08 specifically tests combined nameplate; audit DFS.rangeCalcVA inputs |
| M | H | Standard Method Standard Method tier calculation off-by-one or incorrect boundary (3,000 VA vs 3,001 VA) | TC-03/TC-04 with exact boundary values |
| M | M | HVAC demand factor (65% for electric heat) applied even when not the largest load | TC-14/TC-15 test both selection and demand factor application |
| L | H | Panel slot locking allows 2P/3P placement when adjacent slots are already locked | TC-22/TC-23 test boundary; locking logic must check both existence and type |
| L | M | Print CSS breaks layout on Firefox or Safari (different page-break handling) | Manual print test required; not covered by Playwright |
| L | M | JSON save/load loses panel data if `panel` key missing | TC-26 verifies full round-trip; import must handle missing `panel` key gracefully |
| L | L | CDN font unavailable degrades UI appearance | Acceptable per NFR-1; system fonts used as fallback |
| L | L | Help tab content drifts from `docs/load-calc-field-guide.md` after future edits to the source markdown | Accepted per Out of Scope (§3); no automated sync — content owner re-converts and re-pastes manually when the field guide changes |

---

## 10. Open Questions

N/A

---

## 11. References

- [prod_spec.md](prod_spec.md) — Product requirements
- [nec-calc-reference.md](nec-calc-reference.md) — NEC Article 220 formulas and tables (authoritative source for test expected values)
- [electrical-load-calculator.html](electrical-load-calculator.html) — Prior partial implementation (reference only; not the build target)
