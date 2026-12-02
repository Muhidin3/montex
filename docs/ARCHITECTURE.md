# Garment Factory ERP — System Architecture

| | |
|---|---|
| **Document** | Architecture & design specification |
| **Version** | 1.0 (initial) |
| **Date** | 2026-11-29 |
| **Scope** | Fabric receiving → cutting → sewing → QC → finishing → packing → finished goods & dispatch; trims & accessories store; defects & reconciliation; costing; HR, attendance, leave, payroll |
| **Out of scope (for now)** | Import / procurement ERP, general-ledger accounting, buyer/order management |

---

## Table of contents

1. [Decisions log](#1-decisions-log)
2. [Goals and quality attributes](#2-goals-and-quality-attributes)
3. [Glossary](#3-glossary)
4. [End-to-end business process](#4-end-to-end-business-process)
5. [Module map](#5-module-map)
6. [Module designs](#6-module-designs)
   - 6.1 Master data
   - 6.2 Fabric store
   - 6.3 Cutting
   - 6.4 Bundling & line distribution
   - 6.5 Sewing lines, hourly output & operator performance
   - 6.6 Quality control
   - 6.7 Finishing
   - 6.8 Packing
   - 6.9 Finished-goods store & dispatch
   - 6.10 Trims & accessories store
   - 6.11 Defects & disposition
   - 6.12 Reconciliation
   - 6.13 Costing
   - 6.14 HR: employees & contracts
   - 6.15 Attendance
   - 6.16 Leave
   - 6.17 Payroll
   - 6.18 Dashboards & reports
   - 6.19 Notifications & alerts
7. [Cross-cutting rules](#7-cross-cutting-rules)
8. [Roles and permissions](#8-roles-and-permissions)
9. [Technical architecture](#9-technical-architecture)
10. [Data model](#10-data-model)
11. [API design](#11-api-design)
12. [Repository structure](#12-repository-structure)
13. [Security](#13-security)
14. [Deployment & operations](#14-deployment--operations)
15. [Testing strategy](#15-testing-strategy)
16. [Delivery roadmap (solo developer)](#16-delivery-roadmap-solo-developer)
17. [Open questions & defaults I chose](#17-open-questions--defaults-i-chose)
18. [Risks](#18-risks)
19. [Research sources](#19-research-sources)

---

## 1. Decisions log

Every decision below was confirmed by the product owner on 2026-11-29. Changing any of them later must be recorded here with date and reason.

| # | Topic | Decision |
|---|---|---|
| D1 | Country / law | **Ethiopia** — Labour Proclamation No. 1156/2019 drives HR rules; currency **ETB**; timezone **Africa/Addis_Ababa** |
| D2 | Calendar | **Both Ethiopian and Gregorian**; each user picks display; reports can show both. Stored internally as Gregorian/UTC |
| D3 | Languages | **English + Amharic** from day one |
| D4 | Hosting | **Fully online website on a VPS** (no offline mode) |
| D5 | Devices | **Desktops/laptops** in offices, **tablets/phones** on the floor. No scanners, no scale integration |
| D6 | Frontend | **Next.js** (App Router) + **Ant Design** |
| D7 | Backend | **NestJS** |
| D8 | Database | **PostgreSQL** with **Prisma** ORM |
| D9 | Repo | **Monorepo** (pnpm workspaces + Turborepo) |
| D10 | Deployment | **Directly on the VPS with PM2** (no Docker), Nginx reverse proxy |
| D11 | Scale | **One factory only** |
| D12 | Production model | **Own stock** (no buyer orders) |
| D13 | Fabric ↔ product | **Fabric type name = end product** (fabric type determines the product being cut) |
| D14 | Roll identification | **Manual roll numbers** (no QR labels) |
| D15 | Bundles | **Numbered bundles, selected from a list** (no QR) |
| D16 | Shade | **Not tracked** (color code is enough) |
| D17 | Weight check | Per-roll weights recorded at receipt and at issue; **batch-level check**: when a receipt batch is fully consumed, total issued kg must match received kg within a **very small configurable tolerance** |
| D18 | Leftover fabric | **Both**: may be returned to store or kept at cutting for the next lay |
| D19 | Cutting report | fabric type, color, marker length (m), consumption, layers, total pieces, **remaining kg and remaining m**, size ratio |
| D20 | Ratio | **Marker size ratio** (e.g. S:M:L:XL = 1:2:2:1) |
| D21 | Operators | **Count + efficiency via SAM** |
| D22 | Defects | **Full disposition flow**: Rework, Recut/Downsize, Second quality (B-grade), Reject |
| D23 | Record editing | **Editable by author for 30 minutes after submit, then locked; after that changes only via approved correction** |
| D24 | Payroll | **Included** |
| D25 | Attendance capture | **Manual now, biometric import later** (designed in) |
| D26 | After packing | **Finished-goods store + dispatch** |
| D27 | Costing | **Costing yes; accounting later** |
| D28 | Alerts | **In-app + email** |
| D29 | Shifts | **One shift, fully configurable** (hours, breaks, hour slots, overtime) |
| D30 | Login | **Password only** |
| D31 | Team | **One developer** |
| D32 | Products/sizes | **Configurable**, nothing seeded |

---

## 2. Goals and quality attributes

The system's purpose is **trust in numbers**. Every kilogram of fabric and every piece must be accounted for from the moment the roll enters the store until the carton leaves the finished-goods store, and every number must show who entered it and when. Because many people's work and reputation depend on these numbers, the design prefers **traceability and fairness** over convenience wherever the two conflict.

| Attribute | What it means here | How the architecture delivers it |
|---|---|---|
| **Correctness** | Stock and piece counts never drift | Immutable movement ledgers, DB transactions, DB constraints, decimal arithmetic, automated reconciliation |
| **Accountability** | Every number has an owner | Author + timestamp on every record, 30-min edit window, approved corrections, append-only audit log, two-party handovers |
| **Speed** | Floor entry in seconds | Tablet-first forms, defaults pre-filled (current hour, current line, current lot), large touch targets, p95 API < 300 ms |
| **UX** | Usable by floor staff with little computer experience | Amharic UI, Ethiopian calendar, one task per screen, numeric keypads, clear errors in plain language |
| **Security** | Only the right people see/change data | RBAC + data scopes (supervisor sees own line), hardened server, HTTPS, audited admin actions |
| **Data safety** | Nothing is ever lost | Nightly + WAL-based backups, off-site copies, monthly restore tests, no hard deletes of transactions |
| **Maintainability** | One developer can grow it for years | Modular monolith, strict module boundaries, shared types, tested calculation engine, documented decisions |
| **Scalability** | Grows with lines, years of data | Indexed PostgreSQL, partition-ready large tables (hourly output, attendance, audit), stateless API behind PM2 cluster |

**Non-goals:** multi-company SaaS, offline operation, hardware integration (in v1), general ledger.

---

## 3. Glossary

| Term | Meaning in this system |
|---|---|
| **Fabric receipt (batch)** | One arrival of fabric (e.g. 150 rolls). Has declared totals (from supplier packing list) and measured totals |
| **Roll** | One fabric roll with a manual roll number, fabric type, color code, unit (kg or m), weight and/or length |
| **Fabric type** | Material category. By decision D13, it names the end product (e.g. "Short fabric" → Shorts) |
| **Color code** | Number identifying a color (e.g. 1045) |
| **Issue note** | Store → cutting movement of rolls, with weight measured at issue |
| **Return note** | Cutting → store movement of a partial roll, with weight measured at return |
| **Cut lot** | One cutting job ("round") for one product + color. May contain one or more lays. The unit of piece reconciliation |
| **Lay** | Fabric spread on the table in layers (plies) under one marker |
| **Marker** | The cutting pattern drawn on top of the lay. Has a length (m) and a size ratio |
| **Size ratio** | Number of garments of each size in one marker, e.g. S:M:L:XL = 1:2:2:1 (6 garments per layer) |
| **Layers / plies** | Number of fabric layers in the lay |
| **Piece** | **One complete garment's set of cut panels** (default assumption — see §17). Counted as one unit through the flow |
| **Bundle** | A numbered group of pieces of the same lot, size and color (e.g. 20 pcs) that moves together |
| **Line** | A sewing line with a supervisor and operators |
| **Operation** | A sewing step (e.g. "attach waistband") with a SAM |
| **SAM** | Standard Allowed Minutes: time a trained operator needs for an operation, including allowances |
| **Operation bulletin (OB)** | List of operations and SAMs for a product; garment SAM = sum of operation SAMs |
| **Hour slot** | A working hour (e.g. 08:00–09:00) in which output is recorded |
| **Handover** | Transfer of pieces from one stage to the next, confirmed by the receiver |
| **Disposition** | Decision for a defective piece: Rework, Recut/Downsize, B-grade, Reject |
| **Pack** | Inner pack of N pieces (default 12, configurable per product) |
| **Bulk pack / carton** | Outer pack of many packs (e.g. 25 packs × 12 = 300 pcs) |
| **WIP** | Work in progress: pieces currently inside a stage |
| **Reconciliation** | Proof that inputs = outputs + losses for fabric (kg/m) and for pieces |

---

## 4. End-to-end business process

### 4.1 Physical flow

```mermaid
flowchart LR
    A[Fabric arrives<br/>150+ rolls] --> B[Fabric store<br/>weigh each roll<br/>record type, color, kg/m]
    B -->|Issue note<br/>re-weigh roll| C[Cutting<br/>spread layers, mark,<br/>cut - may span days]
    C -->|leftover| B
    C -->|leftover kept| C
    C --> D[Bundling<br/>numbered bundles<br/>per size]
    D -->|Line manager<br/>distributes| E1[Line 1]
    D --> E2[Line 2]
    D --> E3[Line 3]
    E1 --> F[Quality control]
    E2 --> F
    E3 --> F
    F --> G[Finishing<br/>ironing, trimming]
    G --> H[Packing<br/>packs of 12 configurable]
    H --> I[Bulk packing<br/>cartons 300-400 pcs]
    I --> J[Finished-goods store]
    J --> K[Dispatch]
    T[Trims & accessories store<br/>zippers, cords, elastic...] -.->|issue| C
    T -.->|issue| E1
    T -.->|issue| G
    T -.->|issue| H
```

At **every stage** defects can happen. Each stage manager reports defects with a disposition (§6.11). Rework loops a piece back; recut/downsize moves it to another size; B-grade and rejects leave the main flow but stay counted.

### 4.2 Information flow (who records what)

| Step | Who records | What is recorded | Document |
|---|---|---|---|
| 1 Receive fabric | Fabric store manager | Receipt header (supplier, date, declared rolls & kg), each roll: roll no, fabric type, color code, unit, kg, m (if known), unit cost | `FabricReceipt` + `FabricRoll[]` |
| 2 Issue to cutting | Fabric store manager | Rolls issued, weight at issue (re-weighed), receiver | `FabricIssue` — confirmed by cutting manager |
| 3 Return leftover | Cutting manager → store manager | Roll, remaining kg & m | `FabricReturn` — confirmed by store |
| 4 Plan & spread lay | Cutting manager | Cut lot, product, color, marker length, size ratio, layers, rolls used, dates per step | `CutLot` + `Lay` |
| 5 Cut & report | Cutting manager | Pieces per size (computed + actual), cutting defects, remaining kg & m per roll, consumption | `CuttingReport` |
| 6 Bundle | Cutting manager | Bundles per size (number, qty) | `Bundle[]` |
| 7 Distribute | Line (production) manager | Bundles → line | `LineIssue` — confirmed by line supervisor |
| 8 Hourly output | Line supervisor | Pieces completed per hour slot per line | `LineHourlyOutput` |
| 9 Operator output | Line supervisor | Pieces per operator per operation per hour slot | `OperatorHourlyOutput` |
| 10 Sewing → QC | Line supervisor | Bundles/pieces handed to QC, sewing defects | `Handover` + `DefectRecord[]` — confirmed by QC |
| 11 QC | QC manager / inspector | Checked, passed, defects + disposition | `QcInspection` + `DefectRecord[]` |
| 12 Finishing | Finishing manager | Received, ironed/trimmed, defects | `Handover`, `DefectRecord[]` |
| 13 Packing | Packing manager | Packs (N pcs), cartons (M packs) | `Pack`, `Carton` |
| 14 FG receive | FG store keeper | Cartons received | `FgReceipt` |
| 15 Dispatch | FG store keeper | Cartons out, destination | `DispatchNote` |
| 16 Trims in/out | Trims store manager | Item, qty in/out, to whom/which lot | `TrimReceipt`, `TrimIssue`, `TrimReturn` |
| 17 Reconcile | System + production manager | Fabric & piece balance per lot / batch; close lot | `LotReconciliation`, `ReceiptReconciliation` |

### 4.3 Standard industry practice incorporated

These come from the research (§19) and are added to the factory's described process:

1. **Lay/marker-based cutting plan** — pieces per size = layers × ratio; consumption measured as *marked* (planned) vs *achieved* (actual) so cutting waste is visible.
2. **Bundle system** — progressive bundle movement through sewing is the common practice; bundles give exact WIP per stage and make per-lot reconciliation possible.
3. **SAM-based efficiency** — operator efficiency, line efficiency and hourly targets use the standard formulas (§6.5).
4. **Defect classification** — critical / major / minor severity plus disposition; defect Pareto per stage.
5. **Cut-to-ship (cut-to-pack) ratio** — packed A-grade ÷ pieces cut. Industry range is roughly 95–99%; it becomes a headline KPI.
6. **Fabric reconciliation** — fabric received vs used vs remaining, done per receipt batch and per cut lot.
7. **Two-party handovers** — receiver confirms the count; disputes are visible immediately instead of at month end.

---

## 5. Module map

The backend is a **modular monolith**: one deployable NestJS application divided into modules with strict boundaries. Modules talk to each other only through public service interfaces or domain events, never through each other's tables.

```mermaid
flowchart TB
    subgraph Platform
        AUTH[Identity & Access]
        AUD[Audit log]
        NOTIF[Notifications]
        CAL[Calendar & i18n]
        DOCN[Document numbering]
        CORR[Corrections & approvals]
        FILES[File storage]
    end
    subgraph MasterData[Master data]
        MD[Products, fabric types, colors, sizes,<br/>size sets, units, defect types, sections,<br/>lines, operations/OB, suppliers, customers]
    end
    subgraph Production
        FAB[Fabric store]
        CUT[Cutting]
        BUN[Bundling & distribution]
        SEW[Sewing & hourly output]
        QC[Quality control]
        FIN[Finishing]
        PACK[Packing]
        FG[FG store & dispatch]
        DEF[Defects & disposition]
        REC[Reconciliation]
    end
    TRIM[Trims & accessories store]
    COST[Costing]
    subgraph HR
        EMP[Employees & contracts]
        ATT[Attendance]
        LEAVE[Leave]
        PAY[Payroll]
    end
    REP[Dashboards & reports]

    FAB --> CUT --> BUN --> SEW --> QC --> FIN --> PACK --> FG
    CUT & SEW & QC & FIN & PACK --> DEF
    FAB & CUT & DEF & PACK & FG --> REC
    FAB & TRIM & SEW & PAY --> COST
    EMP --> ATT --> PAY
    EMP --> LEAVE --> ATT
    EMP --> SEW
    Production & HR & TRIM & COST --> REP
```

| Module | Owns (tables) | Publishes events (examples) |
|---|---|---|
| Identity & Access | users, roles, permissions, sessions | `user.locked` |
| Master data | products, fabric_types, colors, sizes, size_sets, defect_types, lines, operations, operation_bulletins, suppliers, customers, uoms, settings | `product.updated` |
| Fabric store | fabric_receipts, fabric_rolls, fabric_movements, fabric_issues, fabric_returns, fabric_adjustments | `fabric.issued`, `fabric.returned`, `receipt.fully_consumed` |
| Cutting | cut_lots, lays, lay_rolls, lay_size_ratios, cutting_reports, cut_quantities | `lot.cut_completed` |
| Bundling | bundles, line_issues | `bundle.issued_to_line` |
| Sewing | line_hourly_outputs, operator_hourly_outputs, line_daily_plans, line_operator_assignments | `line.below_target`, `hour_slot.missing` |
| QC / Finishing / Packing | handovers, handover_lines, qc_inspections, packs, cartons, pack_contents | `handover.disputed`, `carton.packed` |
| FG store | fg_receipts, fg_movements, dispatch_notes | `dispatch.posted` |
| Defects | defect_records, rework_returns, recut_transfers | `defect.recorded` |
| Reconciliation | lot_reconciliations, receipt_reconciliations, variance_explanations | `reconciliation.mismatch`, `lot.closed` |
| Trims | trim_items, trim_movements, trim_receipts, trim_issues, trim_returns, product_trim_bom | `trim.below_reorder` |
| Costing | cost_rates, lot_costs | — |
| HR | employees, contracts, departments, positions, documents | `contract.expiring`, `probation.ending` |
| Attendance | shifts, work_calendars, holidays, attendance_days, attendance_punches (future) | — |
| Leave | leave_types, leave_policies, leave_balances, leave_requests | `leave.approved` |
| Payroll | pay_components, tax_tables, payroll_runs, payslips, payslip_lines, loans_advances | `payroll.approved` |
| Platform | audit_logs, notifications, correction_requests, doc_sequences, files | — |

---

## 6. Module designs

### 6.1 Master data

All master data is **configurable by admin** (D32), with English + Amharic names (`name_en`, `name_am`). Master records are never deleted — they are **deactivated** so history stays intact.

| Entity | Key fields | Notes |
|---|---|---|
| **Product** | code, name_en/am, size_set, default pack size (12), default bundle size, garment SAM (from active OB), active | One product per fabric type (D13) |
| **Fabric type** | code, name_en/am, product_id, default unit (KG / M), expected m/kg (optional, for sanity checks) | Example: "Short fabric" → product "Shorts" |
| **Color** | color_code (number, unique), name_en/am (optional), hex (optional for UI) | Factory uses numeric color codes |
| **Size** | code (S, M, L, XL, 2XL…), sort order | |
| **Size set** | name, ordered sizes | Product uses one size set |
| **Unit of measure** | KG, M, PCS, ROLL, BOX, CONE, METER… | Trims use many units |
| **Section** | FABRIC_STORE, CUTTING, SEWING, QC, FINISHING, PACKING, FG_STORE, TRIMS_STORE | Fixed system list with configurable names |
| **Line** | code, name, supervisor (employee), active | Start with 3; add more any time |
| **Operation** | code, name_en/am, machine type | |
| **Operation bulletin** | product, version, effective date, operations with SAM, sequence | Versioned; garment SAM = Σ SAM |
| **Defect type** | code, name_en/am, applicable stages, default severity (critical/major/minor), allowed dispositions | e.g. "Hole", "Open seam", "Iron burn" (iron burn → reject only) |
| **Supplier** | name, country, contact | For fabric & trims receipts (no procurement) |
| **Customer / destination** | name, type (shop, wholesaler, own outlet) | For dispatch |
| **Settings** | key/value with type & validation | e.g. edit window = 30 min, fabric tolerance %, hour slots |

### 6.2 Fabric store

#### Receiving

1. Store manager creates a **Fabric receipt**: supplier, receipt date, reference (invoice/packing list no.), **declared** roll count, **declared** total kg (and/or m), unit cost per kg (or per m) in ETB — entered manually since import ERP is out of scope.
2. Store manager enters each roll (fast grid entry, keyboard and tablet friendly; "copy previous row" for fabric type & color):
   - roll number (manual, D14) — must be **unique within the receipt**; system-wide uniqueness is enforced as `receipt_no + roll_no`
   - fabric type, color code
   - unit: **KG** (normal) or **M** (meter-measured fabric, supported though not yet encountered)
   - measured weight kg (required for KG rolls, optional for M)
   - length m (required for M rolls, optional for KG)
3. System shows live totals: **measured rolls / kg / m vs declared**, with the difference highlighted.
4. Submit → each roll gets a `RECEIPT` movement in the fabric ledger, location **FABRIC_STORE**.

#### Roll lifecycle

```mermaid
stateDiagram-v2
    [*] --> InStore: received
    InStore --> AtCutting: issued (re-weighed)
    AtCutting --> InStore: partial returned (weighed)
    AtCutting --> AtCutting: used in lay / kept for next lay
    AtCutting --> Consumed: fully used
    InStore --> Adjusted: approved adjustment (damage, write-off)
    Consumed --> [*]
    Adjusted --> [*]
```

#### Issue to cutting

- Store manager selects rolls (search by roll no, filter by fabric type + color), **re-weighs** each roll and enters the **weight at issue**.
- The receiving cutting manager **confirms** the issue (two-party handover). Until confirmed, the rolls are "in transit".
- The difference `receipt_weight − issue_weight` for each roll is stored and visible.

#### Batch-level weight check (D17)

Per-roll differences are *not* blocking (moisture, scale variation). Instead, the **receipt batch** is checked:

```
received_kg        = Σ roll weight at receipt (measured)
accounted_kg       = Σ issue weight of issued rolls
                   + Σ current weight of rolls still in store
                   − Σ returned weight already re-counted (avoid double count)
                   + Σ approved adjustments
batch_variance_kg  = received_kg − accounted_kg
batch_variance_%   = batch_variance_kg / received_kg × 100
```

- Shown live on every receipt as "Receipt balance".
- When the **last roll of a receipt leaves the store** (`receipt.fully_consumed`), the system runs the final check:
  - |variance %| ≤ tolerance (setting, **default 0.5%**, see §17) → receipt status **Reconciled**.
  - Otherwise → status **Variance — needs explanation**; store manager must enter a reason; production manager/owner approves; alert sent (in-app + email).
- Declared vs measured at receiving is a separate supplier-side difference, reported but not part of internal accountability.

#### Returns from cutting (D18)

- Leftover can be **returned** (cutting creates a Return; store re-weighs and confirms; roll goes back to FABRIC_STORE with new current weight and length) **or kept at cutting** (roll stays at location CUTTING with its remaining weight and is available for the next lay).

#### Stock views

- Stock by fabric type × color × location (store / cutting), in rolls, kg, m.
- Roll history (every movement with weights, people, dates).
- Aging (days in store).

### 6.3 Cutting

A **Cut lot** is one cutting round for one product (fabric type) + one color. It can contain one or more **lays**. Work can span days; each step records its date and time.

```mermaid
stateDiagram-v2
    [*] --> Planned
    Planned --> Spreading: start spreading
    Spreading --> Marked: layers done + marker placed
    Marked --> Cutting: start cutting
    Cutting --> Cut: cutting report submitted
    Cut --> Bundled: bundles created
    Bundled --> InProduction: bundles issued to lines
    InProduction --> Completed: all pieces reached FG / scrapped / B-grade
    Completed --> Closed: reconciliation approved
    Planned --> Cancelled
```

Each transition stores `at` (timestamp), `by` (user) and business date, so "spread on day 1, cut on day 2" is recorded precisely.

#### Lay data

| Field | Example | Notes |
|---|---|---|
| Product / fabric type | Shorts / Short fabric | from master |
| Color code | 1045 | |
| Marker length (m) | 4.20 | |
| Size ratio | S:1 M:2 L:2 XL:1 | from product's size set |
| Number of layers | 50 | |
| Rolls used | R-012 (start 25.3 kg), R-013 (start 24.9 kg), R-014 (start 25.0 kg) | rolls at cutting location only |
| Per roll end weight & length | R-014 end 10.4 kg, 33.5 m | entered after cutting |
| End-bits / waste kg (optional) | 0.8 | if weighed |

#### Cutting report — calculations

```
pieces_per_layer        = Σ ratio                      = 1+2+2+1        = 6
planned_pieces[size]    = layers × ratio[size]         = S 50, M 100, L 100, XL 50
planned_total           = layers × pieces_per_layer    = 300
lay_length_m            = marker_length × layers       = 4.20 × 50      = 210.0 m
fabric_used_kg          = Σ (roll start kg − roll end kg)                = 75.2 − 10.4 = 64.8 kg
consumption_kg_per_pc   = fabric_used_kg / actual_cut_total             = 64.8 / 300  = 0.216 kg
consumption_m_per_pc    = lay_length_m / actual_cut_total               = 210 / 300   = 0.70 m
yield_m_per_kg          = lay_length_m / fabric_used_kg                  = 210 / 64.8  = 3.24 m/kg
remaining_kg            = Σ roll end kg                                  = 10.4 kg
remaining_m             = Σ roll end m                                   = 33.5 m
```

- **Actual cut quantities** per size are entered (default = planned) because they can differ (cutting damage, short last layer). Difference planned vs actual must be explained by cutting defects or a short-layer note.
- **Marked vs achieved consumption**: if the product has a standard consumption (kg/pc) set, the report shows achieved vs standard and the % over-consumption — this is where fabric savings are found.
- **Sanity checks** (warnings, not blocks): yield m/kg far from the fabric type's expected value; layers × marker length greater than total roll length; end weight greater than start weight (block).
- Cutting defects are recorded on the report (§6.11) with size, quantity and disposition.

The printable cutting report contains exactly the factory's format: fabric type, color, length (m), consumption (m/kg and kg/pc), number of layers, total cut pieces, remaining kg, remaining m, ratio — plus per-size table and defects.

### 6.4 Bundling & line distribution

**Bundling** (D15 — numbered, no QR):

- After the cutting report, the system **proposes bundles** per size: `ceil(qty / bundle_size)` bundles; the last bundle may be smaller. Cutting manager can adjust.
- Bundle number format: `<LotNo>-<Size>-<Seq>` e.g. `CL-0012-M-03`; also a short running number per lot (1, 2, 3…) written on the physical bundle ticket.
- Printable **bundle tickets** (A4 sheet of tickets to cut out, or thermal printer later) with lot, product, color, size, qty, bundle no.
- Rule: a bundle contains one lot, one size, one color.

**Distribution** (line manager):

- Line manager sees "Ready for sewing" bundles and assigns them to lines (multi-select bundles → line).
- Line supervisor **confirms receipt** on the tablet (two-party). Disputed counts are flagged immediately.
- Line WIP = pieces received − pieces handed to QC − sewing rejects − downsized out.

### 6.5 Sewing lines, hourly output & operator performance

Two separate data streams, by design:

| Stream | Purpose | Granularity |
|---|---|---|
| **Hourly output** (line + operator) | Performance, targets, efficiency | Per line / operator per hour slot |
| **Bundle handover** to QC | Traceability & reconciliation | Per bundle (lot, size) |

At day end the system cross-checks: Σ line hourly output ≈ Σ pieces handed to QC from that line (difference = line WIP change). Large mismatch → alert to line manager.

#### Daily line setup (supervisor, start of day, < 1 minute)

- Product being sewn, operators present (pre-filled from attendance + yesterday's assignment), operation each operator does, planned working minutes.
- System computes the **hourly target** and **daily target**.

#### Hourly entry (supervisor, at each hour slot)

- Screen opens on the **current hour slot** for **their line** automatically.
- Line output for that slot: pieces completed (the supervisor counts at the start of each hour; see §17 on cumulative vs per-hour).
- Operator grid: each operator's pieces for that hour, numeric keypad, defaults blank, tab-to-next.
- Optional downtime reason (machine breakdown, no input, power cut, meeting) with minutes — this protects operators' and supervisors' performance figures when the cause is not theirs.
- If an hour slot is not filled 15 minutes after it ends → reminder to supervisor; 60 minutes → alert to line manager.

#### Formulas (D21)

```
garment_SAM              = Σ SAM of operations in the active operation bulletin
operator_efficiency_%    = (pieces × operation_SAM) / minutes_worked × 100
line_efficiency_%        = (line_output × garment_SAM) / (operators × minutes_worked) × 100
hourly_target            = (60 × operators × target_efficiency) / garment_SAM
daily_target             = (working_minutes × operators × target_efficiency) / garment_SAM
```

`minutes_worked` excludes recorded downtime that is not the operator's fault (configurable). Target efficiency is configurable per line (default 60%, see §17).

#### Views

- Line board (big screen / TV friendly): hour-by-hour target vs actual, cumulative, efficiency, color coded.
- Operator performance: daily/weekly/monthly efficiency, trend, rank within operation, skill matrix (operations an operator can do, with average efficiency).
- Low-performance flags are **coaching information**, shown to line manager and supervisor only, not public.

### 6.6 Quality control

- QC receives handovers from lines (confirm counts).
- Inspection record per handover/bundle: checked qty, passed qty, defects by type, severity and **disposition**.
- **Rework** → piece goes back to the originating line (rework handover) and returns to QC; counted once (not double-counted as new output).
- Optional **AQL sampling** mode for final audit (AQL 2.5 major / 4.0 minor, ISO 2859 General Level II tables) — designed as a configuration, off by default.
- KPIs: first-pass yield (`passed first time / checked`), DHU (`defects per hundred units = defects / checked × 100`), defect Pareto by type / line / operator (where operator known).

### 6.7 Finishing

- Receives passed pieces from QC (confirm count).
- Records ironed + trimmed pieces (per lot & size), and defects. Default dispositions for finishing defects are restricted by defect type (e.g. **iron burn / shine → Reject only**, as described by the factory).
- Hands over to packing.

### 6.8 Packing

- **Pack (inner)**: N pieces, N = product pack size (default 12, adjustable per product and overridable per lot with permission). Pack composition: **solid size** (12 × M) by default; **assorted** (e.g. 3S 3M 3L 3XL) supported as a pack template (see §17).
- **Bulk pack / carton**: M packs (e.g. 25 packs → 300 pcs, or 400 pcs). Carton number, gross weight (optional), contents listed by lot & size.
- Incomplete packs at lot end ("loose pieces") are allowed and counted explicitly, never hidden.
- Printable carton label and packing list.
- Packed cartons are handed over to the FG store (confirm).

### 6.9 Finished-goods store & dispatch

- **FG receipt**: cartons received from packing (confirm), location in store (optional bin).
- **B-grade stock**: second-quality pieces are kept as a separate stock category (separate packs), never mixed with A-grade.
- **Dispatch note**: customer/destination, cartons and/or loose packs, date, vehicle/driver (optional), price per piece (optional — no invoicing; accounting later).
- Stock: by product × color × size × grade, in pieces, packs, cartons.

### 6.10 Trims & accessories store

Managed by a separate trims store manager.

- **Item master**: code, name_en/am, category (zipper, cord, elastic, thread, label, button, polybag, carton, tape…), unit (pcs, m, cone, box, kg), optional attributes (color code, size/length), reorder level, standard cost.
- **Receipts** (in), **issues** (out — to section, optionally to a cut lot or line), **returns**, **adjustments** (approved, with reason; stock counts).
- **Product trims BOM**: quantity per piece of each trim (e.g. 1 zipper, 0.9 m elastic, 1 cord). Lets the system show **planned vs actual** trims usage per lot and per period.
- Stock ledger with weighted-average cost (see §17), reorder alerts, periodic stock count with variance report.

### 6.11 Defects & disposition

A single `DefectRecord` model serves every stage so reports and reconciliation are uniform.

| Field | Notes |
|---|---|
| stage | CUTTING, SEWING, QC, FINISHING, PACKING, FG |
| cut lot, bundle (optional), line (if sewing), operator (optional) | |
| size, quantity | |
| defect type, severity | from master |
| **disposition** | REWORK, RECUT_DOWNSIZE, B_GRADE, REJECT |
| recovered to size | required for RECUT_DOWNSIZE (e.g. XL → M); must be a smaller size in the same size set |
| responsible stage (optional) | where the defect originated (QC may find a cutting defect) |
| notes, photo (optional) | photos from tablet camera are very useful for disputes |

Disposition effects on piece flow:

| Disposition | Effect | Counts in reconciliation as |
|---|---|---|
| **Rework** | Piece returns to an earlier step (e.g. line), comes back later | No loss (loops) — tracked as "in rework" WIP |
| **Recut / downsize** | Piece leaves original size, re-enters as smaller size (at sewing or cutting step as configured) | Size transfer: −1 original size, +1 new size; total unchanged |
| **B-grade** | Piece leaves A-grade flow → B-grade stock | B-grade output |
| **Reject** | Piece scrapped | Scrap loss |

Approval: B-grade and Reject above a configurable quantity per record need the section manager's approval.

### 6.12 Reconciliation

Two independent reconciliations, both automatic, both blocking the **closing** of their document.

#### A. Fabric reconciliation

1. **Per receipt batch** — see §6.2 batch-level weight check.
2. **Per cut lot**:

```
fabric_issued_to_lot_kg = Σ start weight of rolls used in the lot's lays
fabric_used_kg          = fabric_issued_to_lot_kg − Σ end weight of those rolls
fabric_in_pieces_kg     = actual_cut_total × standard_consumption_kg   (if standard set)
cutting_loss_kg         = fabric_used_kg − fabric_in_pieces_kg         (informational)
```

3. **Cutting location balance** — at any time: rolls at cutting (kg) = issued − returned − used. Any negative or unexplained value blocks new lays from that roll.

#### B. Piece reconciliation (per cut lot)

The factory's rule — *total cut pieces minus all damages at each step equals total finished and packed; nothing may disappear* — formalised:

```
Cut_total = Packed_A
          + B_grade
          + Rejected (cutting + sewing + QC + finishing + packing)
          + WIP (cutting + bundles-not-issued + lines + rework + QC + finishing + packing loose)
```

Recut/downsize only moves pieces between sizes, so it does not change totals. Per size:

```
Cut[s] + Downsized_in[s] − Downsized_out[s] = Packed_A[s] + B_grade[s] + Rejected[s] + WIP[s]
```

**Unexplained variance** = left side − right side. It must be **0** to close the lot.

Worked example (lot CL-0012, 300 pcs):

| Stage | Event | Effect |
|---|---|---|
| Cutting | 2 pcs L damaged → Reject | Rejected 2 |
| Sewing | 4 pcs rework (repaired) | 0 (loop) |
| Sewing | 1 pc XL hole near edge → downsize to M | XL −1, M +1 |
| Sewing | 1 pc → Reject | Rejected 3 |
| QC | 3 rework, 2 B-grade | B-grade 2 |
| Finishing | 2 iron burn → Reject | Rejected 5 |
| Packing | 293 packed A-grade | Packed 293 |

`300 = 293 + 2 + 5 + 0 (WIP)` ✔ → lot can be closed. Cut-to-pack ratio = 293 / 300 = **97.7%**.

Close process: production manager reviews the reconciliation screen (stage-by-stage waterfall), approves → lot **Closed** (read-only forever). If variance ≠ 0 the screen shows exactly which stage's input ≠ output (because every handover is confirmed by both sides, the gap is localized to one handover or one stage).

A nightly job recomputes open-lot reconciliations and alerts on stage-level inconsistencies (e.g. QC passed more than it received).

### 6.13 Costing

Cost per cut lot and per piece (accounting later, D27):

```
fabric_cost   = fabric_used_kg × fabric unit cost (from the receipt of each roll)
trims_cost    = Σ trims issued to the lot × weighted-average cost
                (or BOM × pieces when trims are not issued per lot)
labour_cost   = Σ (SAM minutes produced for the lot) × cost per minute
                cost per minute = (sewing payroll cost of the month) / (paid sewing minutes)
overhead      = configurable rate per piece or % of labour
lot_cost      = fabric + trims + labour + overhead
cost_per_good_piece = lot_cost / (Packed_A)   — losses are absorbed by good pieces
```

Reports: cost per lot, per product per month, cost of defects (rejected pieces × cost per piece at that stage), fabric over-consumption cost.

### 6.14 HR: employees & contracts

| Area | Details |
|---|---|
| Employee | employee no, full name (EN + AM), sex, date of birth, phone, address, emergency contact, photo, national ID (fayda) no, TIN, bank account, department/section, position, line (for operators), hire date, status (active, on leave, terminated) |
| Employment type | **Permanent**, **Fixed-term contract**, **Probation** |
| Contract | type, start, end (for fixed-term), salary, allowances, document scan |
| Probation | 60 working days by default (Proclamation 1156/2019), configurable; alert before end |
| Alerts | Contract ending in 30 / 14 / 7 days (configurable) → HR + section manager, in-app + email |
| History | Every change to position, salary, line, contract is a dated history record (never overwrite) |
| Termination | date, reason, final settlement hook into payroll |
| Documents | ID copies, contracts, certificates (file storage, access restricted to HR) |

### 6.15 Attendance

- **Work calendar**: weekly rest day(s), working hours per day, shift (one shift now, configurable, D29), public holidays list per Ethiopian year (admin enters each year, including moveable religious holidays).
- **Daily attendance status per employee**: Present, Absent, Late (with minutes), Half-day, Special permission, Annual leave, Sick leave, Maternity leave, Other leave (marriage, mourning, paternity…), Holiday, Rest day.
- **Capture now**: HR / supervisor marks attendance on a fast grid (default "Present" for all, tap exceptions). Leave statuses are filled automatically from approved leave requests.
- **Biometric later** (D25): `attendance_punches` table + device import adapter interface (`IAttendanceSource`). Daily status is then *derived* from punches; manual marking remains for exceptions. No changes to payroll or reports needed.
- **Overtime**: recorded per employee per day with type (normal day / night / rest day / public holiday) for payroll rates.
- Attendance becomes locked when the payroll month is approved.

### 6.16 Leave

Leave rules are a **configurable policy engine** seeded with Ethiopian defaults (verify each against the official gazette text before go-live — see §17):

| Leave type | Default rule (Proclamation 1156/2019) |
|---|---|
| **Annual leave** | 16 working days after the first year of service; +1 working day for every additional 2 years of service (sources conflict between "every year" and "every 2 years" — confirm). Can be taken in **non-consecutive parts** (as the factory requires). Accrual and balance tracked per employee; carry-over limit configurable |
| **Maternity** | 120 working days fully paid: 30 days before expected delivery + 90 days after; plus paid pre-natal medical examination leave |
| **Sick leave** | Up to 6 months in 12 months: 1st month 100% pay, next 2 months 50%, next 3 months unpaid; requires medical certificate |
| **Special leave** | Marriage (3 days paid), mourning (3 days paid), paternity (3 days paid), others as policy |
| **Special permission** | Short permission (hours/day), paid or unpaid per type |

Flow: employee/supervisor requests → section manager approves → HR approves (configurable chain) → attendance auto-filled. Balance cannot go negative without HR override (audited).

### 6.17 Payroll

Monthly payroll (D24):

```
gross_pay      = basic salary (prorated for joiners/leavers and unpaid absence)
               + allowances (taxable / non-taxable flags per component)
               + overtime pay
overtime_pay   = hourly_rate × hours × multiplier
                 multipliers (Art. 68 defaults): 1.5 normal day (06:00–22:00), 1.75 night (22:00–06:00),
                 2.0 weekly rest day, 2.5 public holiday            — configurable
hourly_rate    = monthly basic / standard monthly hours (configurable; e.g. 208)
taxable_income = gross − non-taxable allowances
income_tax     = progressive tax table (effective-dated table; brackets were amended — load the current official table)
pension_emp    = 7% of basic salary (employee)
pension_er     = 11% of basic salary (employer cost, not deducted)
deductions     = income_tax + pension_emp + loan/advance installments + other approved deductions
net_pay        = gross − deductions
```

- **Pay components** are data, not code: earnings and deductions with formulas/flags, so rule changes don't require a release.
- **Tax tables and pension rates are effective-dated**: historical payslips always recalculate the same.
- Payroll run states: Draft → Calculated → Reviewed → Approved → Paid (locked). Recalculation only in Draft/Calculated.
- Outputs: payslips (EN/AM, PDF), bank transfer list, monthly tax & pension declaration summaries, payroll cost by section (feeds costing).
- Final settlement for terminated employees (unused leave payout, severance per law — rules configurable).

### 6.18 Dashboards & reports

| Audience | Key views |
|---|---|
| Owner / GM | Today: cut, sewn, packed, dispatched; WIP by stage; cut-to-pack ratio; line efficiency; open reconciliation issues; fabric & trims stock value; attendance %; contract expiries |
| Fabric store | Stock by type/color/location, receipt balances, roll history, aging |
| Cutting | Lots by status, consumption achieved vs standard, cutting defects, remaining fabric at cutting |
| Production manager | Line boards, hourly target vs actual heatmap, WIP per line, handover disputes, defect Pareto |
| QC | DHU, first-pass yield, defects by type/line/operator |
| HR | Headcount, attendance, absenteeism, leave balances, contracts expiring, probation ending |
| Payroll | Run summary, cost by section, overtime trend |

All reports: filter by date range (Ethiopian or Gregorian), export to **Excel** and **PDF**, print-friendly. Heavy reports run on read-optimized SQL views/materialized views refreshed by jobs.

### 6.19 Notifications & alerts

Channels: **in-app** (bell + list, real-time via Server-Sent Events) and **email** (D28). Each alert type has configurable recipients (by role) and channels.

| Alert | Trigger | Default recipients |
|---|---|---|
| Receipt weight variance | Receipt fully consumed with variance > tolerance | Fabric store mgr, production mgr, owner |
| Handover dispute | Receiver's count ≠ sender's count | Both section managers |
| Lot reconciliation mismatch | Nightly check or close attempt | Production mgr |
| Hour slot missing | Slot not entered 15/60 min after end | Supervisor / line mgr |
| Line below target | Efficiency below threshold for 2 consecutive hours | Line mgr |
| Trims below reorder level | Stock ≤ reorder | Trims store mgr |
| Contract ending | 30/14/7 days before end | HR, section mgr |
| Probation ending | 10 days before | HR |
| Correction request | New request awaiting approval | Approver |
| Payroll ready for approval | Run calculated | Owner/GM |

---

## 7. Cross-cutting rules

### 7.1 Record lifecycle & the 30-minute edit window (D23)

Applies to every transactional record (receipts, issues, cutting reports, hourly outputs, defects, handovers, attendance, etc.).

```mermaid
stateDiagram-v2
    [*] --> Draft: created
    Draft --> Submitted: submit
    Submitted --> Submitted: author edits (within 30 min)
    Submitted --> Locked: 30 min passed (or confirmed by receiver)
    Locked --> CorrectionRequested: request correction + reason
    CorrectionRequested --> Locked: rejected
    CorrectionRequested --> Corrected: approved → new version applied
    Corrected --> Locked
```

Rules:

- `editable_until = submitted_at + edit_window` (setting, 30 min). Checked **on the server**, never only in the UI.
- Within the window, only the **author** can edit. Each edit is still audited (before/after).
- A record also locks early when a downstream action depends on it (e.g. the receiver confirmed a handover, or a lot was closed).
- After lock: **correction request** = proposed new values + mandatory reason. Approver = configured per section (default: section manager approves supervisors; GM/owner approves managers — see §17).
- On approval the system creates a new version and, for stock-affecting records, posts **reversal + new movements** (the ledger is never edited). The original remains visible with its history.

### 7.2 Immutable ledgers

Fabric, trims, piece-WIP and FG stock are all **movement ledgers**: append-only rows `(item, location, qty_in, qty_out, kg, m, doc_type, doc_id, at, by)`. Balances = sum of movements (with cached balance tables updated in the same transaction for speed, rebuildable from the ledger at any time). Database constraints + row locks prevent negative stock.

### 7.3 Two-party handovers

Every movement between sections has a **sender** and a **receiver** confirmation. Counts submitted by the sender are shown to the receiver, who confirms or enters a different count (dispute). This removes month-end blame between departments — every gap is visible on the day it happens and attributed to the exact handover.

### 7.4 Numbers and units

- No floating point anywhere: PostgreSQL `NUMERIC`, Prisma `Decimal`, `decimal.js` in calculations.
- kg: `NUMERIC(12,3)`; m: `NUMERIC(12,2)`; money: `NUMERIC(14,2)`; SAM: `NUMERIC(8,4)`; percentages computed, not stored (except snapshots).
- Rounding rules defined once in `packages/shared/calc` (half-up for money, display rounding for kg 2 dp).

### 7.5 Dates, time and calendar (D2)

- Timestamps stored as `timestamptz` (UTC). Business dates as `date` in factory timezone **Africa/Addis_Ababa**.
- Ethiopian ↔ Gregorian conversion in `packages/shared/calendar` (well-tested, including Pagume and leap years), used by both web and API.
- Date pickers support both calendars; user preference stored on profile; reports can print both.
- Ethiopian 12-hour local time display (e.g. "2:00 ቀን") optional per user — hour slots always stored in standard 24h.

### 7.6 Internationalisation (D3)

- UI strings via `next-intl`, message files `en.json` / `am.json`; no hard-coded text.
- Master data has `name_en` / `name_am`; fallback to English if Amharic missing.
- Font: Noto Sans Ethiopic + Inter; tested for Ethiopic rendering in PDFs (payslips, reports).
- Numbers always in Western digits (clarity on the floor).

### 7.7 Document numbering

Human-readable numbers per document type and year: `FR-2026-00015` (fabric receipt), `FI-…` (issue), `CL-…` (cut lot), `HO-…` (handover), `CT-…` (carton), `DN-…` (dispatch), `PR-…` (payroll). Generated by a DB sequence table inside the same transaction (gap-free where required). Year basis configurable (Gregorian or Ethiopian fiscal year).

### 7.8 Audit log

- Every create/update/approve/reject/login/permission change is written to `audit_logs` **in the same transaction**: actor, action, entity, entity id, before/after JSON diff, IP, user agent, timestamp.
- Append-only: the application DB role has no UPDATE/DELETE on `audit_logs`.
- Viewable per record ("History" tab) and globally by admin/owner.

### 7.9 Deletion policy

- Transactions: never deleted; cancelled (with reason) or reversed.
- Master data: deactivated.
- Drafts: may be deleted by their author.

### 7.10 Reliability of floor entry (fully online, D4)

Because there is no offline mode:

- Forms autosave drafts locally (browser storage) every few seconds, so a connection drop never loses typed numbers.
- Every submit carries an **idempotency key**; retrying after a timeout never creates duplicates.
- Clear connection indicator on every screen; submit button disabled with message when offline.
- Infrastructure recommendation: reliable factory Wi-Fi covering the floor + a 4G backup router + UPS for the router.

---

## 8. Roles and permissions

RBAC with fine-grained permissions (`module.resource.action`, e.g. `fabric.issue.create`, `cutting.report.approve`) grouped into roles, plus **data scopes** (e.g. supervisor → own line only). A user can hold several roles.

| Role | Main permissions | Data scope |
|---|---|---|
| Owner / GM | View everything, approve corrections of managers, close lots, approve payroll | All |
| System admin | Users, roles, settings, master data | All (no payroll amounts unless granted) |
| Fabric store manager | Receipts, issues, returns confirm, fabric adjustments (request) | Fabric store |
| Trims store manager | Trims receipts, issues, returns, stock counts | Trims store |
| Cutting manager | Cut lots, lays, cutting reports, bundles, cutting defects, confirm fabric issues | Cutting |
| Production (line) manager | Distribute bundles, view all lines, approve supervisor corrections, line targets, lot reconciliation review | All lines |
| Line supervisor | Daily setup, hourly output, operator output, sewing defects, handovers to QC | Own line |
| QC manager / inspector | Inspections, QC defects, dispositions | QC |
| Finishing manager | Finishing receipts, output, defects | Finishing |
| Packing manager | Packs, cartons, packing defects | Packing |
| FG store keeper | FG receipts, dispatch notes | FG store |
| HR manager | Employees, contracts, attendance, leave approval, HR reports | All employees |
| HR officer | Attendance entry, employee data entry | All employees (no salary) |
| Payroll officer | Payroll runs, components, payslips | Payroll |
| Costing / finance | Cost rates, costing reports | Read-only production |
| Viewer | Read-only dashboards | Configurable |

Salary data is visible only to Owner/GM, HR manager and payroll officer.

---

## 9. Technical architecture

### 9.1 System context

```mermaid
flowchart LR
    U1[Office users<br/>desktop/laptop] -->|HTTPS| NGINX
    U2[Floor users<br/>tablets/phones] -->|HTTPS| NGINX
    subgraph VPS[VPS - Ubuntu LTS]
        NGINX[Nginx<br/>TLS, gzip, rate limit] -->|/| WEB[Next.js web<br/>PM2]
        NGINX -->|/api| API[NestJS API<br/>PM2 cluster x2]
        WEB -->|server-side fetch| API
        API --> PG[(PostgreSQL 17)]
        API --> FS[/File storage<br/>/var/lib/erp/files/]
        JOBS[Job worker<br/>pg-boss, PM2] --> PG
    end
    API -->|SMTP| MAIL[Email provider]
    JOBS -->|SMTP| MAIL
    PG -->|nightly dump + WAL| BK[(Off-site backup<br/>object storage)]
```

### 9.2 Technology choices

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** everywhere (strict mode) | One language for web, API, shared logic |
| Frontend | **Next.js** (App Router, React Server Components where useful) | Decided (D6) |
| UI kit | **Ant Design** v6 + `@ant-design/charts` | Decided (D6); strong tables, forms, date pickers, RTL/locale support. v6 per [ADR 0001](adr/0001-ant-design-v6.md) |
| Data fetching | **TanStack Query** | Caching, retries, optimistic UI on the floor |
| Forms & validation | AntD Form + **Zod** schemas shared with API | Same validation in browser and server |
| Backend | **NestJS** | Decided (D7) — modules, DI, guards, interceptors |
| ORM | **Prisma** | Decided (D8); raw SQL (`$queryRaw`) for heavy reports and row locks |
| Database | **PostgreSQL 17** | Decided (D8); transactions, constraints, partitioning, materialized views |
| Background jobs | **pg-boss** (queue inside PostgreSQL) | No extra server (no Redis) — simpler for PM2 deployment and a solo developer |
| Real-time | Server-Sent Events + PostgreSQL `LISTEN/NOTIFY` | Works across PM2 cluster instances, no Redis |
| Email | Nodemailer via SMTP provider | |
| PDF | Server-side HTML → PDF (Playwright/Chromium) with Ethiopic fonts | Payslips, reports, labels look identical to screen |
| Excel | ExcelJS | Exports |
| Logging | **pino** (JSON), pm2-logrotate | |
| Errors | Sentry (self-hosted or cloud, optional) | |
| Monorepo | **pnpm workspaces + Turborepo** | Decided (D9) |
| Process manager | **PM2** | Decided (D10) |

### 9.3 Backend internal structure (per module)

```
modules/cutting/
  cutting.module.ts
  api/            controllers + DTOs (Zod) — HTTP only
  application/    use-case services (CreateLay, SubmitCuttingReport…) — transactions live here
  domain/         pure logic: calculations, state machines, invariants (no Prisma, no Nest)
  infra/          Prisma repositories, queries
  events/         event definitions & handlers
  cutting.spec.ts
```

Rules:

1. **Domain logic is pure TypeScript** with no framework imports → fully unit-testable (consumption, ratios, reconciliation, efficiency, leave, payroll).
2. One **use case = one DB transaction** (`prisma.$transaction`), including audit log and ledger rows.
3. Modules never read other modules' tables directly; they call the other module's exported service or react to events.
4. Cross-module side effects (notifications, reconciliation refresh) go through events handled **after commit** (outbox table processed by pg-boss) so a failed email never rolls back a stock movement.
5. Global guards: authentication, permission check, data-scope check. Global interceptors: idempotency, audit context, request logging.
6. Optimistic concurrency: `version` column on editable records; stale updates rejected with a clear message.

### 9.4 Frontend structure

- Route groups per role area: `(store)`, `(cutting)`, `(production)`, `(qc)`, `(hr)`, `(admin)`, `(reports)`.
- Two layouts: **desktop** (sidebar, dense tables) and **floor** (big buttons, one task per screen, numeric keypad, current hour/line pre-selected). The floor layout is chosen automatically for supervisor roles and on small screens.
- Generated API client from OpenAPI → typed calls; shared Zod schemas from `packages/shared`.
- Permission-aware UI (hide what the user can't do), but server is always the authority.

### 9.5 Performance targets

| Metric | Target |
|---|---|
| API p95 latency (normal endpoints) | < 300 ms |
| Floor form submit round-trip | < 1 s |
| Dashboard load | < 2 s |
| Report export (1 month) | < 10 s (background job if larger) |
| Concurrent users | 100+ on a 4 vCPU / 8 GB VPS |

---

## 10. Data model

### 10.1 Core conventions

- Primary keys: **UUID v7** (time-ordered, index-friendly) + human document number where relevant.
- Every table: `created_at`, `created_by`, `updated_at`, `updated_by`; transactional tables also `status`, `submitted_at`, `editable_until`, `locked_at`, `version`.
- Foreign keys everywhere, `ON DELETE RESTRICT`.
- CHECK constraints for non-negative quantities and valid state transitions where possible.
- Indexes on all FKs, on `(business_date)`, on document numbers, and composite indexes for the main report filters.
- Large, fast-growing tables (`operator_hourly_outputs`, `attendance_days`, `audit_logs`, ledgers) designed for **monthly partitioning** when they grow (not needed on day one).

### 10.2 Production core (ER)

```mermaid
erDiagram
    SUPPLIER ||--o{ FABRIC_RECEIPT : supplies
    FABRIC_RECEIPT ||--o{ FABRIC_ROLL : contains
    FABRIC_TYPE ||--o{ FABRIC_ROLL : "type of"
    COLOR ||--o{ FABRIC_ROLL : "color of"
    FABRIC_TYPE }o--|| PRODUCT : "makes"
    FABRIC_ROLL ||--o{ FABRIC_MOVEMENT : "ledger"
    FABRIC_ISSUE ||--o{ FABRIC_MOVEMENT : posts
    FABRIC_RETURN ||--o{ FABRIC_MOVEMENT : posts

    PRODUCT ||--o{ CUT_LOT : "cut as"
    CUT_LOT ||--o{ LAY : has
    LAY ||--o{ LAY_ROLL : uses
    FABRIC_ROLL ||--o{ LAY_ROLL : "used in"
    LAY ||--o{ LAY_SIZE_RATIO : ratio
    CUT_LOT ||--|| CUTTING_REPORT : reports
    CUT_LOT ||--o{ CUT_QUANTITY : "per size"
    CUT_LOT ||--o{ BUNDLE : "split into"
    BUNDLE ||--o{ HANDOVER_LINE : moves
    HANDOVER ||--o{ HANDOVER_LINE : contains
    LINE ||--o{ LINE_HOURLY_OUTPUT : records
    LINE ||--o{ OPERATOR_HOURLY_OUTPUT : records
    EMPLOYEE ||--o{ OPERATOR_HOURLY_OUTPUT : "produced by"
    OPERATION ||--o{ OPERATOR_HOURLY_OUTPUT : "for"
    CUT_LOT ||--o{ DEFECT_RECORD : has
    DEFECT_TYPE ||--o{ DEFECT_RECORD : classifies
    CUT_LOT ||--o{ PACK_CONTENT : "packed from"
    PACK ||--o{ PACK_CONTENT : contains
    CARTON ||--o{ PACK : holds
    CARTON ||--o{ FG_MOVEMENT : ledger
    DISPATCH_NOTE ||--o{ FG_MOVEMENT : posts
    CUT_LOT ||--|| LOT_RECONCILIATION : reconciled
    FABRIC_RECEIPT ||--|| RECEIPT_RECONCILIATION : reconciled
```

### 10.3 Key tables (fields abbreviated)

**fabric_receipts**: id, receipt_no, supplier_id, receipt_date, reference_no, declared_rolls, declared_kg, declared_m, currency, status, reconciliation_status, notes
**fabric_rolls**: id, receipt_id, roll_no, fabric_type_id, color_id, uom (KG|M), received_kg, received_m, unit_cost, current_location (STORE|CUTTING|TRANSIT|CONSUMED|ADJUSTED), current_kg, current_m · UNIQUE(receipt_id, roll_no)
**fabric_movements** (append-only): id, roll_id, type (RECEIPT|ISSUE|RETURN|LAY_CONSUME|ADJUST|REVERSAL), from_location, to_location, kg, m, doc_type, doc_id, business_date, at, by
**fabric_issues** / **fabric_returns**: id, doc_no, date, issued_by, received_by, confirmed_at, status; lines: roll_id, kg, m
**cut_lots**: id, lot_no, product_id, color_id, status, planned_at, spreading_started_at, marked_at, cutting_started_at, cut_at, closed_at, standard_consumption_kg
**lays**: id, cut_lot_id, lay_no, marker_length_m, layers, end_bits_kg
**lay_size_ratios**: lay_id, size_id, ratio
**lay_rolls**: lay_id, roll_id, start_kg, end_kg, start_m, end_m, leftover_action (RETURN|KEEP)
**cut_quantities**: cut_lot_id, size_id, planned_qty, actual_qty
**bundles**: id, cut_lot_id, size_id, bundle_no, seq, qty, current_stage, current_line_id
**handovers**: id, doc_no, from_stage, to_stage, from_line_id, to_line_id, sent_by, sent_at, received_by, received_at, status (SENT|CONFIRMED|DISPUTED|RESOLVED)
**handover_lines**: handover_id, cut_lot_id, bundle_id, size_id, qty_sent, qty_received
**line_daily_plans**: line_id, business_date, product_id, operators_count, working_minutes, target_efficiency, garment_sam_snapshot
**line_hourly_outputs**: line_id, business_date, hour_slot, output_qty, downtime_minutes, downtime_reason · UNIQUE(line_id, business_date, hour_slot)
**operator_hourly_outputs**: line_id, employee_id, operation_id, business_date, hour_slot, qty, sam_snapshot · UNIQUE(employee_id, operation_id, business_date, hour_slot)
**defect_records**: id, stage, cut_lot_id, bundle_id, line_id, employee_id, size_id, qty, defect_type_id, severity, disposition, recovered_size_id, responsible_stage, photo_file_id, approved_by
**packs**: id, pack_no, product_id, color_id, grade (A|B), pieces, template (SOLID|ASSORTED), carton_id
**pack_contents**: pack_id, cut_lot_id, size_id, qty
**cartons**: id, carton_no, packs_count, pieces, gross_kg, status, location
**fg_movements** (append-only), **dispatch_notes**, **dispatch_lines**
**lot_reconciliations**: cut_lot_id, computed_at, cut_total, packed_a, b_grade, rejected, wip, variance, status, approved_by, snapshot_json
**trim_items**, **trim_movements** (append-only), **trim_receipts/issues/returns**, **product_trim_bom**

### 10.4 HR & payroll tables

**employees**, **employee_history**, **contracts**, **departments**, **positions**, **employee_documents**
**shifts**, **work_calendars**, **holidays**, **attendance_days** (employee_id, date, status, late_min, ot_minutes_by_type, source MANUAL|DEVICE), **attendance_punches** (future)
**leave_types**, **leave_policies** (effective-dated rules), **leave_balances**, **leave_requests** (+ approvals)
**pay_components**, **employee_pay_components**, **tax_tables** (effective-dated brackets), **pension_rates** (effective-dated), **payroll_runs**, **payslips**, **payslip_lines**, **loans_advances**

### 10.5 Platform tables

**users** (linked optionally to employee), **roles**, **permissions**, **role_permissions**, **user_roles**, **user_scopes**, **sessions**
**audit_logs** (append-only), **correction_requests**, **approvals**, **notifications**, **notification_rules**, **outbox_events**, **doc_sequences**, **settings**, **files**, **idempotency_keys**

---

## 11. API design

- REST + JSON under `/api/v1`, documented with OpenAPI (`@nestjs/swagger`); typed client generated for the web app.
- Resource-oriented, with explicit **command endpoints** for state transitions (clearer and safer than generic PATCH):

```
POST   /api/v1/fabric/receipts                     create draft receipt
POST   /api/v1/fabric/receipts/:id/rolls:bulk      add/replace rolls (grid)
POST   /api/v1/fabric/receipts/:id/submit
POST   /api/v1/fabric/issues                       issue rolls to cutting
POST   /api/v1/fabric/issues/:id/confirm           cutting confirms
GET    /api/v1/fabric/stock?fabricTypeId=&colorId=&location=
POST   /api/v1/cutting/lots
POST   /api/v1/cutting/lots/:id/lays
POST   /api/v1/cutting/lots/:id/transition         { to: "MARKED" }
POST   /api/v1/cutting/lots/:id/report             cutting report
POST   /api/v1/cutting/lots/:id/bundles:generate
POST   /api/v1/production/line-issues              bundles → line
PUT    /api/v1/production/lines/:lineId/hourly/:date/:slot
POST   /api/v1/handovers   /:id/confirm   /:id/dispute
POST   /api/v1/defects
GET    /api/v1/reconciliation/lots/:id
POST   /api/v1/reconciliation/lots/:id/close
POST   /api/v1/corrections                         request correction
POST   /api/v1/corrections/:id/approve | /reject
...
```

- Conventions: `Idempotency-Key` header on all POST/PUT; `If-Match`/`version` for updates; cursor pagination for large lists; consistent error body `{ code, message, messageAm, details }`.
- Auth: httpOnly, Secure, SameSite=Lax session cookie; Next.js and API served on the same domain (`/api` via Nginx) so no CORS.

---

## 12. Repository structure

```
garment-erp/
├─ apps/
│  ├─ web/                    Next.js (App Router, Ant Design)
│  │  ├─ app/[locale]/(store)/…  (cutting)/…  (production)/…  (hr)/…  (admin)/…
│  │  ├─ components/          shared UI (EthiopianDatePicker, NumericPad, StatusTag…)
│  │  ├─ messages/en.json, am.json
│  │  └─ lib/api/             generated client
│  ├─ api/                    NestJS
│  │  ├─ src/modules/         identity, master-data, fabric, cutting, bundling, sewing,
│  │  │                       qc, finishing, packing, fg, defects, reconciliation, trims,
│  │  │                       costing, hr, attendance, leave, payroll, reports,
│  │  │                       notifications, audit, corrections, files
│  │  ├─ src/common/          guards, interceptors, filters, prisma service, outbox
│  │  └─ prisma/schema.prisma, migrations/, seed.ts
│  └─ worker/                 pg-boss jobs (alerts, reconciliation, reports, emails)
├─ packages/
│  ├─ shared/                 Zod schemas, enums, types, permissions list
│  ├─ calc/                   pure calculation engine (cutting, efficiency, reconciliation,
│  │                          leave accrual, payroll, tax) — 100% unit tested
│  ├─ calendar/               Ethiopian ↔ Gregorian conversion + formatting
│  └─ config/                 eslint, tsconfig, prettier
├─ docs/
│  ├─ ARCHITECTURE.md         (this file)
│  ├─ adr/                    architecture decision records (one file per decision change)
│  └─ runbooks/               deploy, backup/restore, incident
├─ ecosystem.config.js        PM2 apps: web, api (cluster), worker
├─ turbo.json, pnpm-workspace.yaml
└─ .github/workflows/ci.yml
```

---

## 13. Security

Password-only login (D30), hardened around it:

| Area | Control |
|---|---|
| Passwords | Argon2id hashing; minimum 10 characters; block common passwords; admin-forced reset on first login |
| Brute force | Account lock after 5 failed attempts for 15 min; IP rate limiting at Nginx and API |
| Sessions | Server-side sessions in DB (revocable), httpOnly + Secure cookies, 8-hour absolute lifetime, idle timeout 30 min on shared floor tablets, "log out all devices" |
| Authorization | Permission guard on every endpoint + data-scope guard; deny by default; tests for each role |
| Input | Zod validation on every request; Prisma parameterized queries; output encoding by React |
| Transport | HTTPS only (Let's Encrypt via Certbot), HSTS, secure headers (CSP, X-Frame-Options) |
| Server | Ubuntu LTS, SSH keys only, no root login, UFW (80/443/SSH only), fail2ban, unattended security upgrades, PostgreSQL listening on localhost only |
| Secrets | `.env` on server with 600 permissions, never in git |
| Data | Salary & personal data restricted by role; employee documents served only via authorized API (no public URLs) |
| Audit | All logins, failed logins, permission changes, corrections, exports of personal data logged |
| Recommendation (not decided) | Add optional 2FA for Owner and payroll roles later — the session design already allows it without rework |

---

## 14. Deployment & operations

### 14.1 Server

- VPS: 4 vCPU, 8 GB RAM, 160 GB SSD (start), Ubuntu 24.04 LTS, close to Ethiopia for latency (e.g. a European or Middle-East / East-Africa region).
- Installed on host: Node.js LTS, pnpm, PM2, PostgreSQL 17, Nginx, Certbot, Chromium (for PDF).
- PM2 `ecosystem.config.js`: `web` (1–2 instances), `api` (cluster, 2 instances), `worker` (1 instance); `pm2 startup` + `pm2 save` so apps restart on reboot; `pm2-logrotate`.

### 14.2 Environments

| Env | Where | Purpose |
|---|---|---|
| Local | Developer PC (PostgreSQL installed locally) | Development |
| Staging | Separate small VPS (or separate DB + ports on same VPS) | Test releases with a copy of anonymized data |
| Production | Main VPS | Live |

### 14.3 CI/CD

- GitHub Actions on every push: install → lint → typecheck → unit tests → integration tests (PostgreSQL service) → build.
- Deploy (manual approval for production): SSH → `git pull` tag → `pnpm install --frozen-lockfile` → `prisma migrate deploy` → `turbo build` → `pm2 reload ecosystem.config.js` (zero-downtime reload).
- Database migrations are forward-only and backward-compatible for one release (expand → migrate → contract).

### 14.4 Backups & recovery

- **Continuous WAL archiving + nightly base backup** (pgBackRest) to off-site object storage, encrypted. Point-in-time recovery.
- Additionally nightly `pg_dump` kept 30 days.
- Files directory synced nightly off-site.
- **Monthly restore test** on staging (documented in runbook). A backup that was never restored is not a backup.
- Targets: RPO ≤ 5 minutes, RTO ≤ 2 hours.

### 14.5 Monitoring

- Uptime monitor (e.g. Uptime Kuma or a hosted pinger) on `/api/health` → email alert.
- PM2 metrics, disk/CPU/RAM alerts, PostgreSQL slow-query log (`log_min_duration_statement = 500ms`).
- Sentry (optional) for frontend and backend errors.

---

## 15. Testing strategy

| Layer | What | Tooling |
|---|---|---|
| Calculation engine (`packages/calc`) | Every formula: ratios, consumption, yields, efficiency, targets, reconciliation, leave accrual, overtime, tax, pension. Edge cases (zero layers, downsize chains, partial packs, leap year in Ethiopian calendar). **100% coverage required** | Vitest + property-based tests (fast-check) |
| Domain/state machines | Allowed/forbidden transitions, edit window, correction flow | Vitest |
| Integration | Use cases against a real PostgreSQL: stock can't go negative, ledger/balance consistency, concurrent issues of the same roll, idempotency | Jest/Vitest + test DB |
| API / permissions | Each role can/can't access each endpoint & scope | Supertest |
| E2E | Golden path: receive → issue → cut → bundle → sew → QC → finish → pack → FG → dispatch → reconcile & close; HR: hire → attendance → leave → payroll | Playwright |
| Reconciliation simulation | Generate random realistic lots with defects/rework/downsize; assert variance = 0 always | Property tests |
| UAT | Each section manager runs their real paper process in parallel with the system for 2–4 weeks before paper is retired | Checklists |

---

## 16. Delivery roadmap (solo developer)

Each phase ends with something usable in the factory. Run paper and system **in parallel** for each phase until the numbers match.

| Phase | Content | Done when |
|---|---|---|
| **0. Foundation** | Monorepo, CI, server setup, auth, users/roles/permissions, audit log, settings, i18n (EN/AM), Ethiopian calendar, document numbering, corrections framework, master data (products, fabric types, colors, sizes, lines, defect types), minimal employee list | Admin can configure the factory; users log in in Amharic |
| **1. Fabric store** | Receipts, rolls grid, issues (two-party), returns, stock, roll history, batch reconciliation | Store runs fully in the system |
| **2. Cutting** | Cut lots, lays, states over days, cutting report (all formulas), cutting defects, bundles, bundle tickets | Cutting report printed from the system matches paper |
| **3. Sewing** | Distribution to lines, daily setup, hourly line output, operator output, operation bulletins & SAM, efficiency, line board | Supervisors enter every hour on tablets |
| **4. QC → finishing → packing** | Handovers, inspections, defects & dispositions (rework, downsize, B-grade, reject), packs, cartons | Every piece movement is in the system |
| **5. Reconciliation + FG** | Lot reconciliation & close, FG store, dispatch, cut-to-pack KPI | First lot closed with zero variance |
| **6. Trims store** | Items, receipts, issues, returns, BOM, reorder alerts | Trims store runs in the system |
| **7. HR** | Employees full profile, contracts & alerts, attendance, leave policies & requests | HR stops using paper/Excel |
| **8. Payroll** | Components, tax & pension tables, runs, payslips, bank list | Two months of payroll match the existing payroll exactly |
| **9. Costing + dashboards** | Cost per lot/piece, owner dashboard, all reports & exports | Owner uses dashboard daily |
| **10. Hardening** | Performance, partitioning if needed, biometric import adapter, optional 2FA | — |

Trims (6) can move earlier if the store manager is ready; HR (7) can run in parallel with production phases if staff time allows.

---

## 17. Open questions & defaults I chose

These are assumptions I had to make while designing. **Each needs your confirmation**; the design supports changing them, but the defaults go into the first build.

| # | Question | Default in this design |
|---|---|---|
| Q1 | Does one "piece" mean one complete garment set of panels (front, back, pocket…) or one individual panel? | **One complete garment set** |
| Q2 | When the supervisor counts "at the start of each hour", is it the **cumulative** total since morning or **that hour's** count? | Enter **that hour's count**; UI also shows cumulative. Option to enter cumulative and let the system subtract |
| Q3 | Fabric batch tolerance ("very little") — what %? | **0.5%** of received kg (configurable) |
| Q4 | Default bundle size? | **20 pieces** (configurable per product) |
| Q5 | Packs: always one size per pack (12 × M), or sometimes mixed sizes? | **Solid size**, mixed supported as template |
| Q6 | Where does a downsized piece re-enter: back to cutting for re-cutting, or does the line handle it? | **Back to cutting** (recut), then follows the new size |
| Q7 | Who approves corrections after the 30-minute window? | Section manager approves supervisors/clerks; **Owner/GM** approves managers |
| Q8 | Target line efficiency for hourly targets? | **60%** (configurable per line) |
| Q9 | Annual leave increment: +1 day every year or every 2 years of service? | **Every 2 years**, to be verified against the official Proclamation 1156/2019 text (Art. 77) |
| Q10 | Current income tax brackets | Load the **current official table** before payroll go-live (brackets changed recently); stored effective-dated |
| Q11 | Inventory valuation method for trims & costing | **Weighted average** |
| Q12 | Background jobs without Redis | **pg-boss** inside PostgreSQL |
| Q13 | Working days: Monday–Saturday? Weekly rest day Sunday? Standard monthly hours for hourly rate? | Mon–Sat, rest Sunday, **48 h/week**, **208 h/month** (configurable) |
| Q14 | Do sewing supervisors know which operator caused a defect? | Operator field **optional** on defect records |
| Q15 | Do trims get issued per cut lot, or in bulk to a section? | **Both** supported; per-lot gives exact costing |
| Q16 | Should second-quality (B-grade) pieces be packed and dispatched through the same FG store? | **Yes**, as a separate grade |
| Q17 | VPS provider/region | Not chosen — pick one with good latency to Ethiopia and daily snapshot support |

---

## 18. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Internet/power drop on the floor (fully online) | Hourly entries delayed, frustration | Local draft autosave, idempotent submits, 4G backup router, UPS; late-entry allowed within the edit rules |
| Low computer literacy on the floor | Wrong data, resistance | Amharic UI, floor layout, training, champions per section, parallel paper period |
| Resistance because the system makes mistakes visible | People feel blamed | Two-party handovers (fair attribution), downtime reasons, performance data shown privately, correction process instead of punishment |
| Solo developer bandwidth | Delays, burnout | Phased roadmap, modular monolith, pure tested calc engine, no unnecessary infrastructure (no Docker/Redis), AI-assisted coding with reviews |
| Legal rules wrong in payroll/leave | Legal & trust damage | Rules as effective-dated data, verified with an Ethiopian HR/legal professional before go-live, parallel run of 2 months |
| Data loss | Catastrophic | PITR backups, off-site, monthly restore tests |
| Scope creep (import, accounting, buyers) | Never finishing | Out-of-scope list in this document; new scope = new phase |

---

## 19. Research sources

Garment ERP workflows and modules
- [Frappe — ERPNext garment manufacturing](https://frappe.io/erpnext/manufacturing/garment-manufacturing-software)
- [Apparel Resources — ERP as inventory tool in jeans manufacturing](https://apparelresources.com/technology-news/manufacturing-tech/erp-effective-tool-inventory-management-jeans-manufacturing-factory)
- [Deskera — ERP for apparel industry](https://www.deskera.com/blog/erp-for-apparel-industry)
- [Kladana — Garment manufacturing ERP for SMEs](https://www.kladana.com/industries/garment-erp/)
- [BiztechCS — Odoo ERP for garment industry](https://www.biztechcs.com/blog/odoo-erp-for-garment-industry/)
- [Uphance — What is a cut ticket and why it belongs in ERP](https://uphance.com/blog/what-is-a-cut-ticket-and-why-it-belongs-in-erp/)

Cutting, ratios, consumption
- [Online Clothing Study — Cut order planning: making an economical cut plan](https://www.onlineclothingstudy.com/2021/03/cut-order-planning-making-economical.html)
- [Apparel Resources — Cut order planning, key to cutting-room productivity](https://apparelresources.com/technology-news/manufacturing-tech/cut-order-planning-key-cutting-room-productivity)
- [Apparel Resources — Fabric utilization & cut order planning](https://apparelresources.com/business-news/manufacturing/fabric-utilization-i-cut-order-planning/)
- [Apparel Resources — Fabric management: saving fabric or increasing dead stock](https://apparelresources.com/business-news/manufacturing/fabric-management-saving-fabric-or-just-increasing-dead-stock/)
- [Technology of Clothing Manufacture (excerpt)](https://issuu.com/blackboxgarments/docs/1405161981clothin/24)

Reconciliation & cut-to-ship
- [Online Clothing Study — What is cut-to-ship ratio](https://onlineclothingstudy.com/2013/10/what-is-cut-to-ship-ratio-in-apparel.html)
- [Online Clothing Study — Fabric reconciliation procedure](https://onlineclothingstudy.com/?p=10688)
- [Online Clothing Study — How to stop missing garments](https://www.onlineclothingstudy.com/2011/08/how-to-stop-missing-of-garments-in.html)

Sewing efficiency & SAM
- [How to calculate efficiency of a production batch or line](https://es.scribd.com/document/289457182/How-to-Calculate-Efficiency-of-a-Production-Batch-or-Line)
- [Application of industrial engineering in garment sewing floor](https://de.slideshare.net/Roni640/application-of-industrial-engineering-in-garments-sewing-floor)

Quality control
- [Global Sources — How to classify defects for garment inspection](https://www.globalsources.com/knowledge/how-to-classify-defects-for-garment-inspection/)
- [Eurofins — Explaining AQL](https://www.eurofins.com/assurance/consumer-products/resources/articles/explaining-acceptance-quality-limit-aql/)
- [HQTS — The 3 types of quality defects](https://www.hqts.com/aql-quality-defects/)

Ethiopian labour law
- [ILO NATLEX — Labour Proclamation No. 1156/2019](https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=67274)
- [WageIndicator Ethiopia — Annual leave and holidays](https://wageindicator.org/en-et/work-in-ethiopia/labour-law/annual-leave-and-holidays)
- [WageIndicator Ethiopia — Maternity and work](https://wageindicator.org/en-et/work-in-ethiopia/labour-law/maternity-and-work)
- [WageIndicator Ethiopia — Contracts and dismissals](https://wageindicator.org/en-et/work-in-ethiopia/labour-law/contracts-and-dismissals)
- [World Bank blog — Reforming Ethiopia's maternity and paternity leave](https://blogs.worldbank.org/en/developmenttalk/road-reforming-ethiopias-policies-maternity-and-paternity-leave)
- [DMET Lawyers — New labour proclamation 1156/2019 additions](https://dmethiolawyers.com/?p=298)

> Note: several industry sources are vendor pages or training slides. The formulas used here are the standard ones they agree on; legal rules (§6.16, §6.17) must be verified against the official gazette before payroll go-live.
