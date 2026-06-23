# Tickets Index: NECLoadCalc

| Feature                  | File                              | Tickets | Done | Status |
| ------------------------ | --------------------------------- | ------- | ---- | ------ |
| App Setup & UI Shell     | tickets-app-setup.md              | 5       | 5    | DONE   |
| Calculation Engine       | tickets-calculation-engine.md     | 7       | 7    | DONE   |
| Load Calculation Report  | tickets-report.md                 | 3       | 3    | DONE   |
| Panel Schedule           | tickets-panel-schedule.md         | 6       | 6    | DONE   |
| Worksheet Save / Load    | tickets-worksheet-io.md           | 3       | 3    | DONE   |
| Playwright Test Suite    | tickets-test-suite.md             | 5       | 5    | DONE   |
| UI & Report Enhancements | tickets-ui-report-enhancements.md | 4       | 4    | DONE   |
| Help Tab                 | tickets-help-tab.md               | 3       | 3    | DONE   |

**Total: 36 tickets**

## Recommended Build Order

T-025 is set up immediately after the HTML scaffold so the test harness is available throughout the build. Each test ticket follows its feature group — tests are written and run to verify each group before moving on.

```text
T-001  HTML scaffold + CSS + tab layout
T-025  Playwright setup + fixtures          ← set up early; run tests throughout

── App Setup ──
T-006  Load class + constants (FIXED_DEFS etc.)
T-005  FMT module + disclaimer
T-002  CM module (code auto-detect)
T-003  Building parameters form
T-004  LRB + load grid sections

── Calculation Engine ──
T-007  DFS — Demand Factor Service
T-008  IR — Input Reader
T-009  CE — Optional Method
T-010  CE — Standard Method
T-011  CE — Measured Load Method
T-012  Calculate button orchestration

── Report ──
T-013  RR — Report Renderer
T-014  Report service summary + disclaimer
T-015  Print report CSS
T-026  Tests: calculation methods           ← verify CE + RR before moving on
T-027  Tests: demand factor tables          ← verify DFS demand factor math

── Panel Schedule ──
T-016  PC — Slot model + table render
T-017  PC — Slot locking (2P/3P/Tandem)
T-018  PC — Summary bar
T-019  PC — Panel config form
T-020  PC — Pre-populate from calc result
T-021  Print panel CSS
T-028  Tests: panel schedule               ← verify PC before moving on

── Worksheet I/O ──
T-022  IO — Save Worksheet
T-023  IO — Load Worksheet
T-024  Top-bar button wiring
T-029  Tests: worksheet + UI behavior      ← final verification pass

── Help Tab ──
T-034  Convert field guide markdown to static HTML
T-035  Wire Help tab into tab bar + print exclusion CSS
T-036  Tests: Help tab
```
