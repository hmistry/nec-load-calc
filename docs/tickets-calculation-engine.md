# Feature Tickets: Calculation Engine

**Status:** Draft  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 7  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                          | Size | Depends On                        | Status |
| ----- | ---------------------------------------------- | ---- | --------------------------------- | ------ |
| T-006 | Load class and load definition constants       | S    | —                                 | DONE   |
| T-007 | DFS — Demand Factor Service                    | M    | T-006                             | DONE   |
| T-008 | IR — Input Reader                              | M    | T-004, T-006, T-007               | DONE   |
| T-009 | CE — Optional Method (NEC 220.82)              | M    | T-007, T-008                      | DONE   |
| T-010 | CE — Standard Method (NEC 220.40+)             | M    | T-007, T-008                      | DONE   |
| T-011 | CE — Measured Load Method (NEC 220.87)         | M    | T-007, T-008                      | DONE   |
| T-012 | Calculate button: orchestration and validation | S    | T-003, T-008, T-009, T-010, T-011 | DONE   |

---

## Feature: Calculation Engine

The core domain model and NEC 220 calculation logic. These modules are pure JS objects with no DOM dependencies (except IR which reads form state). They must produce byte-exact results per `nec-calc-reference.md`.

---

### T-006: Load class and load definition constants

**Size:** S
**Depends on:** —
**Related spec section:** Tech Spec §4.2 (data model), nec-calc-reference.md §11

<description>

Define the `Load` class and the three static definition arrays (`FIXED_DEFS`, `HVAC_DEFS`, `SPECIAL_DEFS`) and `STATE_CODES` lookup. These are the foundational data structures used by every other module.

</description>

<acceptance_criteria>

- [x] `Load` class constructor accepts `{id, description, ratedVA, voltage, quantity, dfAuto, dfVal, note, necRef}` with correct defaults
- [x] `load.connectedVA` getter returns `ratedVA * quantity`
- [x] `FIXED_DEFS` contains exactly 9 entries matching nec-calc-reference.md §11 (range, cooktop, oven, dryer, dishwasher, disposal, microwave, waterheater, compactor) with correct defaultVA, voltage, necRef, dfAuto values
- [x] `HVAC_DEFS` contains exactly 5 entries (ac, heatpump, elec-heat, aux-heat, furnace) with correct dfVal (1.0 or 0.65)
- [x] `SPECIAL_DEFS` contains exactly 7 entries (ev, hottub, pool, sauna, solar, battery, workshop); solar has dfVal = -1.0
- [x] `STATE_CODES` maps all 50 states + DC; CA/NY/FL/TX have amendment notes

</acceptance_criteria>

<test_requirements>

- [x] No dedicated E2E tests — verified indirectly by all calculation tests
- [x] Inline: `new Load({id:'x', description:'X', ratedVA:1000, quantity:2}).connectedVA === 2000`

</test_requirements>

<technical_notes>

- `Load` uses `Object.assign(this, {...})` in constructor for conciseness
- `_cv` and `_dfLabel` are set externally by IR after construction — not constructor params
- `SCHEMA_VERSION = '1.1'`, `APP_ID = 'nec-load-calc-residential'` defined as constants here

</technical_notes>

#### Out of Scope

Demand factor computation, DOM interaction.

---

### T-007: DFS — Demand Factor Service

**Size:** M
**Depends on:** T-006
**Related spec section:** Tech Spec §4.2 (DFS module), nec-calc-reference.md §7–10

<description>

Implement the `DFS` (Demand Factor Service) plain object. This module contains all NEC table math and must produce exact results per `nec-calc-reference.md`.

Methods:

- `DFS.rangeCalcVA(totalNameplateVA, qty)` — NEC Table 220.55 Column C
- `DFS.dryerCalcVA(totalNameplateVA, qty)` — NEC Table 220.54
- `DFS.resolveFixed(id, connectedVA, qty)` — routes to correct table for fixed appliance IDs
- `DFS.lightingDemand(va)` — Standard Method tiered demand (NEC 220.41, Table 220.42)
- `DFS.recService(amps)` — smallest standard service size ≥ amps

</description>

<acceptance_criteria>

- [x] `DFS.rangeCalcVA(12000, 1)` = 9,600 (80%)
- [x] `DFS.rangeCalcVA(17000, 2)` = 12,750 (75%)
- [x] `DFS.rangeCalcVA(43200, 6)` = 25,488 (59%)
- [x] `DFS.rangeCalcVA(84000, 7)` = 47,880 (57% = max(40, 59−2))
- [x] `DFS.rangeCalcVA(240000, 20)` = 96,000 (40% floor applies)
- [x] `DFS.dryerCalcVA(5000, 1)` = 5,000 (100%)
- [x] `DFS.dryerCalcVA(25000, 5)` = 20,000 (80%)
- [x] `DFS.dryerCalcVA(30000, 6)` = 21,000 (70%)
- [x] `DFS.dryerCalcVA(35000, 7)` = 22,750 (65%)
- [x] `DFS.resolveFixed('dishwasher', 1500, 1)` returns `{calcVA: 1500, dfLabel: 'Auto (100%)', ...}` (qty < 4)
- [x] `DFS.resolveFixed('dishwasher', 6000, 4)` returns `{calcVA: 4500, ...}` (75% for qty ≥ 4)
- [x] `DFS.resolveFixed('waterheater', 4500, 1)` returns `{calcVA: 4500, ...}` (100%, no table)
- [x] `DFS.lightingDemand(3000)` = 3,000 (first tier, 100%)
- [x] `DFS.lightingDemand(10500)` = 3,000 + (7,500 × 0.35) = 5,625
- [x] `DFS.lightingDemand(130000)` applies third tier at 25%
- [x] `DFS.recService(150)` = 150; `DFS.recService(151)` = 200; `DFS.recService(401)` = 400

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-30 through TC-45: all demand factor table cases
- [x] E2E TC-18, TC-19, TC-20 (service size): covered by recService
- [x] Edge case: `DFS.rangeCalcVA` must apply percentage to **combined** nameplate VA of all cooking appliances, not per-unit

</test_requirements>

<technical_notes>

- Table 220.55 percentages array: `[80,75,70,66,62,59]` for qty 1–6; qty>6: `Math.max(40, 59-(qty-6)*2)`
- Table 220.54: `qty<=4 ? 100 : qty===5 ? 80 : qty===6 ? 70 : Math.max(35, 70-(qty-6)*5)`
- NEC 220.53 (resolveFixed for small appliances): `df = qty >= 4 ? 0.75 : 1.0` — qty here is the **total count of that appliance type**, not across all 220.53 appliances
- `recService`: `[100,125,150,200,225,320,400].find(s => s >= a) ?? 400`
- All results use `Math.round()` — no floating point in output

</technical_notes>

#### Out of Scope

HVAC demand factors (applied in CE via Load's dfVal), solar offset (dfVal=-1.0 applied in IR).

---

### T-008: IR — Input Reader

**Size:** M
**Depends on:** T-004, T-006, T-007
**Related spec section:** Tech Spec §4.2 (IR module, api_design)

<description>

Implement the `IR` (Input Reader) module. Reads all form state into typed objects. `IR.project()` returns a `ProjectParams` object. `IR.fixed()`, `IR.hvac()`, `IR.special()` return `Load[]` of active rows only (qty > 0), with `_cv` and `_dfLabel` pre-computed. `IR.custom()` returns `Load[]` for non-empty custom rows. `IR.validate(p)` returns an array of error message strings.

The `_section(listId, defs)` internal method handles the common fixed/hvac/special read pattern. For `dfAuto` rows, it calls `DFS.resolveFixed` for fixed appliances or applies `def.dfVal` directly for HVAC/special. For manual DF rows, it applies the user's `dfVal` input.

</description>

<acceptance_criteria>

- [x] `IR.project()` returns correct values for all fields; `isNew` is boolean; numeric fields parsed as numbers
- [x] `IR.fixed()` excludes rows with qty=0; includes rows with qty≥1
- [x] Active range row: `_cv` = `DFS.rangeCalcVA(connectedVA, qty)`; `_dfLabel` = `'Auto (Tbl 220.55)'`
- [x] Active dryer row: `_cv` = `DFS.dryerCalcVA(connectedVA, qty)`
- [x] Active waterheater row: `_cv` = `connectedVA` (100%); `_dfLabel` = `'Auto (100%)'`
- [x] Active AC row (HVAC, dfAuto=true, dfVal=1.0): `_cv` = `round(connectedVA * 1.0)`
- [x] Active elec-heat row (dfVal=0.65): `_cv` = `round(connectedVA * 0.65)`; `_dfLabel` = `'65%'`
- [x] Active solar row (dfVal=-1.0): `_cv` = `round(connectedVA * -1.0)` (negative)
- [x] Custom row with desc and VA: included; `_cv` = `round(va * qty * df)`
- [x] Custom row with empty desc AND empty VA: silently skipped
- [x] `IR.validate({state:'', sqft:0})` returns errors for both fields
- [x] `IR.validate({..., calcMethod:'measured', measuredKW:0})` returns error for measuredKW

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-87, TC-88, TC-89: validation errors shown on Calculate click
- [x] E2E TC-85, TC-86: disabled rows excluded from IR output
- [x] All calculation TCs rely on IR producing correct Load objects

</test_requirements>

<technical_notes>

- `isAuto` detection: `!dfEl || !!row.querySelector('.df-auto')` — presence of `.df-auto` badge means auto
- For HVAC/special with `dfAuto:true`, use `def.dfVal ?? 1.0` directly (not DFS.resolveFixed)
- dfLabel for negative: `dfVal < 0 ? '-' + Math.abs(dfVal*100).toFixed(0) + '%' : ...`
- `IR.validate` checks: state non-empty, sqft > 0, measuredKW > 0 when method=measured

</technical_notes>

#### Out of Scope

Rendering validation errors (done in T-012). Panel schedule reading (done in IO ticket T-019).

---

### T-009: CE — Optional Method (NEC 220.82)

**Size:** M
**Depends on:** T-007, T-008
**Related spec section:** Tech Spec §4.2 (CE module), nec-calc-reference.md §4

<description>

Implement `CE.optional(p, fixed, hvac, special, custom)` returning a `CalcResult`. The method builds five sections using internal helpers and calls `CE._finalize()`.

Internal helpers:

- `CE._generalSec(p, dfFn, necRef)` — computes general load with the provided demand function; builds 3 sub-rows (lighting, SA, laundry) each with pro-rated `_cv` and `_dfLabel`
- `CE._fixedSec(loads, necRef)` — sums fixed load `_cv` values
- `CE._hvacSec(loads)` — selects largest-connectedVA load; appends `[Largest per NEC 220.60]` to its note; returns section with only that load
- `CE._genericSec(label, necRef, loads)` — generic section for special and custom
- `CE._finalize(result, p)` — computes `totalConn`, `totalCalc`, `totalAmps` (ceil), `recService`

Optional Method demand function: `va => va <= 10000 ? va : 10000 + Math.round((va - 10000) * 0.40)`

Sections are filtered with `.filter(Boolean)` — null sections (empty loads) are omitted.

</description>

<acceptance_criteria>

- [x] `CE.optional` called with sqft=1000, SA=2, laundry=1, no appliances: `sections[0].calcVA` = 7,500 (≤10,000 so 100%)
- [x] `CE.optional` with sqft=2500, SA=2, laundry=1: `sections[0].calcVA` = 10,000 + (3,500×0.40) = 11,400
- [x] With range qty=1 @12000VA: Fixed section present; `calcVA` = 9,600
- [x] With AC qty=1 @24000VA only: HVAC section present; note contains `[Largest per NEC 220.60]`
- [x] With no HVAC active: HVAC section omitted from `result.sections`
- [x] With solar qty=1 @10000VA: Special section `calcVA` = -10,000; `totalCalc` reduced
- [x] `result.totalCalc` = sum of all section `calcVA`
- [x] `result.totalAmps` = `Math.ceil(totalCalc / voltageSystem)`
- [x] `result.recService` = correct standard service size

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-01 through TC-05: Optional Method cases
- [x] E2E TC-41 through TC-44: HVAC selection and solar offset
- [x] E2E TC-03: full method integration with appliances + HVAC

</test_requirements>

<technical_notes>

- `_generalSec`: the `dfFn` closure determines how total VA is reduced; apply same df proportionally to each sub-row for display: `df = calc / total`; `row._cv = Math.round(subVA * df)`
- `_hvacSec`: largest selected by `connectedVA` (not `_cv`) — the raw nameplate matters for selection; demand factor applied after
- `CE._sec(label, necRef, rows, connVA, calcVA, note)` factory returns a Section object
- `CE._result(method, p)` creates the base CalcResult with method string and generatedAt

</technical_notes>

#### Out of Scope

Standard and Measured methods (separate tickets).

---

### T-010: CE — Standard Method (NEC 220.40+)

**Size:** M
**Depends on:** T-007, T-008
**Related spec section:** Tech Spec §4.2 (CE module), nec-calc-reference.md §5

<description>

Implement `CE.standard(p, fixed, hvac, special, custom)`. Identical structure to Optional but uses `DFS.lightingDemand(va)` as the general load demand function and different NEC references in section labels.

General section NEC ref: `'NEC 220.41, Tbl 220.42'`
Fixed section NEC ref: `'NEC 220.53 / 220.54 / 220.55'`
Special section NEC ref: `'NEC 220.14'`

</description>

<acceptance_criteria>

- [x] `CE.standard` with sqft=2000, SA=2, laundry=1: `generalCalcVA` = 3,000 + (7,500×0.35) = 5,625
- [x] `CE.standard` with generalTotal > 120,000: three-tier reduction applies
- [x] Report section label references "NEC 220.41" not "NEC 220.82"
- [x] Same inputs as TC-03 produce different `totalCalc` than Optional Method (general demand differs)
- [x] Fixed, HVAC, Special demand factors identical to Optional Method

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-10 through TC-14: Standard Method cases

</test_requirements>

<technical_notes>

- Reuses all CE helpers from T-009; only the `dfFn` passed to `_generalSec` differs
- `DFS.lightingDemand` handles all three tiers; pass it directly as the demand function

</technical_notes>

#### Out of Scope

Optional and Measured methods.

---

### T-011: CE — Measured Load Method (NEC 220.87)

**Size:** M
**Depends on:** T-007, T-008
**Related spec section:** Tech Spec §4.2 (CE module), nec-calc-reference.md §6

<description>

Implement `CE.measured(p, fixed, _hvac, _special, custom)`. The measured method ignores hvac and special load arguments. It builds the existing demand section (measuredKW × 1,000 × 1.25), optionally appends an additional load section, then appends fixed and custom loads. No general load section.

</description>

<acceptance_criteria>

- [x] `measuredKW=15`, no additional: `sections[0].calcVA` = 18,750; `totalCalc` = 18,750
- [x] `measuredKW=15`, `measuredAddVA=5000`: two sections; `totalCalc` = 23,750
- [x] With range qty=1 @12000VA: fixed section appended; `totalCalc` = 18,750 + 9,600 = 28,350
- [x] AC qty=1 @24000VA (HVAC): NOT included in totalCalc (hvac arg ignored)
- [x] EV qty=1 @9600VA (Special): NOT included (special arg ignored)
- [x] Method string in result: `'Measured Load Method (NEC 220.87)'`
- [x] `measuredAddVA = 0`: additional load section omitted

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-20 through TC-25: Measured Method cases

</test_requirements>

<technical_notes>

- Measured demand load: `ratedVA = measuredKW * 1000 * 1.25`; `_cv = Math.round(ratedVA)`; `_dfLabel = '125%'`; `connectedVA = measuredKW * 1000` (pre-factor)
- The `_hvac` and `_special` params are accepted (to keep call signature consistent) but unused — use `_hv` / `_sp` naming convention to signal this

</technical_notes>

#### Out of Scope

Optional and Standard methods.

---

### T-012: Calculate button — orchestration and validation

**Size:** S
**Depends on:** T-003, T-008, T-009, T-010, T-011
**Related spec section:** Tech Spec §4.2, PRD FR-3–5

<description>

Wire the **Calculate Load** button to the full calculation pipeline. On click:

1. Call `FMT.applyAll()` (apply casing before reading values)
2. Call `IR.project()` and `IR.validate(p)` — if errors, show alert with all messages and stop
3. Call `IR.fixed()`, `IR.hvac()`, `IR.special()`, `IR.custom()`
4. Call the appropriate `CE` method based on `p.calcMethod`
5. Store result in `lastResult`
6. Call `RR.render(lastResult)` (Tab 2 report renderer)
7. Switch to Tab 2

</description>

<acceptance_criteria>

- [x] Clicking Calculate with state empty shows alert containing "State is required"
- [x] Clicking Calculate with sqft=0 shows alert containing "Gross floor area"
- [x] Clicking Calculate with method=measured and measuredKW=0 shows alert containing "Measured demand"
- [x] Valid inputs: Tab 2 becomes active after calculate
- [x] `lastResult` is set and accessible to other modules (PC.populate, IO.save)
- [x] `FMT.applyAll()` is called before IR reads values

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-87, TC-88, TC-89: validation alerts
- [x] E2E TC-94: tab switches to Report on success

</test_requirements>

<technical_notes>

- `lastResult` declared at module scope (not inside any object) so PC and IO can reference it
- Tab switch: `document.getElementById('tab-report').classList.add('active')`; remove active from others
- Alert: `alert(errors.join('\n'))` for simplicity

</technical_notes>

#### Out of Scope

Report rendering (T-013), panel populate (T-017).
