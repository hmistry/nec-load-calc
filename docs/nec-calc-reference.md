# NEC Residential Load Calculation Reference

**Scope:** NEC Article 220 — Residential Dwelling Units only  
**App:** NECLoadCalc (`necloadcalc-residential`)  
**Schema Version:** 1.0  
**Reference Editions:** NEC 2017, NEC 2020, NEC 2023; CA 2022, NY 2020, FL 2023, TX 2023

> This document contains NEC calculation rules, demand factor formulas, and table values. It is the authoritative source for calculation correctness. Implementation details (data models, UI logic, code structure) belong in the Tech Spec.

---

## Table of Contents

1. [Code Edition by State](#1-code-edition-by-state)
2. [Building Parameters That Affect Calculations](#2-building-parameters-that-affect-calculations)
3. [Calculation Methods Overview](#3-calculation-methods-overview)
4. [Method 1 — Optional Method (NEC 220.82)](#4-method-1--optional-method-nec-22082)
5. [Method 2 — Standard Method (NEC 220.40+)](#5-method-2--standard-method-nec-22040)
6. [Method 3 — Measured Load Method (NEC 220.87)](#6-method-3--measured-load-method-nec-22087)
7. [Demand Factor Rules by Load Type](#7-demand-factor-rules-by-load-type)
8. [HVAC — Largest Load Rule (NEC 220.60)](#8-hvac--largest-load-rule-nec-22060)
9. [Special Loads](#9-special-loads)
10. [Service Size Recommendation](#10-service-size-recommendation)
11. [Pre-Defined Load Table](#11-pre-defined-load-table)

---

## 1. Code Edition by State

All seven code editions use **identical NEC Article 220 demand factor math.** The code edition is recorded on the report for AHJ reference only — it does not change any numeric calculation.

State amendments (CA EV readiness, NY/FL local rules) are informational. Enforcement is the user's responsibility.

### State → Code Edition Mapping

| State(s)                       | Code Edition          | Amendment Note                               |
| ------------------------------ | --------------------- | -------------------------------------------- |
| CA                             | CEC 2022 (`CA2022`)   | Based on NEC 2020 with California amendments |
| NY                             | NYSEC 2020 (`NY2020`) | Based on NEC 2017 with New York amendments   |
| FL                             | FBC 2023 (`FL2023`)   | Based on NEC 2020 with Florida amendments    |
| TX                             | NEC 2023 (`TX2023`)   | NEC 2023 adoption                            |
| AK, CT, HI, MA, MN, MS, NM, VT | NEC 2020 (`NEC2020`)  | —                                            |
| All remaining states + DC      | NEC 2023 (`NEC2023`)  | —                                            |

### Available Code Editions

| Code ID   | Label                                                    |
| --------- | -------------------------------------------------------- |
| `NEC2023` | NEC 2023 (NFPA 70, 2023 Edition)                         |
| `NEC2020` | NEC 2020 (NFPA 70, 2020 Edition)                         |
| `NEC2017` | NEC 2017 (NFPA 70, 2017 Edition)                         |
| `CA2022`  | California Electrical Code 2022 (NEC 2020 based)         |
| `NY2020`  | New York State Electrical Code 2020 (NEC 2017 based)     |
| `FL2023`  | Florida Building Code – Electrical 2023 (NEC 2020 based) |
| `TX2023`  | Texas – NEC 2023 Adoption                                |

### AHJ Disclaimer (always shown)

> Code adoption varies by AHJ. Always verify the applicable edition with your local building department. Auto-detection is based on state-level adoption data as of May 2026 and may not reflect local amendments.

---

## 2. Building Parameters That Affect Calculations

| Parameter                        | Effect on Calculation                                                |
| -------------------------------- | -------------------------------------------------------------------- |
| Gross Floor Area (sq ft)         | General lighting VA = sq ft × 3 VA/sq ft (NEC Table 220.12)          |
| Voltage System                   | Total amperes = Total Calculated VA ÷ voltage divisor (240V or 208V) |
| Small Appliance Circuits (min 2) | SA load = count × 1,500 VA (NEC 210.11(C)(1))                        |
| Laundry Circuits (min 1)         | Laundry load = count × 1,500 VA (NEC 210.11(C)(2))                   |
| Construction Type                | Measured Load method is available only for Existing construction     |

**Voltage divisor:**

- 120/240V single-phase → divisor = 240
- 120/208V three-phase → divisor = 208

**Small appliance and laundry VA** are added to general lighting VA before demand factors are applied, in all three methods.

---

## 3. Calculation Methods Overview

| Method               | NEC Reference                | Availability                  |
| -------------------- | ---------------------------- | ----------------------------- |
| Optional Method      | 220.82                       | New and Existing construction |
| Standard Method      | 220.40, 220.41, Table 220.42 | New and Existing construction |
| Measured Load Method | 220.87                       | Existing construction only    |

**Common final formula (all methods):**

```text
Total Calculated Amperes = ⌈ Total Calculated VA ÷ Voltage System ⌉
```

---

## 4. Method 1 — Optional Method (NEC 220.82)

### General Load Demand (NEC 220.82(B)(1))

```text
General Total VA = (sq ft × 3) + (SA circuits × 1,500) + (laundry circuits × 1,500)

If General Total VA ≤ 10,000:
    General Calculated VA = General Total VA             (100%)

If General Total VA > 10,000:
    General Calculated VA = 10,000 + (General Total VA − 10,000) × 0.40
                                     (first 10,000 @ 100%; remainder @ 40%)
```

### Fixed Appliances (NEC 220.82(B)(2))

100% of nameplate VA, except:

- Ranges, cooktops, wall ovens → Table 220.55 (see §7.2)
- Electric dryers → Table 220.54 (see §7.3)
- Groups of ≥4 small appliances → NEC 220.53 75% demand (see §7.4)

### HVAC (NEC 220.82(C))

Largest single heating or cooling load only (see §8).

### Special Loads (NEC 220.82(B)(4))

At their individual demand factors (see §9).

### Total Optional Method

```text
Total Calculated VA = General Calc VA
                    + Fixed Appliance Calc VA
                    + HVAC Calc VA
                    + Special Loads Calc VA
                    + Custom Loads Calc VA

Total Calculated Amps = ⌈ Total Calculated VA ÷ Voltage System ⌉
```

---

## 5. Method 2 — Standard Method (NEC 220.40+)

### General Load Demand (NEC 220.41, Table 220.42)

```text
General Total VA = (sq ft × 3) + (SA circuits × 1,500) + (laundry circuits × 1,500)

Demand tiers:
  First 3,000 VA            → 100%
  3,001 VA to 120,000 VA   → 35%
  Over 120,000 VA           → 25%
```

**Example:**

```text
General Total VA = 12,000

Calculated = 3,000 × 1.00 + (12,000 − 3,000) × 0.35
           = 3,000 + 3,150
           = 6,150 VA
```

### Fixed Appliances (NEC 220.53, 220.54, 220.55)

Same NEC table demand factors as Optional Method (see §7).

### HVAC (NEC 220.60)

Same largest-load rule (see §8).

### Special Loads (NEC 220.14)

At their individual demand factors (see §9).

### Total Standard Method

Same formula as Optional Method.

---

## 6. Method 3 — Measured Load Method (NEC 220.87)

**Availability:** Existing construction only.

**Required input:** Maximum 12-month demand in kW (from utility billing or AMI/smart meter data).

### Calculation

```text
Existing Calculated VA = Measured kW × 1,000 × 1.25     (125% safety factor per 220.87)

If additional load is being added:
    Total Calculated VA = Existing Calculated VA + Additional Load VA

If no additional load:
    Total Calculated VA = Existing Calculated VA
```

Additional fixed appliances and custom loads may be appended. HVAC and special loads are **excluded** — they are already captured in the measured demand.

---

## 7. Demand Factor Rules by Load Type

### 7.1 General Lighting, Small Appliance, Laundry

Covered by the general load demand formula in each method (§4 and §5). These three sub-loads are combined before applying the tiered demand factors.

### 7.2 Ranges, Cooktops, Wall Ovens — NEC Table 220.55 (Simplified Column C)

This implementation uses NEC Table 220.55 Column C percentage logic applied to the **combined nameplate VA** of all cooking appliances in the range/cooktop/oven category.

```text
Combined Nameplate VA = Rated VA per unit × Quantity
kW = Combined Nameplate VA ÷ 1,000

Demand percentage by quantity:
  Qty 1 → 80%
  Qty 2 → 75%
  Qty 3 → 70%
  Qty 4 → 66%
  Qty 5 → 62%
  Qty 6 → 59%
  Qty > 6 → max(40%, 59% − (qty − 6) × 2%)

Calculated VA = round(kW × 1,000 × demand%)
```

> **Scope note:** Full NEC Table 220.55 has Columns A/B/C with different rules for nameplate ratings below 8.75 kW. This implementation uses Column C percentage logic for all cooking appliances.

### 7.3 Electric Clothes Dryers — NEC Table 220.54

```text
Total VA = Rated VA × Quantity

Demand percentage by quantity:
  Qty 1–4 → 100%
  Qty 5   → 80%
  Qty 6   → 70%
  Qty ≥ 7 → max(35%, 70% − (qty − 6) × 5%)

Calculated VA = round(Total VA × demand%)
```

### 7.4 Small Fixed Appliances — NEC 220.53

Applies to: Dishwasher, Garbage Disposal, Microwave (built-in), Trash Compactor.

The 75% demand factor applies when the **total quantity across all four appliance types combined** is ≥ 4 (per NEC 220.53: "where four or more fixed appliances are served by the same feeder or service").

```text
totalQty = sum of qty across all active appliance-type rows (dishwasher + disposal + microwave + compactor)

If totalQty ≥ 4:  Demand Factor = 75%  (0.75)
If totalQty < 4:  Demand Factor = 100% (1.00)

Calculated VA = round(Connected VA × Demand Factor)   — applied per row
```

Where Connected VA = Rated VA × Quantity.

### 7.5 Water Heater (Electric)

Demand Factor = 100%. No NEC table reduction for single-unit residential water heater.

```text
Calculated VA = Rated VA × Quantity
```

---

## 8. HVAC — Largest Load Rule (NEC 220.60)

Only the **single HVAC load with the highest connected VA** among all active (qty > 0) HVAC rows is included in the calculation. All other HVAC rows are excluded.

The selected load is noted: `[Largest per NEC 220.60]`.

If no HVAC rows are active (e.g. gas furnace, no electric HVAC), the HVAC section is omitted entirely from the calculation and report.

### HVAC Demand Factors (NEC 220.82(C))

| Load Type                   | Demand Factor |
| --------------------------- | ------------- |
| Air Conditioning (cooling)  | 100%          |
| Heat Pump (heating mode)    | 100%          |
| Electric Resistance Heating | 65%           |
| Auxiliary / Strip Heat      | 65%           |
| Furnace Blower Motor        | 100%          |

---

## 9. Special Loads

All special loads default to qty = 0 (excluded). User enters nameplate VA and sets qty ≥ 1 to include.

| Load                | Default VA | Voltage | Demand Factor | NEC Reference |
| ------------------- | ---------- | ------- | ------------- | ------------- |
| EV Charger (EVSE)   | 9,600      | 240V    | 100%          | NEC 220.57    |
| Hot Tub / Spa       | 6,000      | 240V    | 100%          | NEC 680.62    |
| Swimming Pool Pump  | 2,000      | 240V    | 100%          | NEC 680.6     |
| Sauna / Steam Room  | 6,000      | 240V    | 100%          | NEC 424       |
| Solar PV (offset)   | —          | 240V    | −100%         | NEC 220.5     |
| Battery Storage     | —          | 240V    | 100%          | NEC 706       |
| Workshop / Subpanel | —          | 240V    | 100%          | NEC 220.14    |

**Solar PV:** Demand factor is −100% (−1.0), producing a negative calculated VA that offsets the total.

---

## 10. Service Size Recommendation

The recommended service size is the smallest standard value ≥ Total Calculated Amperes.

```text
Standard service sizes (amperes): 100, 125, 150, 200, 225, 320, 400

Recommended = first value in list ≥ Total Calculated Amps
If Total Calculated Amps > 400: Recommended = 400 (flag as oversized)
```

When the user manually specifies a service size, the report displays that value but does not alter the calculated amperes.

---

## 11. Pre-Defined Load Table

All pre-defined fixed appliance rows and their NEC references:

| ID            | Label                    | Default VA | Voltage | Demand Factor Rule    | NEC Reference  |
| ------------- | ------------------------ | ---------- | ------- | --------------------- | -------------- |
| `range`       | Range (freestanding)     | 12,000     | 240V    | Table 220.55 Column C | NEC Tbl 220.55 |
| `cooktop`     | Cooktop                  | 7,200      | 240V    | Table 220.55 Column C | NEC Tbl 220.55 |
| `oven`        | Wall Oven                | 5,000      | 240V    | Table 220.55 Column C | NEC Tbl 220.55 |
| `dryer`       | Clothes Dryer (electric) | 5,000      | 240V    | Table 220.54          | NEC Tbl 220.54 |
| `dishwasher`  | Dishwasher               | 1,500      | 120V    | NEC 220.53            | NEC 220.53     |
| `disposal`    | Garbage Disposal         | 900        | 120V    | NEC 220.53            | NEC 220.53     |
| `microwave`   | Microwave (built-in)     | 1,500      | 120V    | NEC 220.53            | NEC 220.53     |
| `waterheater` | Water Heater (electric)  | 4,500      | 240V    | 100%                  | NEC 220.82     |
| `compactor`   | Trash Compactor          | 1,500      | 120V    | NEC 220.53            | NEC 220.53     |

All pre-defined HVAC rows:

| ID          | Label                       | Default VA | Voltage | Demand Factor | NEC Reference |
| ----------- | --------------------------- | ---------- | ------- | ------------- | ------------- |
| `ac`        | Air Conditioning (cooling)  | —          | 240V    | 100%          | NEC 220.82(C) |
| `heatpump`  | Heat Pump (heating mode)    | —          | 240V    | 100%          | NEC 220.82(C) |
| `elec-heat` | Electric Resistance Heating | —          | 240V    | 65%           | NEC 220.82(C) |
| `aux-heat`  | Auxiliary / Strip Heat      | —          | 240V    | 65%           | NEC 220.82(C) |
| `furnace`   | Furnace Blower Motor        | —          | 120V    | 100%          | NEC 220.82    |
