# Feature Tickets: Panel Schedule

**Status:** Draft  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 6  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                       | Size | Depends On          | Status |
| ----- | ------------------------------------------- | ---- | ------------------- | ------ |
| T-016 | PC — Panel slot data model and table render | M    | T-001               | DONE   |
| T-017 | PC — Breaker type locking: 2P / 3P / Tandem | M    | T-016               | DONE   |
| T-018 | PC — Load summary bar                       | S    | T-016               | DONE   |
| T-019 | PC — Panel configuration form               | S    | T-001               | DONE   |
| T-020 | PC — Pre-populate from calc result          | M    | T-013, T-016, T-017 | DONE   |
| T-021 | Print panel CSS and print button            | S    | T-001, T-016        | DONE   |

---

## Feature: Panel Schedule

Tab 3: a configurable circuit schedule driven by `PC.L[]` and `PC.R[]` slot arrays. Supports 1P, 2P, 3P, and Tandem breakers with automatic adjacent-slot locking. Can be pre-populated from a calculation result or filled manually.

---

### T-016: PC — Panel slot data model and table render

**Size:** M
**Depends on:** T-001
**Related spec section:** Tech Spec §4.2 (PC module, data model)

<description>

Implement the `PC` (Panel Controller) module's core slot arrays and table renderer.

`PC.L` and `PC.R` are arrays of `PanelSlot` objects (length = `slots / 2`). Slot numbering: L[i].num = i×2+1 (odd), R[i].num = i×2+2 (even).

`PC._init(slotCount)` rebuilds both arrays with empty `1P` slots. `PC._render()` rebuilds `#ps-tbody` from current slot arrays. Each table row pair covers `L[i]` and `R[i]`.

**Row A structure** (standard slot): L.num | L.type-select | L.desc | L.amps | L.va | separator | R.num | R.type-select | R.desc | R.amps | R.va

**Locked slot rendering**: Number cell shows `—`; cells span and show `↑ {n-2}+{n}` in a dimmed locked-cell style; type select disabled.

**Tandem Row B**: When either side is `TanA`, a second `<tr>` is appended below with sub-circuit B inputs (desc-B, amps-B, va-B). Non-TanA side uses `rowspan=2` from Row A.

Input `data` attributes: `data-key="{side}{num}"` and `data-f="{desc|amps|va}"` on all inputs. Row B inputs: `data-key="{side}{num}B"`.

All input events call `PC._onInput(e)` which writes the value back to the slot array and triggers summary bar update.

</description>

<acceptance_criteria>

- [x] Panel table renders correct number of row pairs for selected slot count (e.g. 40 slots = 20 row pairs)
- [x] L bus: slot numbers 1, 3, 5, … R bus: 2, 4, 6, …
- [x] All slots initially render as empty 1P rows with editable desc/amps/va inputs
- [x] Changing `panel-slots` select rebuilds slot arrays and re-renders table (all data cleared)
- [x] Locked slots render with `—` number, dimmed cells, disabled type select, `↑ {n-2}+{n}` label
- [x] TanA slot: Row B inputs appear in second `<tr>` for that slot index
- [x] Input changes update `PC.L[i].desc` / `PC.R[i].desc` (etc.) in the array
- [x] `PC._init` and `PC._render` are exposed and callable by other modules

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-63: slot count change resets and re-renders
- [x] E2E TC-57: TanA slot shows Row B inputs
- [x] E2E TC-50 through TC-56: slot locking (covered in T-017)

</test_requirements>

<technical_notes>

- Slot data-key format enables generic input handler: parse side ('L'/'R'), num, field name, isRowB
- `rowspan` on locked cells must match max rows for that slot pair (1 if both 1P; 2 if either TanA)
- Separator column (`<td class="cs">`) spans all rows for visual center divider
- Initial slot count from `#panel-slots` select default value (40)

</technical_notes>

#### Out of Scope

Breaker type locking logic (T-017). Summary bar (T-018). Pre-populate (T-020).

---

### T-017: PC — Breaker type locking: 2P / 3P / Tandem

**Size:** M
**Depends on:** T-016
**Related spec section:** Tech Spec §4.2 (Key Algorithms — Panel Slot Locking)

<description>

Implement the type select `change` event handler for all panel slots. This is the most complex panel behavior.

**Selecting 2P:**

- Check `arr[idx+1]` exists AND is not `'locked'` or `'TanA'`
- If check fails: alert `"Cannot place 2P at slot {n} — insufficient adjacent free slots."` and revert select to prior type
- If check passes: set `arr[idx].type = '2P'`; set `arr[idx+1].type = 'locked'`; call `PC._render()`

**Selecting 3P:**

- Check both `arr[idx+1]` and `arr[idx+2]` exist and are neither `'locked'` nor `'TanA'`
- If check fails: alert and revert
- If check passes: set `arr[idx].type = '3P'`; lock next two slots; re-render

**Changing away from 2P:** Unlock `arr[idx+1]` (restore to `'1P'`); re-render

**Changing away from 3P:** Unlock `arr[idx+1]` and `arr[idx+2]`; re-render

**Selecting TanA:** `arr[idx].tanB = { desc:'', amps:'', va:0 }`; re-render (Row B appears)

**Changing away from TanA:** `arr[idx].tanB = null`; re-render (Row B disappears)

Event handler is attached using event delegation on `#ps-tbody` — not per-cell.

</description>

<acceptance_criteria>

- [x] Selecting 2P on a valid slot: next slot becomes locked; re-render shows locked cell
- [x] Selecting 2P at the last slot index: alert shown; type reverts to 1P
- [x] Selecting 2P when adjacent slot is already locked: alert shown; reverts
- [x] Selecting 2P when adjacent is TanA: alert shown; reverts
- [x] Changing 2P back to 1P: adjacent slot unlocked and re-rendered as editable 1P
- [x] Selecting 3P on valid slot: next two slots locked
- [x] Selecting 3P with only one free adjacent slot: alert shown; reverts to 1P
- [x] Selecting TanA: Row B inputs appear in re-rendered table
- [x] Changing away from TanA: `tanB` cleared; Row B removed on re-render

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-50: 2P valid placement
- [x] E2E TC-51: 2P into already-locked slot
- [x] E2E TC-52: 2P at last slot
- [x] E2E TC-53: undo 2P → unlock
- [x] E2E TC-54: 3P valid
- [x] E2E TC-55: 3P insufficient slots
- [x] E2E TC-56: undo 3P → unlock two
- [x] E2E TC-57: TanA Row B appears
- [x] E2E TC-58: change away from TanA → Row B gone

</test_requirements>

<technical_notes>

- Event delegation: `#ps-tbody` change listener reads `e.target.dataset.key` and `e.target.dataset.f` to identify which slot and field
- Type selects get `data-key="{side}{idx}"` where idx is the array index (0-based), not the slot number
- Re-render is required after every type change because rowspan structure changes
- Store `previousType` on the select element (or in slot data) before change so revert is possible

</technical_notes>

#### Out of Scope

Pre-populate (T-020). Summary bar (T-018).

---

### T-018: PC — Load summary bar

**Size:** S
**Depends on:** T-016
**Related spec section:** Tech Spec §4.2, PRD FR-12

<description>

Implement the panel summary bar that recalculates on every slot input change. Shows 5 stats: Total VA, Load Current, Capacity Used (%), Physical Slots, Circuits Used.

Reads from `PC.L` and `PC.R` arrays (not from DOM) to compute totals.

```text
totalVA = sum of parseInt(slot.va)||0 for all non-locked slots + parseInt(slot.tanB.va)||0 for TanA slots
busVoltage = parseInt(#panel-voltage value)  // 240 or 208
mainBreaker = parseInt(#panel-main-breaker value)
loadCurrent = totalVA / busVoltage  // round to 1 decimal
capacityPct = Math.round(loadCurrent / mainBreaker * 100)
circuitsUsed = count of slots where desc || va is non-empty (non-locked)
```

Capacity color: ≤75% green, 76–90% amber, >90% red.

</description>

<acceptance_criteria>

- [x] Total VA updates on every va input change without page reload
- [x] Load Current = totalVA / busVoltage (1 decimal place)
- [x] Capacity % = round(loadCurrent / mainBreaker × 100)
- [x] Capacity color is green at ≤75%, amber at 76–90%, red at >90%
- [x] Physical Slots reflects current `#panel-slots` value
- [x] Circuits Used counts only slots with non-empty desc or va (locked slots excluded)
- [x] Summary updates when `#panel-main-breaker` or `#panel-voltage` changes

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-62: summary bar values match expected totals

</test_requirements>

<technical_notes>

- Trigger `PC._updateSummary()` from: (1) every slot `input` event, (2) `PC._render()` completion, (3) changes to `#panel-main-breaker` and `#panel-voltage`
- Read `busVoltage` and `mainBreaker` fresh from DOM each time (user may change panel config)

</technical_notes>

#### Out of Scope

Pre-populate (T-020).

---

### T-019: PC — Panel configuration form

**Size:** S
**Depends on:** T-001
**Related spec section:** Tech Spec §4.2, PRD FR-12

<description>

Implement the Panel Configuration card on Tab 3 with all config fields: Panel Designation, Main Breaker (A), Physical Slots, Bus Voltage, Bus Rating (A), Location / Note.

Changing Physical Slots must call `PC._init(newSlotCount)` then `PC._render()` (resets all circuit data).

The project header block (`#panel-project-header`) is hidden by default and shown only after `PC.populate()` (T-020). Its content (`#pph-title`, `#pph-meta`, `#pph-stamp`) is populated by T-020.

</description>

<acceptance_criteria>

- [x] All config fields render with correct defaults: 40 slots, 200A main, 120/240V, 200A bus
- [x] Changing Physical Slots resets and re-renders the circuit table (all data cleared)
- [x] Available slot options: 20, 24, 30, 40, 42, 54, 66
- [x] Available main breaker / bus options: 100, 125, 150, 200, 225, 320, 400
- [x] `#panel-project-header` is hidden on page load
- [x] Reset Circuits button calls `PC._init` and `PC._render` with current slot count

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-63: slot count change clears data and re-renders

</test_requirements>

<technical_notes>

- Element IDs: `panel-name`, `panel-main-breaker`, `panel-slots`, `panel-voltage`, `panel-bus`, `panel-location`
- Slot change listener: `#panel-slots` change → `PC._init(parseInt(this.value))` → `PC._render()`

</technical_notes>

#### Out of Scope

Summary bar calculations (T-018). Pre-populate (T-020).

---

### T-020: PC — Pre-populate panel from calc result

**Size:** M
**Depends on:** T-013, T-016, T-017
**Related spec section:** Tech Spec §4.2 (Key Algorithms — Pre-Populate)

<description>

Implement `PC.populate(result)`. Called from the "Pre-populate Panel Schedule →" button on Tab 2.

**Guard:** If any slot in `PC.L` or `PC.R` has non-empty desc, amps, or va: show `confirm("Re-populating will reset all circuit assignments. Continue?")` — abort if cancelled.

**Assignment logic:**

1. Call `PC._init(currentSlotCount)` to reset all slots
2. Build assigns array: prepend 3 standard circuits (General Lighting 15A 120V, Small Appliance 1 20A 120V, Laundry 20A 120V), then append all load rows from non-general sections in `result.sections`
3. Iterate assigns alternating L (even index) / R (odd index). For 240V loads: attempt 2P placement (check adjacent slot free); fall back to 1P if not.
4. Fill slot fields (desc, amps, va) from assign data
5. Show `#panel-project-header` with project info from `result.project`
6. Call `PC._render()` and switch to Tab 3

</description>

<acceptance_criteria>

- [x] L[0] = General Lighting 15A; R[0] = Small Appliance 1 20A; L[1] = Laundry 20A
- [x] 240V loads assigned as 2P where adjacent slot is free
- [x] 240V load at last available slot falls back to 1P silently (no alert)
- [x] `#panel-project-header` is shown after populate with project name and address
- [x] Clicking Pre-populate when panel has data shows confirm dialog; Cancel aborts
- [x] Clicking Pre-populate when panel is empty proceeds without confirm
- [x] Tab 3 becomes active after populate

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-59: first three slots are standard circuits
- [x] E2E TC-60: 240V loads become 2P
- [x] E2E TC-61: confirm guard when panel has existing data
- [x] E2E TC-95: tab switches to Panel after pre-populate

</test_requirements>

<technical_notes>

- General lighting VA for the pre-populated slot: find the general section in `result.sections` and use its `calcVA`; or use `result.totalCalc` if section lookup is complex — just use a reasonable placeholder (1200 VA is acceptable if not easily derivable)
- Load VA for each circuit: use `load._cv` (calculated VA, not connectedVA) since that's the metered load
- Breaker amps: not derivable from calcVA alone — leave blank for user to fill in (except the 3 standard circuits which have known ratings)
- FMT.applyAll() should be called before PC.populate() fills desc fields to ensure title case

</technical_notes>

#### Out of Scope

Summary bar recalc after populate (triggered automatically by T-018 via PC.\_render call).

---

### T-021: Print panel schedule CSS and print button

**Size:** S
**Depends on:** T-001, T-016
**Related spec section:** PRD FR-14, NFR-4

<description>

Implement print-friendly CSS for the panel schedule and the Print Panel Schedule button behavior. Mirrors the pattern from T-015 (print report).

`body.print-panel` CSS: hides Tab 1, Tab 2, nav bars, action buttons, summary bar controls. Shows panel project header, config card (condensed), and circuit table. Sets appropriate font sizes for readability; removes decorative backgrounds.

</description>

<acceptance_criteria>

- [x] Clicking "Print Panel Schedule" calls `window.print()`
- [x] `body.className` reset to empty after print
- [x] Print CSS: only Tab 3 content visible in `print-panel` mode
- [x] Circuit table prints with legible font (≥ 10px)
- [x] Panel project header (if visible) is included in print output

</acceptance_criteria>

<test_requirements>

- [ ] Manual print test: Chrome print preview in portrait US Letter

</test_requirements>

<technical_notes>

- Same `body.className = 'print-panel'; window.print(); body.className = '';` pattern as T-015
- The panel summary bar stat boxes can be hidden in print (not needed for permit docs)

</technical_notes>

#### Out of Scope

Report print CSS (T-015).
