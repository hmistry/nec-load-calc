# Test Plan: NECLoadCalc — NEC Residential Electrical Load Calculator

**Status:** Approved  
**Version:** 1.0  
**Date:** 2026-06-23  
**Author:** HM / Claude Code  
**Reviewers:** —  
**Related Tech Spec:** [tech_spec.md](tech_spec.md)

---

## Table of Contents

- [1. Overview](#1-overview)
- [2. Test Environment](#2-test-environment)
- [3. Test Strategy](#3-test-strategy)
- [4. Test Cases](#4-test-cases)
- [5. Edge Cases & Error Scenarios](#5-edge-cases--error-scenarios)
- [6. Performance Test Criteria](#6-performance-test-criteria)
- [7. Test Data Requirements](#7-test-data-requirements)
- [8. Pass/Fail Criteria](#8-passfail-criteria)

---

## 1. Overview

### 1.1 Scope

**In scope:**

- NEC Article 220 calculation correctness for all three methods (Optional, Standard, Measured)
- Demand factor table implementation (NEC 220.53, 220.54, 220.55, 220.60)
- Panel schedule slot model: 1P / 2P / 3P / Tandem locking behavior
- Panel pre-populate from calculation result
- Worksheet save/load round-trip (JSON schema v1.1)
- UI behavior: row disabled state, tab switching, code auto-detection, mismatch warning
- Help tab: tab switching to/from Help, print exclusion in both print modes

**Out of scope:**

- Print output formatting (manual test only — Playwright cannot verify print CSS)
- Cross-browser testing beyond Chromium (Firefox and Safari are manual)
- Performance benchmarking (calculations are synchronous and instantaneous)
- Accessibility / screen reader compliance
- Help tab content accuracy/wording (content review is editorial, not a test concern; content matches `docs/load-calc-field-guide.md` by construction)

### 1.2 Test Objectives

- Verify all NEC 220 demand factor formulas produce correct output against known reference values from `nec-calc-reference.md`
- Confirm all three calculation methods produce correct `totalCalc`, `totalAmps`, and `recService`
- Validate panel slot locking prevents invalid 2P/3P placement
- Confirm worksheet round-trip restores all form state, loads, and panel circuits exactly
- Confirm UI correctly enforces row disabled state and gates Measured Method to Existing construction
- Confirm the Help tab displays on click and is excluded from both print modes

---

## 2. Test Environment

| Item           | Details                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------- |
| Runtime        | Node.js >= 20.x (use system installation if available; install only if `node --version` < 20) |
| Framework      | Playwright (`@playwright/test`)                                                               |
| Browser        | Chromium (Playwright bundled — no system browser required)                                    |
| Server         | `npx serve` or equivalent static HTTP server serving `nec-load-calc.html`                     |
| CI/CD          | Not configured — run locally with `npx playwright test`                                       |
| Fixtures       | `tests/fixtures/` — JSON worksheet files and expected calc outputs                            |
| External Mocks | None — app has no external API calls                                                          |

**Test file layout:**

```text
tests/
  playwright.config.js
  fixtures/
    project-basic.json          // minimal valid worksheet for import tests
    project-full.json           // full worksheet with panel data
    expected-optional.json      // known-good calc outputs for Optional Method
    expected-standard.json      // known-good calc outputs for Standard Method
    expected-measured.json      // known-good calc outputs for Measured Method
  calc-optional.spec.js
  calc-standard.spec.js
  calc-measured.spec.js
  demand-factors.spec.js
  panel-schedule.spec.js
  worksheet-io.spec.js
  ui-behavior.spec.js
  help-tab.spec.js
```

---

## 3. Test Strategy

### 3.1 Test Types

| Type | Tool | Scope | Notes |
| ------ | ------ | ------- | ------- |
| E2E (automated) | Playwright / Chromium | All functional requirements | Primary test type; fills role of unit + integration tests given single-file architecture |
| Manual | Browser (Chrome, Firefox, Safari) | Print output, cross-browser visual | Not automatable via Playwright |

### 3.2 What We Are NOT Testing

- Print CSS layout (manual only)
- Safari / Firefox rendering differences (manual only)
- Offline behavior when Google Fonts CDN is unavailable (graceful degradation is acceptable)
- Commercial or multi-family load calculations (out of scope per PRD)
- Migration from `eleccalc-residential` v1.0 JSON (clean break — not supported)

---

## 4. Test Cases

### 4.1 Optional Method — NEC 220.82

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-01 | P1 | General load: small dwelling (total ≤ 10,000 VA, 100% rate) | Page loaded | Set sqft=1000, SA=2, laundry=1; no appliances; click Calculate | generalCalcVA = (1000×3)+(2×1500)+(1×1500) = 7,500; no reduction; totalCalc = 7,500 |
| TC-02 | P1 | General load: larger dwelling (total > 10,000 VA, tiered rate) | Page loaded | Set sqft=2500, SA=2, laundry=1; no appliances; click Calculate | generalTotal = 13,500; generalCalcVA = 10,000 + (3,500×0.40) = 11,400 |
| TC-03 | P1 | Full Optional Method: sqft + appliances + HVAC + service size | Page loaded | sqft=2000, SA=2, laundry=1; range qty=1 (12000VA); AC qty=1 (24000VA); click Calculate | Verify totalCalc = generalCalc + rangeCalcVA + ACCalcVA; recService = correct size |
| TC-04 | P1 | Service size recommendation: totalAmps exactly on boundary | Page loaded | Set inputs so totalCalcVA = 200×240 = 48,000 VA | recService = 200 |
| TC-05 | P1 | Service size recommendation: totalAmps just over boundary | Page loaded | Set inputs so totalCalcVA = 48,001 VA (÷240 = 200.004, ceil = 201A) | recService = 225 |

</test_cases>

### 4.2 Standard Method — NEC 220.40+

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-10 | P1 | Tier 1 only (general ≤ 3,000 VA) | Page loaded; method = Standard | sqft=500, SA=2, laundry=1; click Calculate | generalTotal = 1,500+3,000+1,500 = 6,000 → tier calc: 3,000×1.0 + 3,000×0.35 = 4,050 |
| TC-11 | P1 | Tier 1 + 2 (general between 3,001–120,000 VA) | Page loaded; method = Standard | sqft=2000, SA=2, laundry=1; click Calculate | generalTotal=10,500; calc=3,000+(7,500×0.35)=5,625 |
| TC-12 | P1 | Tier 1 + 2 + 3 (general > 120,000 VA) | Page loaded; method = Standard | sqft=35000, SA=5, laundry=2; click Calculate | verify three-tier reduction: 3,000+(117,000×0.35)+((total−120,000)×0.25) |
| TC-13 | P1 | Standard Method with same appliances as TC-03 | Page loaded; method = Standard | Same inputs as TC-03 | totalCalc differs from Optional due to different general load demand formula |
| TC-14 | P2 | Tier boundary: generalTotal = 3,000 VA exactly | Page loaded; method = Standard | sqft=500, SA=2, laundry=1 (1500+3000+1500=6000... adjust to hit 3000) | Tier 2 rate (35%) does not apply to the first 3,000 VA |

</test_cases>

### 4.3 Measured Load Method — NEC 220.87

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-20 | P1 | Basic: measured demand only, no additional load | Construction = Existing; method = Measured | Enter measuredKW=15; click Calculate | calcVA = 15,000×1.25 = 18,750; totalCalc = 18,750 |
| TC-21 | P1 | With additional load VA | Construction = Existing; method = Measured | measuredKW=15; additionalVA=5000; click Calculate | totalCalc = 18,750+5,000 = 23,750 |
| TC-22 | P1 | Fixed appliances appended to measured total | Construction = Existing; method = Measured | measuredKW=10; range qty=1 (12000VA); click Calculate | totalCalc = (10,000×1.25) + rangeCalcVA |
| TC-23 | P1 | HVAC and special loads excluded from measured total | Construction = Existing; method = Measured | measuredKW=10; AC qty=1 (24000VA); click Calculate | AC not included in totalCalc (HVAC excluded from Measured Method) |
| TC-24 | P1 | Measured Method gated to Existing construction | Construction = New | Verify Measured Method radio is disabled | Measured Method radio not selectable; Optional/Standard only |
| TC-25 | P2 | Switching from Existing back to New resets method | Construction = Existing; method = Measured selected | Change Construction to New | Method resets to Optional; Measured radio becomes disabled |

</test_cases>

### 4.4 Demand Factor Tables

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-30 | P1 | Table 220.55: 1 range @ 12,000 VA (80%) | Range qty=1 | Calculate | rangeCalcVA = round(12,000×0.80) = 9,600 |
| TC-31 | P1 | Table 220.55: range + oven combined (qty=2, 75%) | Range qty=1 @ 12000; oven qty=1 @ 5000 | Calculate | combined=17,000; calcVA = round(17,000×0.75) = 12,750 |
| TC-32 | P1 | Table 220.55: qty=6 (59%) | Cooktop qty=6 @ 7200VA each | Calculate | combined=43,200; calcVA = round(43,200×0.59) = 25,488 |
| TC-33 | P1 | Table 220.55: qty=7 (57% = max(40, 59−2)) | Range qty=7 @ 12000VA each | Calculate | combined=84,000; pct=57; calcVA=round(84,000×0.57)=47,880 |
| TC-34 | P1 | Table 220.55: qty=20 (40% floor) | Range qty=20 @ 12000VA each | Calculate | pct = max(40, 59−14×2) = max(40,31) = 40%; calcVA = round(240,000×0.40) = 96,000 |
| TC-35 | P1 | Table 220.54: 1 dryer @ 5,000 VA (100%) | Dryer qty=1 | Calculate | calcVA = 5,000 |
| TC-36 | P1 | Table 220.54: 5 dryers @ 5,000 VA (80%) | Dryer qty=5 | Calculate | calcVA = round(25,000×0.80) = 20,000 |
| TC-37 | P1 | Table 220.54: 6 dryers (70%) | Dryer qty=6 | Calculate | calcVA = round(30,000×0.70) = 21,000 |
| TC-38 | P1 | Table 220.54: 7 dryers (65% = 70−5) | Dryer qty=7 | Calculate | calcVA = round(35,000×0.65) = 22,750 |
| TC-39 | P1 | NEC 220.53: qty < 4 small appliances (100%) | Dishwasher=1, Disposal=1, Microwave=1 (total 3 units) | Calculate | df=100%; calcVA = connectedVA |
| TC-40 | P1 | NEC 220.53: qty ≥ 4 triggers 75% demand | Dishwasher=1, Disposal=1, Microwave=1, Compactor=1 (4 units) | Calculate | df=75%; calcVA = round(connectedVA×0.75) |
| TC-41 | P1 | HVAC: largest-load selection | AC=45000VA qty=1; elec-heat=30000VA qty=1 | Calculate | Only AC in report; AC note contains '[Largest per NEC 220.60]'; elec-heat excluded |
| TC-42 | P1 | HVAC: demand factor 65% applied to electric heat when largest | AC qty=0; elec-heat=30000VA qty=1 | Calculate | calcVA = round(30,000×0.65) = 19,500; note contains '[Largest per NEC 220.60]' |
| TC-43 | P1 | HVAC: all qty=0 omits section entirely | All HVAC qty=0 | Calculate | No HVAC section in report |
| TC-44 | P1 | Solar PV: negative VA offset | Solar qty=1 @ 10000VA | Calculate | Solar calcVA = −10,000; reduces totalCalc |
| TC-45 | P2 | Water heater: 100% demand factor | Waterheater qty=1 @ 4500VA | Calculate | calcVA = 4,500 (no reduction) |

</test_cases>

### 4.5 Panel Schedule

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-50 | P1 | 2P placement: valid slot | Panel loaded; slot idx=0 is free, idx=1 is free | Change slot 1 type to 2P | Slot 1 = 2P; slot 3 = locked; locked slot type select disabled |
| TC-51 | P1 | 2P placement: adjacent slot already locked | Slot 1 = 2P (so slot 3 = locked) | Attempt to change slot 3 type to 2P | Alert shown; slot 3 reverts to locked (no change) |
| TC-52 | P1 | 2P placement: last slot on bus | Navigate to last slot index | Change last slot to 2P | Alert: "Cannot place 2P…"; slot reverts to 1P |
| TC-53 | P1 | Unlock: change 2P back to 1P | Slot 1 = 2P (slot 3 locked) | Change slot 1 type to 1P | Slot 3 unlocked; reverts to 1P; independently editable |
| TC-54 | P1 | 3P placement: valid slots | Three consecutive free slots | Change slot 1 to 3P | Slot 1=3P; slots 3,5 = locked |
| TC-55 | P1 | 3P placement: insufficient slots | Only 2 consecutive free slots at bus end | Attempt 3P | Alert shown; reverts to 1P |
| TC-56 | P1 | Unlock: change 3P back to 1P | Slot 1 = 3P | Change slot 1 to 1P | Slots 3 and 5 unlocked; revert to 1P |
| TC-57 | P1 | Tandem: Row B inputs appear | Slot set to TanA | Verify Row B rendered | Row B desc/amps/va inputs visible for that slot |
| TC-58 | P1 | Tandem: Row B cleared on type change | Slot = TanA with Row B data filled | Change type away from TanA | Row B data cleared; tanB = null |
| TC-59 | P1 | Pre-populate: first three slots are standard circuits | Run Optional calculation; click Pre-populate | Verify Tab 3 | Slot L1 = General Lighting 15A; L3 = Small Appliance 1 20A; R2 = Laundry 20A |
| TC-60 | P1 | Pre-populate: 240V loads assigned as 2P | Range in calc result | Pre-populate | Range circuit assigned as 2P; adjacent slot locked |
| TC-61 | P1 | Pre-populate guard: confirm before reset | Panel has existing data | Click Pre-populate | confirm() dialog appears; cancelling aborts; confirming resets and re-populates |
| TC-62 | P2 | Summary bar: total VA and capacity % | Panel with known VA values | Enter VA values in slots | Total VA = sum of all slot VA; capacity% = (loadCurrent/mainBreaker)×100 |
| TC-63 | P2 | Slot count change resets all circuit data | Panel with data; change slots from 40 to 30 | Change Physical Slots | All circuit data cleared; table rebuilt with new slot count |

</test_cases>

### 4.6 Worksheet Save / Load

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-70 | P1 | Save: filename slug format | Project name = "Smith Residence" | Click Save Worksheet | Filename prompt shows "smith_residence-nec-load-calc.json" |
| TC-71 | P1 | Save: slug capped at 30 chars | Project name = "A Very Long Project Name That Exceeds Thirty Characters" | Click Save Worksheet | Slug portion ≤ 30 chars before "-nec-load-calc.json" |
| TC-72 | P1 | Save: special chars collapsed to underscore | Project name = "Smith & Jones / 2024" | Click Save Worksheet | Slug = "smith_jones_2024" |
| TC-73 | P1 | Load: full round-trip restores all fields | Saved worksheet with known values | Load Worksheet | All project params, load qtys/VAs, custom rows, panel circuits match saved values exactly |
| TC-74 | P1 | Load: panel restored from JSON | Worksheet with panel data | Load Worksheet | Panel config fields and circuit assignments restored |
| TC-75 | P1 | Load: worksheet without panel key | Worksheet JSON missing `panel` key | Load Worksheet | Loads and project restored; panel unchanged (not reset) |
| TC-76 | P1 | Load: wrong _app value shows confirm | JSON with `_app: "other-app"` | Load Worksheet | confirm() shown; accepting proceeds; cancelling aborts |
| TC-77 | P1 | Load: invalid JSON shows alert | Malformed JSON file | Load Worksheet | Alert: "Invalid JSON file."; no state changed |
| TC-78 | P1 | Load: qty=0 rows properly dimmed after restore | Worksheet with mix of qty=0 and qty>0 rows | Load Worksheet | qty=0 rows have .disabled-row class; qty>0 rows do not |
| TC-79 | P2 | Load: state field triggers code auto-detection | Worksheet with state="CA" | Load Worksheet | Code auto-set to CA2022; AHJ banner shown |
| TC-80 | P2 | Save: empty project name uses "project" slug | Project name = "" | Click Save Worksheet | Filename = "project-nec-load-calc.json" |
| TC-81 | P2 | Load: panel project header shown after JSON load with panel data | Worksheet JSON with `panel` key and project name | Load Worksheet | `#panel-project-header` visible; `#pph-title` = project name |

</test_cases>

### 4.7 UI Behavior & Code Selection

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-85 | P1 | Row disabled: qty=0 dims row and excludes from calc | Any fixed appliance row | Set qty to 0 | Row has .disabled-row class (opacity 0.4); load not included in totalCalc |
| TC-86 | P1 | Row enabled: qty>0 includes in calc | Any fixed appliance row | Set qty to 1 (from 0) | .disabled-row class removed; load included in next Calculate |
| TC-87 | P1 | Validation: state required | State = blank | Click Calculate | Error alert contains "State is required" |
| TC-88 | P1 | Validation: sqft required | sqft = 0 | Click Calculate | Error alert contains "Gross floor area" |
| TC-89 | P1 | Validation: measuredKW required for Measured Method | Method = Measured; measuredKW = 0 | Click Calculate | Error alert contains "Measured demand" |
| TC-90 | P1 | Code auto-detect: CA → CA2022 | State = blank | Select CA from dropdown | Code = CA2022; info banner shown mentioning CEC 2022 |
| TC-91 | P1 | Code auto-detect: NEC2023 states | State = blank | Select TX | Code = TX2023 |
| TC-92 | P1 | Code auto-detect: NEC2020 states | State = blank | Select MA | Code = NEC2020 |
| TC-93 | P1 | Code mismatch warning | State = CA (CA2022 auto-set) | Manually change code to NEC2023 | Mismatch warning banner visible |
| TC-94 | P2 | Tab switching: Calculate switches to Report tab | Tab 1 active | Complete valid form; click Calculate | Tab 2 (Report) becomes active |
| TC-95 | P2 | Pre-populate switches to Panel tab | Tab 2 active after calc | Click Pre-populate Panel Schedule | Tab 3 (Panel Schedule) becomes active |
| TC-96 | P2 | Custom load: add row | Custom section | Click Add Custom Load | New blank row appears in custom list |
| TC-97 | P2 | Custom load: remove row | Custom section with 1 row | Click ✕ on row | Row removed from DOM |

</test_cases>

### 4.8 Help Tab

<test_cases>

| ID | Priority | Description | Preconditions | Steps | Expected Result |
| ---- | ---------- | ------------- | --------------- | ------- | ----------------- |
| TC-100 | P1 | Help tab activates on click | Tab 1 active | Click Help tab button | `#tab-help` becomes the active `.tab-panel`; Help tab button gets `.active`; other tab buttons/panels lose `.active` |
| TC-101 | P1 | Help tab excluded from print-report mode | Help tab active | Trigger `body.print-report` print path | `#tab-help` has `display:none` in print media; `#tab-report` visible |
| TC-102 | P1 | Help tab excluded from print-panel mode | Help tab active | Trigger `body.print-panel` print path | `#tab-help` has `display:none` in print media; `#tab-panel` visible |
| TC-103 | P2 | Help tab content renders without errors | Page loaded | Click Help tab | No console errors; tables/headings from the field guide are present in `#tab-help` DOM |
| TC-104 | P2 | Navigating away from Help tab does not affect calculation state | Calculation already run; Report tab has data | Click Help tab, then click back to Report tab | Report tab content unchanged from before visiting Help |

</test_cases>

---

## 5. Edge Cases & Error Scenarios

- [ ] **sqft = very large value** (e.g. 20,000): Standard Method third tier (>120,000 VA general load) exercised
- [ ] **All loads at qty=0**: `totalCalc` = general load only; no appliance sections in report
- [ ] **Solar PV offset larger than total**: `totalCalc` goes negative → `totalAmps` rounds up to 0 or negative; `recService` should return 100 (minimum)
- [ ] **Panel slots = 20 (minimum)**: 10 slots per bus; 2P at slot index 9 (last) should alert
- [ ] **Multiple custom loads with empty desc and VA**: Silently skipped; not included in calc
- [ ] **measuredAddVA = 0**: Additional load section omitted from Measured Method report
- [ ] **Project name with only special characters**: slug = "project" (fallback)
- [ ] **Import JSON with extra unknown keys**: Silently ignored; known fields restored normally
- [ ] **Tandem (TanA) slot at last index**: Row B renders correctly without index-out-of-bounds

---

## 6. Performance Test Criteria

N/A — All calculations are synchronous, client-side, and complete in < 1ms. No performance benchmarking required.

---

## 7. Test Data Requirements

### Fixture Files (in `tests/fixtures/`)

| File | Purpose |
| ------ | --------- |
| `project-basic.json` | Minimal valid worksheet: CA, 1500 sqft, Optional Method, no appliances, no panel |
| `project-full.json` | Complete worksheet: all load types, panel with mixed 1P/2P/Tandem, all fields populated |
| `project-no-panel.json` | Worksheet missing `panel` key — tests graceful panel-skip on import |
| `project-bad-app.json` | JSON with `_app: "other-app"` — tests import mismatch confirm() |
| `project-invalid.json` | Malformed JSON — tests parse error alert |
| `expected-optional.json` | Known-good output values for a defined Optional Method input set (totalCalc, totalAmps, recService, per-section calcVA) |
| `expected-standard.json` | Same for Standard Method |
| `expected-measured.json` | Same for Measured Method |

### Known Calculation Reference Values

The following inputs produce deterministic outputs per `nec-calc-reference.md` and must be pre-computed and stored in fixture files before test authoring:

**Optional Method reference case:**

- sqft=2000, SA=2, laundry=1, range qty=1 @12000VA, dryer qty=1 @5000VA, AC qty=1 @24000VA, EV qty=1 @9600VA
- Expected: generalCalcVA=11,400, rangeCalcVA=9,600, dryerCalcVA=5,000, hvacCalcVA=24,000, evCalcVA=9,600, totalCalc=59,600, totalAmps=249 (÷240), recService=320

**Standard Method reference case:**

- Same inputs; different generalCalcVA per tiered demand; all other sections identical to Optional

**Measured Method reference case:**

- measuredKW=18, measuredAddVA=0, range qty=1 @12000VA
- Expected: existingCalcVA=22,500, rangeCalcVA=9,600, totalCalc=32,100, totalAmps=134, recService=150

---

## 8. Pass/Fail Criteria

**Release gate:** All P1 test cases pass. Zero open P1 bugs. Zero calculation correctness failures.

| Criterion             | Target                                                                        |
| --------------------- | ----------------------------------------------------------------------------- |
| P1 test cases         | 100% pass                                                                     |
| P2 test cases         | ≥ 90% pass                                                                    |
| Calculation accuracy  | All TC-01 through TC-45 pass with exact VA match (no tolerance)               |
| Panel slot locking    | All TC-50 through TC-58 pass                                                  |
| Worksheet round-trip  | TC-73 restores all fields exactly                                             |
| Known bugs at release | 0 P1, ≤ 2 P2                                                                  |
| Manual print check    | Report and panel schedule print without layout breaks on Chrome (manual)      |
| Help tab              | TC-100 through TC-102 pass (P1); Help tab never appears in either print mode  |
