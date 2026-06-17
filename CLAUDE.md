# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a single-file HTML application (`nec-load-calc.html`) — a NEC Article 220 residential electrical load calculator with panel schedule and JSON import/export. No build step, no dependencies, no package manager. Open the file directly in a browser to run it.

The product spec is in `docs/prod_spec.md`; architecture detail is in `docs/tech_spec.md`. `foo_bar-nec-load-calc.json` is a sample exported project file for testing import.

## Architecture

Everything lives in one HTML file. The JavaScript is organized as plain objects (modules) in a specific pipeline:

| Object | Role |
| ------ | ---- |
| `FIXED_DEFS`, `HVAC_DEFS`, `SPECIAL_DEFS` | Static arrays defining all pre-configured load rows (id, label, default VA, NEC ref, dfAuto) |
| `STATE_CODES` | State → code edition lookup for auto-detection |
| `Load` (class) | Domain model; `connectedVA` is a getter (`ratedVA × quantity`) |
| `DFS` | Demand Factor Service — NEC table math (Table 220.55 ranges/cooktop/oven, Table 220.54 dryers, 220.53 appliances, service size rounding) |
| `CE` | Calculation Engine — `optional()`, `standard()`, `measured()` methods each call internal `_generalSec`, `_fixedSec`, `_hvacSec`, `_genericSec` helpers and return a `CalcResult` object |
| `FMT` | Casing utilities — Title Case / Sentence Case applied on blur, on Calculate, and on Export |
| `LRB` | Load Row Builder — builds DOM rows for fixed/hvac/special/custom sections |
| `IR` | Input Reader — reads form state into `Load` objects and project params; runs validation |
| `RR` | Report Renderer — turns a `CalcResult` into the Tab 2 HTML table |
| `CM` | Code Manager — state → code auto-detection, mismatch warning banner |
| `PC` | Panel Controller — `PC.L`/`PC.R` slot arrays, `_render()`, `populate(result)` pre-population from calculation result |
| `IO` | Import/Export — reads/writes the JSON schema (see `docs/tech_spec.md` §8) |

## Data Flow

1. User fills Tab 1 form → clicks **Calculate Load**
2. `IR.project()` + `IR.fixed()` / `IR.hvac()` / `IR.special()` / `IR.custom()` assemble `Load` objects with pre-computed `_cv` (calculated VA) and `_dfLabel`
3. `CE.optional()` / `CE.standard()` / `CE.measured()` produce a `CalcResult` with sections, totals, and recommended service
4. `RR.render(result)` writes Tab 2; result stored in `lastResult`
5. **Pre-populate Panel Schedule** → `PC.populate(lastResult)` assigns loads to panel slots alternating L/R

## Key Behaviors to Preserve

- **Row disabled state:** `qty === 0` adds `.disabled-row` (opacity 0.4) and excludes row from all calcs. The `input` event on qty toggles this.
- **HVAC largest-load rule (NEC 220.60):** Only the single load with the highest `connectedVA` among active HVAC rows is included. Its note gets `[Largest per NEC 220.60]` appended.
- **Table 220.55 (ranges):** Uses simplified Column C percentage lookup `[80,75,70,66,62,59]` for qty 1–6, then `max(40, 59 − (qty−6)×2)`. Applied to combined nameplate VA of all range/cooktop/oven rows.
- **Solar PV offset:** `dfVal = -1.0` → produces negative calculated VA that reduces the total.
- **Panel slot locking:** Selecting 2P locks `arr[idx+1]`; 3P locks `[idx+1]` and `[idx+2]`. Changing away from 2P/3P must unlock those slots.
- **Print modes:** `body.className = 'print-report'` or `'print-panel'` before `window.print()` — CSS hides the inactive tabs.

## JSON Schema

Schema version `1.1`, app id `nec-load-calc-residential`. The `panel` key is optional in imports. Fixed/hvac/special rows are always exported (even qty=0); custom rows export only user-added rows. `dfMode: "auto"` vs `"manual"` controls whether the NEC table factor or the user's `dfValue` is applied on import.
