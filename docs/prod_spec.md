# Product Spec: NECLoadCalc — NEC Residential Electrical Load Calculator

**Status:** Approved  
**Version:** 1.0  
**Created:** 2026-06-14  
**Updated:** 2026-06-23  
**Author:** HM / Claude Code  
**Reviewers:** —  

---

## Table of Contents

- [Product Spec: NECLoadCalc — NEC Residential Electrical Load Calculator](#product-spec-necloadcalc--nec-residential-electrical-load-calculator)
  - [Table of Contents](#table-of-contents)
  - [1. Problem](#1-problem)
  - [2. Context](#2-context)
  - [3. Solution](#3-solution)
  - [4. Use Cases](#4-use-cases)
  - [5. Value Proposition](#5-value-proposition)
  - [6. Target Personas](#6-target-personas)
  - [7. Goals / Success Criteria](#7-goals--success-criteria)
  - [8. User Experience](#8-user-experience)
    - [8.1 User Flows](#81-user-flows)
      - [Flow 1: New Load Calculation](#flow-1-new-load-calculation)
      - [Flow 2: Panel Schedule](#flow-2-panel-schedule)
      - [Flow 3: Save / Load Worksheet](#flow-3-save--load-worksheet)
      - [Flow 4: Help / Field Guide](#flow-4-help--field-guide)
    - [8.2 UI/UX Considerations](#82-uiux-considerations)
  - [9. Competitor Analysis](#9-competitor-analysis)
  - [10. Key Features and Roadmap](#10-key-features-and-roadmap)
    - [10.1 Functional Requirements](#101-functional-requirements)
    - [10.2 Non-Functional Requirements](#102-non-functional-requirements)
  - [11. User Stories and Requirements](#11-user-stories-and-requirements)
  - [12. Out of Scope](#12-out-of-scope)
  - [13. Open Questions](#13-open-questions)
  - [14. Appendix](#14-appendix)

---

## 1. Problem

As a DIY homeowner, I wasn't happy with the available solutions of NEC residential load calculations for following reasons:

- want a nice digital based calculator over paper worksheets and poorly styled spreadsheet templates
- uncertain about accuracy and completeness for an AHJ as every calculator has some differences
- includes panel schedule and be able to save/restore

---

## 2. Context

NEC Article 220 governs residential electrical load calculations in the US. Three methods apply:

- **Optional Method (220.82)** — simplified, most common for residential
- **Standard Method (220.40+)** — full tiered demand factor analysis
- **Measured Load Method (220.87)** — for existing service upgrades using utility billing data

Different states adopt different NEC editions (2017, 2020, 2023) or state-specific variants (CA, NY, FL, TX). The applicable edition must be identified on permit documents. All three methods share identical arithmetic — only the cited code edition differs.

The full NEC Article 220 calculation rules, demand factor formulas, and state code adoption tables are documented in [`nec-calc-reference.md`](nec-calc-reference.md).

---

## 3. Solution

A standalone, single-file HTML application that:

- Performs residential load calculations per NEC Article 220 (all three methods)
- Auto-detects the applicable code edition by state, with AHJ disclaimer
- Produces a printable load calculation report with full NEC article references
- Generates a panel circuit schedule from the calculation result
- Saves and restores worksheets as JSON files (no server, no account required)
- Runs in any modern browser with CDN-loaded fonts as the only runtime dependency

Distributed free under MIT license with explicit no-liability disclaimer. Clearly scoped to **residential use only (NEC Article 220)**.

---

## 4. Use Cases

- **Electrician preparing a permit package:** Enter project address → select calc method → enter appliance nameplate data → print report for AHJ submission
- **Engineer sizing service upgrade for existing home:** Select Existing construction → use Measured Load method with 12-month utility demand data → add new loads → get recommended service size
- **Contractor doing a quick feasibility check:** Load saved worksheet from prior job → adjust sqft and appliances → recalculate → save updated worksheet
- **DIY homeowner adding a subpanel or EV charger:** Enter current load data → see if existing service has headroom → print for licensed electrician review

---

## 5. Value Proposition

We help electricians, engineers, and homeowners perform NEC-compliant residential load calculations by providing a free, single-file tool that shows its NEC math, identifies the applicable code edition, and produces a printable report + panel schedule — with no account, no server, and no cost.

---

## 6. Target Personas

| Persona | Description | Primary Need |
| --------- | ------------- | -------------- |
| Licensed Electrician | C-10 or equivalent; prepares permit packages; time-pressured | Fast, accurate, printable report with NEC citations |
| Electrical Engineer | Sizes service for residential projects; needs auditability | Correct NEC math, code edition traceability |
| Electrical Contractor | Runs multiple jobs; needs to save/restore project data | Worksheet save/load, panel schedule pre-population |
| DIY Homeowner | Adding EV charger, subpanel, or major appliance | Simple inputs, clear output, disclaimer that licensed electrician review is required |

---

## 7. Goals / Success Criteria

| Metric | Target | Measurement Method |
| -------- | -------- | -------------------- |
| Calculation accuracy | All NEC 220 test cases pass | Automated test suite against known correct outputs |
| Code traceability | Every output line cites a NEC article | Manual audit of report output |
| Method completeness | All three calc methods fully implemented and tested | Test suite coverage |
| No server dependency | All computation client-side; no API calls for calculation | Load file with network disabled (except CDN fonts) |
| Residential scope clarity | Tool explicitly identifies scope as residential Article 220 only | UI disclaimer visible on load calculator tab |
| Print quality | Report and panel schedule print cleanly at standard paper sizes | Manual print test on Chrome/Safari/Firefox |

---

## 8. User Experience

### 8.1 User Flows

#### Flow 1: New Load Calculation

1. User opens HTML file in browser (no install)
2. Enters project info: name, address, state, occupancy, construction type, floor area
3. App auto-detects code edition for the state; user sees AHJ disclaimer banner
4. Selects calculation method (Optional / Standard / Measured Load)
5. Reviews pre-filled fixed appliance rows; sets qty to 0 to exclude; adjusts nameplate VA as needed
6. Enters HVAC loads; app enforces largest-load rule (NEC 220.60) automatically
7. Adds any special loads (EV charger, solar, pool, etc.) or custom loads
8. Clicks **Calculate Load** → switches to Report tab
9. Reviews printable report: connected VA, calculated VA, demand factors, NEC citations, recommended service size
10. Clicks **Print Report** or proceeds to panel schedule

#### Flow 2: Panel Schedule

1. From Report tab, clicks **Pre-populate Panel Schedule →**
2. App assigns loads to panel slots alternating L/R; 240V loads placed as 2P
3. User reviews circuit schedule; adjusts descriptions, ampere ratings, VA as needed
4. Configures panel (main breaker, slot count, bus voltage, location)
5. Monitors load summary bar (total VA, load current, capacity %, circuits used)
6. Clicks **Print Panel Schedule**

#### Flow 3: Save / Load Worksheet

1. After entering data, clicks **Save Worksheet** → downloads `.json` project file
2. On a future session, clicks **Load Worksheet** → all fields, loads, and panel circuits restored
3. User adjusts inputs and recalculates

#### Flow 4: Help / Field Guide

1. From any tab, clicks the **Help** tab
2. Reviews quick-reference and decision tables answering "what do I actually type into the calculator?" (sq ft definitions, small appliance/laundry circuit counting, HVAC nameplate values, solar/battery treatment, custom load demand factor judgment)
3. Returns to any tab to continue — Help content does not affect calculation state

### 8.2 UI/UX Considerations

- Single-page, four-tab layout: **Load Calculator** / **Report** / **Panel Schedule** / **Help**
- Load rows use a consistent grid: Description | VA | Voltage | Qty | Demand Factor | Note | Remove
- Rows with qty = 0 are visually dimmed and excluded from calculations
- Demand factor column shows "Auto (NEC)" badge for NEC-table-driven rows; numeric override available
- Report and panel schedule are print-optimized: printer-friendly styling, appropriate font sizes, non-relevant tabs hidden in print CSS
- Text fields auto-apply Title Case (names, addresses, descriptions) and Sentence Case (notes) on blur
- Explicitly labeled **"Residential — NEC Article 220 Only"** in the UI header or disclaimer area
- Engineering disclaimer on report: *"Engineering estimate only. All installations require review by a licensed electrician and AHJ approval."*

---

## 9. Competitor Analysis

N/A

---

## 10. Key Features and Roadmap

### 10.1 Functional Requirements

| ID | Priority | Requirement |
| ---- | ---------- | ------------- |
| FR-1 | Must Have | Code edition selection with state auto-detection and AHJ disclaimer |
| FR-2 | Must Have | Building & service parameters (occupancy, sqft, voltage system, service size, circuit counts) |
| FR-3 | Must Have | Optional Method calculation (NEC 220.82) |
| FR-4 | Must Have | Standard Method calculation (NEC 220.40+) |
| FR-5 | Must Have | Measured Load Method (NEC 220.87), gated to Existing construction only |
| FR-6 | Must Have | Fixed appliance section with NEC table demand factors (220.53, 220.54, 220.55) |
| FR-7 | Must Have | HVAC section with automatic largest-load selection (NEC 220.60) |
| FR-8 | Must Have | Special loads section (EV charger, hot tub, pool pump, sauna, solar PV offset, battery storage, workshop subpanel) |
| FR-9 | Must Have | Custom loads section (user-defined rows, unlimited) |
| FR-10 | Must Have | Load calculation report with NEC citations, connected VA, calculated VA, recommended service size |
| FR-11 | Must Have | Printable report (print-friendly styling; only report visible in print mode) |
| FR-12 | Must Have | Panel schedule with configurable slots, breaker types (1P / 2P / 3P / Tandem), live load summary bar |
| FR-13 | Must Have | Pre-populate panel schedule from calculation result |
| FR-14 | Must Have | Printable panel schedule (print-friendly styling; only panel visible in print mode) |
| FR-15 | Must Have | Save Worksheet — export full project (parameters + loads + panel) as `.json` file |
| FR-16 | Must Have | Load Worksheet — import `.json` file restoring all fields, loads, and panel circuits |
| FR-17 | Must Have | Residential-only scope disclaimer visible in the UI |
| FR-18 | Must Have | Engineering disclaimer on printed report |
| FR-19 | Should Have | Title Case / Sentence Case auto-formatting on text fields |
| FR-20 | Should Have | Service size auto-recommendation from calculated amperes |
| FR-21 | Should Have | Code mismatch warning when user overrides auto-detected state code |
| FR-22 | Should Have | In-app Help tab with field guide content (sq ft, circuit counting, HVAC nameplate values, solar/battery, custom load demand factor judgment) — reference only, no effect on calculation |

### 10.2 Non-Functional Requirements

| ID | Requirement | Target |
| ---- | ------------- | -------- |
| NFR-1 | Single file | Entire app ships as one `.html` file; CDN fonts are acceptable runtime dependency |
| NFR-2 | No server | All calculation logic runs client-side; no API calls for computation |
| NFR-3 | Browser compatibility | Chrome, Firefox, Safari, Edge (current stable versions) |
| NFR-4 | Print fidelity | Report and panel schedule print cleanly at US Letter size; no browser chrome artifacts; font sizes legible |
| NFR-5 | Calculation correctness | All outputs verifiable against NEC 220 published examples via automated test suite |
| NFR-6 | MIT License | Source distributed under MIT license with no-liability disclaimer |

---

## 11. User Stories and Requirements

| Feature | User Story | FR |
| --------- | ------------ | ---- |
| Code Selection | As an electrician, I want the app to auto-detect my state's code edition so I don't have to look it up | FR-1 |
| Code Selection | As a user, I want to override the auto-detected code and see a warning so I know I've deviated from state defaults | FR-1, FR-21 |
| Calc Method | As an engineer on an existing-service job, I want to use measured demand data (220.87) so I can size an upgrade accurately | FR-5 |
| Load Entry | As a contractor, I want pre-filled appliance rows with typical VA values so I only adjust what differs from defaults | FR-6 |
| Load Entry | As a user, I want qty=0 rows to be visually excluded and omitted from totals so I can ignore inapplicable appliances | FR-6, FR-7, FR-8 |
| HVAC | As an electrician, I want the app to automatically apply only the largest HVAC load per NEC 220.60 so I don't over-calculate | FR-7 |
| Report | As a user preparing a permit package, I want the report to show NEC article citations for every line so the AHJ can verify | FR-10 |
| Print | As a user, I want the printed report to be formatted professionally and legibly so it is suitable for permit submission | FR-11 |
| Panel Schedule | As a contractor, I want to pre-populate the panel schedule from my calculation so I don't re-enter load data | FR-13 |
| Panel Schedule | As a user, I want to configure breaker types (1P/2P/3P/Tandem) and have adjacent slots lock automatically | FR-12 |
| Save/Load | As a contractor, I want to save my worksheet including panel schedule (if filled) and reload it for a similar future job | FR-15, FR-16 |
| Scope | As a user, I want to see a clear disclaimer that this tool is residential-only so I don't misapply it | FR-17 |
| Help | As a first-time user, I want an in-app reference for terms like "gross sq ft" and "small appliance circuit" so I know what to type without leaving the app | FR-22 |

---

## 12. Out of Scope

- Commercial electrical load calculations (NEC Article 220 non-residential)
- Multi-family buildings (beyond individual single-family dwelling unit scope)
- Three-phase service calculations
- Load flow analysis, short-circuit calculations, voltage drop
- Server-side storage, user accounts, cloud sync
- Mobile native app
- Code amendment enforcement (CA EV readiness, NY/FL local rules are informational only — user is responsible for local compliance)
- Automatic AHJ lookup or permit submission

---

## 13. Open Questions

N/A

---

## 14. Appendix

**NEC Calculation Rules Reference:** All NEC Article 220 demand factor formulas, table lookups, method logic, and state code adoption data are documented in [`nec-calc-reference.md`](nec-calc-reference.md). This file is the authoritative source for calculation correctness and is used by both the Tech Spec and the test suite.

[NEC 220: A Practical Guide to Load Calculations for Feeders and Services](https://nassaunationalcable.com/blogs/blog/nec-220-a-practical-guide-to-load-calculations-for-feeders-and-services)

**License:** MIT — distributed as-is, no warranty. See engineering disclaimer in FR-18.
