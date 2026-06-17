# Feature Tickets: Worksheet Save / Load

**Status:** DONE  
**Generated from:** tech_spec.md v1.0  
**Date:** 2026-06-14  
**Version:** 1.0  
**Total tickets:** 3  
**Author:** HM / Claude Code

---

## Ticket Index

| ID    | Title                                           | Size | Depends On          | Status |
| ----- | ----------------------------------------------- | ---- | ------------------- | ------ |
| T-022 | IO — Save Worksheet                             | M    | T-003, T-004, T-016 | DONE   |
| T-023 | IO — Load Worksheet                             | M    | T-003, T-004, T-016 | DONE   |
| T-024 | Top-bar Save/Load buttons and file input wiring | S    | T-022, T-023        | DONE   |

---

## Feature: Worksheet Save / Load

JSON-based worksheet persistence. The `IO` module serializes all form state and panel data to the v1.1 schema and restores it on import. No server — browser download and file picker only.

---

### T-022: IO — Save Worksheet

**Size:** M
**Depends on:** T-003, T-004, T-016
**Related spec section:** Tech Spec §4.2 (IO module, data_model — Worksheet JSON Schema)

<description>

Implement `IO.save()`. Reads all form state into the v1.1 JSON schema and triggers a browser file download.

**Steps:**

1. Call `FMT.applyAll()` first (apply casing before serializing)
2. Build `project` object from all project/building param fields (string values)
3. Build `loads.fixed` — one entry per `FIXED_DEFS` item (including qty=0 rows); read from `#fixed-list`
4. Build `loads.hvac` — one entry per `HVAC_DEFS` item
5. Build `loads.special` — one entry per `SPECIAL_DEFS` item
6. Build `loads.custom` — one entry per `.load-grid-row` in `#custom-list`
7. Build `panel` object from config fields + `PC.L`/`PC.R` arrays
8. Assemble envelope: `_app`, `_schema`, `_exported`, `project`, `loads`, `panel`
9. Generate slug, prompt user for filename (default: `{slug}-nec-load-calc.json`), download

**Slug formula:**

```js
slug =
  name
    .replace(/[^a-z0-9]+/gi, "_")
    .toLowerCase()
    .slice(0, 30)
    .replace(/_$/, "") || "project";
```

**Download:** `URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}))` + synthetic `<a>` click + `URL.revokeObjectURL`.

</description>

<acceptance_criteria>

- [x] Downloaded file is valid JSON parseable by `JSON.parse`
- [x] `_app === 'nec-load-calc-residential'`; `_schema === '1.1'`
- [x] All project fields present in `loads.project` as strings
- [x] `loads.fixed` has exactly 9 entries (one per FIXED_DEFS, including qty=0)
- [x] `loads.hvac` has exactly 5 entries; `loads.special` has exactly 7 entries
- [x] `loads.custom` includes only user-added rows (not fixed/hvac/special)
- [x] `panel.L` and `panel.R` arrays serialized with correct num, type, desc, amps, va, tanB
- [x] Default filename prompt shows `smith_residence-nec-load-calc.json` for project name "Smith Residence"
- [x] Slug capped at 30 chars; runs of non-alphanumeric collapsed to single underscore
- [x] Empty project name → filename `project-nec-load-calc.json`

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-70: filename slug format
- [x] E2E TC-71: slug capped at 30 chars
- [x] E2E TC-72: special chars in name → underscores
- [x] E2E TC-80: empty name → "project" slug
- [x] E2E TC-73: save then load round-trip (joint with T-023)

</test_requirements>

<technical_notes>

- `dfMode` field: `'auto'` if `.df-auto` badge present in row; `'manual'` otherwise; `dfValue` is the numeric input value (empty string if auto)
- Panel slot serialization: `PC.L.map(s => ({num:s.num, type:s.type, desc:s.desc, amps:s.amps, va:s.va, tanB:s.tanB}))`
- Filename prompt: use `window.prompt('Save as:', defaultFilename)` — returns null if cancelled (abort download), returns edited string otherwise
- Ensure URL object is revoked after click to avoid memory leak

</technical_notes>

#### Out of Scope

Loading/importing (T-023). Panel project header (written by PC.populate, not IO).

---

### T-023: IO — Load Worksheet

**Size:** M
**Depends on:** T-003, T-004, T-016
**Related spec section:** Tech Spec §4.2 (IO module, data_model — Import validation)

<description>

Implement `IO.load(file)`. Reads a JSON file from a `<input type="file">` change event and restores all form state.

**Validation steps:**

1. Parse JSON — `alert('Invalid JSON file.')` and return on parse error
2. Check `data._app === 'nec-load-calc-residential'` — if mismatch: `confirm('This may not be a NECLoadCalc file. Import anyway?')` — return if cancelled

**Restore sequence:**

1. Project fields: iterate known field IDs and set `.value` from `data.project.*`; skip if undefined/null
2. Boolean `isNew`: fire `.click()` on the correct radio button to trigger change handlers
3. Voltage, calc-method radios: fire `.click()` on matching radio
4. Call `CM.detect()` if state was restored (triggers code auto-detect)
5. Fixed/hvac/special rows: match by `id`; set va, voltage, qty, dfValue, note; fire `input` on qty
6. Custom rows: clear `#custom-list`; append one `LRB.custom(c)` per entry in `data.loads.custom`
7. Panel: if `data.panel` key present, restore config fields and rebuild `PC.L`/`PC.R` from `data.panel.L`/`data.panel.R`; call `PC._render()`; show `#panel-project-header`

</description>

<acceptance_criteria>

- [x] Valid worksheet: all project fields restored to saved values
- [x] qty=0 rows get `.disabled-row` after restore (fired by input event on qty)
- [x] qty>0 rows are not dimmed
- [x] State field restored → `CM.detect()` fires → code auto-set → banner shown
- [x] isNew=true in JSON → New construction radio selected; isNew=false → Existing selected
- [x] calcMethod radio correctly selected (click fires change handler)
- [x] Custom rows rebuilt from `data.loads.custom`; blank custom list before rebuild
- [x] Panel data restored if `data.panel` present; `PC._render()` called
- [x] `data.panel` absent → panel unchanged (not reset)
- [x] Invalid JSON → alert shown; no form state changed
- [x] Wrong `_app` → confirm shown; cancel aborts; accept proceeds

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-73: full round-trip (save then load, verify all fields)
- [x] E2E TC-74: panel restored from JSON
- [x] E2E TC-75: worksheet without panel key (panel unchanged)
- [x] E2E TC-76: wrong \_app confirm
- [x] E2E TC-77: invalid JSON alert
- [x] E2E TC-78: qty=0 rows dimmed after load
- [x] E2E TC-79: state triggers code detect
- [x] E2E TC-80: empty project name
- [x] E2E TC-81: panel project header visible after JSON load with panel data

</test_requirements>

<technical_notes>

- Radio restore: `document.querySelector(`input[name="new-existing"][value="${isNew?'new':'existing'}"]`).click()`
- Firing `input` event on qty: `qtyEl.dispatchEvent(new Event('input'))` — triggers the `.disabled-row` toggle
- Skip undefined/null values: `if (data.project.name != null) nameEl.value = data.project.name`
- Panel slot rebuild: `PC.L = data.panel.L.map(s => Object.assign({side:'L'}, s))` etc.

</technical_notes>

#### Out of Scope

Recalculating after load (user must click Calculate again). Panel project header population (PC.populate; IO only restores raw slot data).

---

### T-024: Top-bar Save / Load buttons and file input wiring

**Size:** S
**Depends on:** T-022, T-023
**Related spec section:** PRD FR-15, FR-16, §8.2

<description>

Wire the **Save Worksheet** and **Load Worksheet** buttons in the top bar to `IO.save()` and `IO.load()`.

Save: `#btn-save` click → `IO.save()`

Load: `#btn-load` click → programmatically clicks a hidden `<input type="file" accept=".json">` element. On file selection, call `IO.load(file)` and reset the input value so the same file can be re-loaded.

</description>

<acceptance_criteria>

- [x] "Save Worksheet" button in top bar calls `IO.save()`
- [x] "Load Worksheet" button opens a file picker filtered to `.json` files
- [x] Selecting a file triggers `IO.load(file[0])`
- [x] File input value reset after load (so same file can be selected again)
- [x] Buttons are visible in top bar on all three tabs

</acceptance_criteria>

<test_requirements>

- [x] E2E TC-73: full round-trip tests exercise these buttons via `page.setInputFiles()`

</test_requirements>

<technical_notes>

- Hidden file input: `<input type="file" id="file-input" accept=".json" style="display:none">`
- Playwright file load: use `page.setInputFiles('#file-input', filePath)` then dispatch change event — does not require clicking the button
- `#btn-save` and `#btn-load` in `.top-bar-actions`

</technical_notes>

#### Out of Scope

Drag-and-drop file loading (not in spec).
