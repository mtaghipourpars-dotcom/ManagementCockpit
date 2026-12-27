# ARCHITECTURE_FINAL: Unified Enterprise Value Protection & Decision Management System
**System:** PARS Value Protection Tower (PVPT / MANG_06)  
**Date:** 2026-10-30  
**Status:** Approved Target Architecture Specification  
> **Carrying-Cost Reconciliation (`v38/v42/v42.1`):** All active UI labels, calculators, and catalogs use the unified **`45%` (`0.45`)** annual carrying-cost rate from `BASE_SANCTIONS`; any historical `36%` references in earlier sections (`v1–v20`) reflect pre-`v38` baselines superseded by `v38/v42`.

---

## 1. Operating Chain & Information Architecture

The unified system implements a single, unbroken enterprise operating chain:

```
PRODUCT PORTFOLIO (6 Canonical Families)
  └── PRODUCT (Catalogued Model / Variant)
        └── PROJECT (Commitment-Bearing Execution Instance)
              └── PROJECT STATUS & MILESTONES (Plan vs Forecast vs Actual)
                    └── RISK / DEVIATION (5M Floor Bottlenecks)
                          └── ISSUE INTAKE & QUALIFICATION (Ready / Info Needed / Duplicate / Out of Scope)
                                └── IMPACTED COMMITMENTS (Delivery & Milestone Cash Inflows)
                                      └── VALUE AT RISK (VaR + WIP Cost @ 45% [reconciled from legacy 36% in v38/v42] + COPQ + Treasury Lag)
                                            └── SOLUTION CANDIDATES (Multi-Constraint Alternatives)
                                                  └── FEASIBILITY SEQUENCE (Hard Gates: Dependency → Material → Machine → Labor → Method → Cash → Shared Conflicts)
                                                        └── DECISION PRIORITY (Human Management Authority)
                                                              └── HUMAN DECISION RECORD (Immutable Snapshot & Audit Trail)
                                                                    └── EXECUTION ACTION (Assigned Owner & Due Date)
                                                                          └── PROGRESS EVIDENCE (Tripartite Floor Evidence: Warehouse + Power Log + Crane Telemetry)
                                                                                └── VERIFIED OUTCOME (Observed Variance Review)
                                                                                      └── PROTECTED VALUE (Evidenced Realization)
                                                                                            └── ORGANIZATIONAL LEARNING (Reviewed & Human-Approved Lessons)
```

---

## 2. Primary Navigation Architecture (Exactly 8 Areas)

### Area 1: HOME (ØµÙØ­Ù‡ Ø§ØµÙ„ÛŒ)
- **Scope:** Executive decision cockpit for CEO.
- **Components:**
  - Macro Executive Indicators (Delivery, Margin, Key Capacity, Liquidity).
  - 5 Top Executive KPI Cards (VaR, Customer Commitments, Cash Delay, Decisions Required, Urgent Windows).
  - Project Value & Risk Map (Interactive Scatter Quadrants).
  - Product Portfolio Summary (6 Canonical Families with Active Risk Badges).
  - Urgent Intervention Windows (< 5 days to Point of No Return).
  - Critical Decision Briefs (P-1405 Part Shortage, P-1398 Test Station Capacity Conflict).
  - Projects Requiring Attention Table.
  - Latest Material Developments Timeline.
  - Active Critical Issues Panel & Approved Solutions Summary Panel.

### Area 2: PROJECTS (پروژه‌ها)
- **Scope:** Discrete manufacturing commitments and shop-floor execution tracking.
- **Subviews:**
  - `projects`: Project roster with progress, status, VaR, and PNR countdown.
  - `commitments`: Customer contractual delivery commitments and milestone dates.
  - `milestones`: Baseline Plan vs Current Forecast vs Actuals (Primavera P6 truth boundary).
  - `chain`: End-to-end visual traceability chain from project to cell to operation.
  - `bom`: Bill of Materials components (Cells).
  - `routing`: Work centers, operations sequence, and standard hours.
  - `orders`: Production orders and execution confirmations (PCNF/CNF/TECO).

### Area 3: PRODUCTS (سبد محصولات)
- **Scope:** Official product catalog baseline and project allocations.
- **Subviews:**
  - `families`: Exactly six canonical families:
    1. `THERMAL_GENERATORS` (ژنراتورهای حرارتی)
    2. `HYDRO_GENERATORS` (ژنراتورهای برق‌آبی)
    3. `WIND_TURBINES` (توربین‌های بادی)
    4. `INDUSTRIAL_GENERATORS` (ژنراتورهای صنعتی)
    5. `MOTORS` (موتورها)
    6. `BUSDuct` (باس‌داکت)
  - `catalog`: Sourced product models, active/apparent power specifications, and official source links.
  - `assignments`: Governed Project-Product Assignment records with source owner provenance.

### Area 4: VALUE MAP (نقشه ریسک و ارزش)
- **Scope:** Impact propagation, constrained key resources, intervention opportunities, and simulation.
- **Subviews:**
  - `map`: Detailed value & risk scatter matrix with filterable quadrants.
  - `impact`: Impact propagation chain from root causes to commitments and cash.
  - `resources`: Key resource allocations across 5M (Material, Machine, Manpower, Method, Money).
  - `capacity`: Time-phased capacity vs demand loading and deficit detection.
  - `conflicts`: Shared resource conflicts between competing projects.
  - `windows`: Last Responsible Moment (LRM) intervention countdowns.
  - `compare`: Option comparison engine evaluating hard feasibility gates.
  - `simulate`: Interactive parameter simulation testing lead times, budgets, and extra capacity.

### Area 5: ISSUES (مدیریت چالش‌ها)
- **Scope:** Governed Issue lifecycle from intake to impact assessment.
- **Subviews:**
  - `intake`: Issue submission with qualification gate (`READY`, `INFORMATION NEEDED`, `DUPLICATE`, `OUT OF SCOPE`, `NOT SURE / OTHER`).
  - `register`: Formal qualified issues register with linked projects and commitments.
  - `bottlenecks`: 5M classification, WIP holding cost (45% annual cost of capital; reconciled from legacy 36% in v38/v42), COPQ, and Treasury lag.
  - `evidence`: Tripartite shop-floor evidence records (Warehouse receipt, machine power log, crane telemetry).

### Area 6: SOLUTIONS (راهکارها و مصوبات)
- **Scope:** Solution candidates, constraint evaluation, cannibalization guardrails, and CEO approval.
- **Subviews:**
  - `candidates`: Case-specific solution proposals addressing qualified issues.
  - `pipeline`: CEO Solution Approval Pipeline with formal justification, role verification, and audit logging.
  - `approved`: Active approved solutions under execution with assigned owners and deadlines.
  - `guardrails`: Guardrail Cannibalization rules (100% metallurgy match verification and donor LRM safety margin).
  - `impact`: Financial ROI ratio (Protected VaR vs implementation cost).

### Area 7: KNOWLEDGE & LEARNING (دانش و تجربه)
- **Scope:** Organizational memory, outcome verification, and lessons learned.
- **Subviews:**
  - `decisions`: Executive decision memory and Council history with immutable snapshots.
  - `outcomes`: Observed outcome observations vs baseline expectations.
  - `lessons`: Human-reviewed lessons learned preventing future recurrence.
  - `trends`: Historical Value at Risk trends and management indicators.

### Area 8: SETTINGS (تنظیمات و منشأ داده)
- **Scope:** Data governance, truth boundaries, roles, theme, and language.
- **Subviews:**
  - `readiness`: Source system connection status (SAP ERP, Primavera P6, MES, PLM).
  - `provenance`: Five canonical truth labels (`PUBLIC_VERIFIED`, `INTERNAL_VERIFIED`, `USER_APPROVED_ASSUMPTION`, `DEMO_SYNTHETIC`, `UNKNOWN`).
  - `access`: Role-Based Access Control matrix (Submitter, Manager, CEO).
  - `theme`: 3-Theme Switcher (Light Executive, Dark Night Mode, High-Contrast Factory Amber).
  - `language`: Dual-Language Switcher (Persian RTL / English LTR).

---

## 3. Server-Side Persistence & API Contract

Express backend (`server.js`) exposes RESTful endpoints:
- `GET /api/health`: Health status and connection readiness.
- `GET /api/projects`: Returns active projects and commitments.
- `GET /api/issues`: Returns qualified issues list.
- `POST /api/issues`: Registers new qualified issue (with server-side validation).
- `GET /api/solutions`: Returns solution candidates and approved solutions.
- `POST /api/solutions`: Submits new solution proposal.
- `POST /api/solutions/:id/approve`: CEO decision approval endpoint recording timestamp, reviewer role, and audit trail.
- `GET /api/decisions`: Returns decision history and audit trail.
- `POST /api/outcomes`: Records observed actual outcomes.

All authoritative mutations are persisted server-side in `data/persisted_db.json` when PostgreSQL is not attached, ensuring persistence survives browser context restarts.

---

## 4. Three-Cartable Operational Layer & Dual Entry Paths (MANG_07 v3 Update — 2026-12-13)

To align the 8-Area functional architecture with real executive and operational workflows without breaking the CEO Main Page contract, PVPT implements a **3-Cartable Role Layer** over the shared unified case repository (`mang07Cases` in SQLite):

| Cartable | Primary Responsibility | Strict Boundary | Default Entry |
|---|---|---|---|
| **1. Expert Cartable (کارشناس مسئول منبع کلیدی)** | Register Issues on Key Resources (5M), initial severity/escalation tagging, propose unit-level Solutions, execute approved Solutions, log mid-execution progress (`executionLogs`), record outcomes, draft Lessons Learned. | Cannot approve final solutions, cannot override hard gates, cannot approve Lessons Learned. Escalates to Manager **only** when outside unit authority or critical. | `issues/register` |
| **2. Manager Cartable (مدیران)** | Review escalated Issues, execute **3-Step Sequential Quantification Wizard (Completion → Delivery → Revenue Collection)**, quantify & score 1:N Solution Candidates, select/route solutions within authority or escalate to CEO/Committee, review effectiveness (`effectivenessReview`), approve Lessons Learned and assign future scoring parameters (`riskAdjustment`). | **Cannot register new Issues** (strict separation from shop-floor intake). | `risk/impact` |
| **3. CEO / Steering Committee Cartable (مدیرعامل / کمیته راهبری)** | Monitor enterprise Commitment Risks (Top-down entry into Unified Case), review 1:N Challenge–Solution Scoring Matrix, approve final Solution or record formal **No-Selection Disposition** (`CONSTRAINT_CHANGE` or `ACCEPT_RISK`), monitor macro execution & outcomes. | Does not perform granular shop-floor issue intake. | `home` |

### Dual Entry Convergence (Unified Case)
- **Bottom-Up Path:** `Expert Issue (Key Resource) → Manager 3-Step Quantification (Completion → Delivery → Collection) → 1:N Solution Matrix & Hard Gates → Decision (Select / No-Selection) → Execution & Monitoring → Effectiveness Review → Approved Lesson → Future Scoring Parameter`.
- **Top-Down Path:** `CEO Commitment Risk → Open or Create Unified Case (TOP_DOWN) → Shared Workflow & Audit Trail`.


---

## 5. Dynamic Key-Resource Event Matrix, Evidence Linkage & Fixed Role Accounts (MANG_07 v5 — 2026-12-13)

- **Expanded Key Resource Catalog (8 Domain Resources across 5M):** `MACH-TEST-01`, `MACH-ASSY-01`, `MACH-WIND-01`, `MAT-STATOR-C117`, `MAT-NACELLE-1412`, `MAN-QC-FAT`, `METH-ENG-BOM`, and `FIN-TREASURY-POOL` (merged dynamically with any additional `machine_resource_id` entries from `catalog.operations`).
- **Dynamic Issue Intake Form Reactivity:** Changing the selected Key Resource dynamically updates the allowed `eventType` options, pre-selects the primary matching 5M event, sets the default downtime hours and linked production order from the domain matrix, and updates the resource context banner.
- **Event-to-Evidence Relational Matrix:** Changing `eventType` (`MACHINE_BREAKDOWN`, `SUPPLIER_DELAY`, `CAPACITY_CONFLICT`, `SKILL_SHORTAGE`, `DESIGN_CHANGE`, `QUALITY_NCR`, `TREASURY_LAG`) dynamically switches the `evidenceType` combobox to the matching shop-floor proof options (`MACHINE_POWER_LOG`, `WAREHOUSE_DOC`, `CRANE_TELEMETRY`, `SHOPFLOOR_REPORT`, `SUPPLIER_NOTICE`).
- **Fixed Role Identities:**
  - Expert Cartable: `expert.keyres@pars.local`
  - Manager Cartable: `manager.ops@pars.local`
  - CEO / Steering Committee Cartable: `ceo.committee@pars.local`
  - In issue registration, `registrant` is locked to `expert.keyres@pars.local`.


---

## 6. 3D Resource × Event × Title Matrix, "OTHER" Combobox Fallback & Severity-Gated Evaluation (MANG_07 v6 — 2026-12-13)

- **Bold Form Labels & 3D Coupling:** Every form label (`label.app-field > span`) is styled bold to separate labels from user inputs. `resource`, `eventType`, and `titleCombo` form a 3D matrix (`PVPT_ISSUE_TITLE_MATRIX`) where changing `resource` updates `eventType`, `titleCombo`, `evidenceType`, `downtime`, and `orders`, and changing `eventType` updates `titleCombo` and `evidenceType`.
- **"OTHER" Option in Comboboxes:** Every issue-intake combobox (`resource`, `eventType`, `titleCombo`, `evidenceType`) includes an `OTHER` (`سایر`) option, supported by `customTitle` for custom issue titles.
- **Severity-Gated Evaluation & Clean Issue View:** Unrelated reference blocks (`برآورد آموزشی تأخیر منبع` and `فرض توقف، شواهد و تاریخچه`) are removed from the issue panel. When `initialSeverity` is `LOW_EXPERT` or `MEDIUM_MANAGER`, the Expert performs a lightweight unit-level evaluation (`mang07-expert-eval`) and proceeds directly to Solutions; when `initialSeverity` is `CRITICAL_ESCALATE`, evaluation is reserved for the Manager after escalation.


---

## 7. WBS Execution Chain & Three Simultaneous Product/Project Dashboards (MANG_07 v7 — 2026-12-14)

- **Dual Longitudinal & Execution Hierarchy:**
  - Commitment Chain: `ProductFamily (6 Canonical) → Product → Project → Commitment`
  - WBS & Shop-Floor Chain: `Project → WBS (Weighted) → Activity (Assembly/Component) → Production Order (TECO + Evidence)`
- **Three Simultaneous Dashboards (`projects/wbs_economics` & `portfolio/wbs_economics`):**
  1. **Physical Progress Dashboard (`Plan / Actual %`):** Weighted sum of WBS activities, distinguishing raw `TECO` completion from governed `TECO + Workshop Evidence` completion (`SPI`).
  2. **Cost-Based Progress Dashboard (`Plan / Actual %`):** Planned cost derived from `BOM + Routing` (`bom_plan_cost_m + routing_plan_cost_m`) compared against `Actual Cost` and post-`TECO` settlement (`CV`, `CPI`).
  3. **Economic Production Dashboard:** Combines governed physical completion, contract value, actual cost, working-capital carrying cost (`45%` active annual rate; reconciled from legacy `36%` in `v38/v42`) on delayed cash stages, and protected value into `Realized Economic Value` and `Net Economic Position`.


---

## 8. 16-Component WBS, BOM/Routing & Economic Production Repository (MANG_07 v8 — 2026-12-14)

Expanded `wbs_economic_production` to **16 granular components** across all **6 canonical product families** and **7 projects** (`P-1405` with 5 components, `P-1398` with 3 components, `P-1412` with 3 components, `P-1395` with 2 components, `P-1401`, `PRJ-MOTOR-01`, `PRJ-BUSD-01`), each carrying `bom_qty`, `routing_std_hours`, `routing_actual_hours`, `bom_plan_cost_m`, `routing_plan_cost_m`, `actual_cost_m`, `contract_value_share_m`, `cash_milestone_m`, and `delay_days` for component-level and project-level rollups across the three simultaneous dashboards.


---

## 9. Multi-Agent End-to-End Verification & Cost Progress Rate Display (MANG_07 v9 — 2026-12-14)

Verified all 16 WBS components across 7 projects and 6 canonical families under baseline, `TECO` + evidence state transitions, and missing/invalid weight edge cases; added explicit Plan vs Actual cost progress rate (`costPlanPct` / `costActualPct`) in the project summary view.


---

## 10. Full Database Persistence for Master Data + Runtime Changes, Order Lifecycle & Trend Snapshots (MANG_07 v10 — 2026-12-14)

- **Unified Master + State Persistence:** `emptyLegacy` and `hydrateLegacy` now include `wbsRecords` and `wbsTrendSnapshots` inside the persisted `legacy` workspace section (`PUT /api/workspace/legacy`), preserving WBS order changes, evidence approvals, and trend history across reloads.
- **Controlled Order Lifecycle (`CREATED → REL → PCNF → CNF → TECO`):** Enforces predecessor order completion (`predecessor_order_id`) before `CNF` or `TECO`, blocks backward regressions, and records each transition as a trend snapshot.


---

## 11. Dynamic RACI Matrix Across 16 Features & 3 Cartables with Semantic Guardrails (MANG_07 v11 — 2026-12-17)

- Added `PVPT_DEFAULT_RACI_FEATURES` (16 features `F01`–`F16`) with initial RACI assignments across `ceo`, `manager`, and `expert` cartables.
- Added semantic validation (`validateRaciAssignment`) and runtime override persistence inside `preferences.raciOverrides` with reset support in the Settings (`sources`) view.


---

## 13. Isolated "صفحه طراحی" (Design Studio) & Rollback of v12 Subpage Strip (MANG_07 v13 — 2026-12-17)

- Rolled back the v12 `frame()` action-strip injection so all existing pages remain clean and untouched.
- Added an isolated **«صفحه طراحی» (`design_studio`)** page in the sidebar (available across all 3 cartables) containing all 16 standalone minimal-executive feature UI modules (`F01`–`F16`) with live RACI tags, cartable R/A filters, and persistent per-feature approval (`preferences.approvedDesignFeatures`) prior to final cartable deployment.


---

## 17. Approved Executive Cockpit Redesign & Unified Theme Engine (MANG_07 v17 — 2026-12-17)

- Replaced legacy stacked conflicting `<style>` blocks in `demo/index.html` with a single Design Token stylesheet (`#pvpt-v17-design-system`) supporting `dark` (Deep Midnight Obsidian default), `light`, and `factory` (High-Contrast Carbon & Amber).
- Rebuilt Header to exact approved order: Logo + «سامانه مدیریت ارزش» → persistent Role Combobox (`#cartableSelector`) → working Global Search (`#globalSearchInput`) → live Jalali Date/Time → Notifications Bell → Logged-in User Profile. Removed `DEMO MODE` pill and `Theme Switcher` from the Header (Theme Switcher remains in Settings `تنظیمات و منشأ داده`).
- Rebuilt Main Page (`#homePage`) matching approved layout: Urgent Alert Banner, 4 distinct non-uniform KPI cards (Area sparkline, Bar chart, Segmented bar, Ring gauge), 3-pillar Progress cards with SOLID fill bars (Economic NEP + dynamic carrying cost donut [currently 45% in v38/v42; legacy 36% superseded], Cost BOM+Routing, Physical Plan vs TECO+Evidence), Risk & Value Scatter Matrix + stacked 5M Issues & Selected Solutions, 6 Generator Family strip using real product images (`assets/prod-*.png`), and full-compatibility operational row below the fold (Decision Briefs, 1404 51-unit schedule tabs, Timeline).
- Converted inline light colors in `demo/app-engine.js` to CSS token variables so switching themes updates every page and subcomponent cleanly.


---

## 18. Main Page Bottom Operational Row Removed (MANG_07 v18 — 2026-12-17)

- Removed the below-the-fold operational row (`.exec-op-section-label` and `#homeOperationalRow` / `.bottom-grid`) from `#homePage` in `demo/index.html`, containing:
  1. `لیست تصمیم‌های ضروری مدیریت` (`.decision-panel`)
  2. `پروژه‌های شرکت (برنامه سال ۱۴۰۴)` (`.project-panel`)
  3. `آخرین تحولات مهم` (`.latest-panel`)
- Removed unused Row-6-only CSS rules while preserving shared `.panel`, `.panel-head`, `.panel-sub`, `.panel-body`, `.link-btn`, `.table-wrap`, and `.footer` primitives used by subpages and the footer.
- Kept `demo/app-engine.js` unchanged and fully compatible (all references to removed Row 6 elements are safely guarded). All removed panels' underlying data and actions remain accessible via the sidebar (`تصمیم‌های مدیریتی`, `پروژه‌ها`, `نقشه ریسک و ارزش`, `دانش و تجربه`).


---

## 20. Integrated Products (`محصولات`) & Reports (`گزارشات`) Architecture (MANG_07 v20 — 2026-12-17)

- **Menu & Navigation Separation:**
  - Renamed `portfolio` to **`محصولات`** (`Products`) right after `صفحه اصلی`, and created dedicated **`گزارشات`** (`value_reports` / `Reports`) right after `پروژه‌ها`.
  - Updated Home KPIs (`پیشرفت کلان تحقق`, `ارزش اقتصادی`, `پیشرفت هزینه`, `پیشرفت فیزیکی`), Risk Matrix healthy bubbles (`MOTORS`, `BUSD`), `PVPT_DEFAULT_RACI_FEATURES` (`F03–F09`), `CARTABLES`, and Global Search WBS hits to exact destinations.
  - Fixed `viewProjects` so the `wbs` tab renders properly alongside legacy `wbs_economics`.
- **Persistence Fix (`customProducts`):**
  - Added `customProducts` to `emptyLegacy`, `hydrateCatalog`, and `pvpt_master_and_state_db.json` so user-defined products persist across sessions and stay synchronized across `محصولات`, `پروژه‌ها`, and `گزارشات`.
- **Products Master-Detail Workbench (`محصولات`):**
  - Strict 3-column cascading hierarchy: `خانواده محصولات ← محصولات مرتبط ← پروژه‌ها و تعهدات مرتبط` (filtered strictly by `product_id`, with keyboard accessibility on rows).
  - Full transactional 7-tab panel: `لیست پروژه‌ها`, `تعهدات`, `نقاط عطف`, `WBS` (default with footer totals row), `BOM و Cell`, `مسیر و فعالیت`, `سفارش و اجرا`.
  - Working `+ تعریف جدید` modal (`محصول جدید`, `پروژه و تعهد مرتبط` with optional auto-seeded WBS node, `گره WBS / سفارش جدید`, `تعهد مستقل`) and `✎ ویرایش` modal on WBS/BOM/Routing/Order rows with forward-flow & predecessor TECO gating.
- **Reports & EVM Analytics Hub (`گزارشات`):**
  - Single-source-of-truth EVM calculation synced with Home Page: `CV = EV − AC` and `CPI = EV / AC` alongside `PV`, `BAC`, `SPI`, `NEP`, and dynamic carrying cost (`45%` active in `v38/v42`; legacy `36%` superseded).
  - Dynamic SVG Donut ring, interactive multi-series SVG chart (`مقایسه پروژه‌ها` / `روند اسنپ‌شات‌ها` with zero fabricated months), reconciled totals footer row, clickable `TECO بی‌شاهد` governance warnings linking straight to `محصولات → سفارش و اجرا`, live Snapshot capture, UTF-8 BOM Excel/CSV export, and `@media print` styling.


---

## 21. Integrated Projects (`پروژه‌ها`) & Management Decisions (`تصمیم‌های مدیریتی`) Hubs (MANG_07 v21 — 2026-12-17)

- **Unified Immersive Shell Across Top 4 Menus:**
  - Extended `v20-immersive` to `projects` and `decisions` so `صفحه اصلی`, `محصولات`, `پروژه‌ها`, `گزارشات`, and `تصمیم‌های مدیریتی` share a single clean visual hierarchy with zero redundant headers.
- **Projects Hub (`viewProjectsHub`):**
  - Combines the live WBS/EVM Projects Matrix (SPI, CPI, NEP, mini progress bars, one-click links to `محصولات → WBS`, `گزارشات`, and `زنجیره تعهد`) with the official 1404 Company Manufacturing Schedule (34 generator units + 17 busducts + 10 wind turbine sets) and interactive `WBS`, `BOM و Cell`, `مسیر و فعالیت`, `سفارش و اجرا`, and `نقاط عطف` sub-views.
- **Management Decisions Command Center (`viewDecisionsHub`):**
  - Displays executive VaR/PNR KPIs, interactive scenario cards with feasible/infeasible option previews, `+ ثبت تصمیم جدید` modal (`v21-modal-decision`, feasible-only guardrail), Steering Committee (`شورای مدیران`) escalation view, and an exportable CSV Decision Ledger (`دفتر ثبت تصمیم`) with live status cycling persisted in SQLite `legacy.decisions`.


---

## 22. Integrated Issues (`مدیریت چالش`) & Solutions (`راهکارها`) Command Hubs (MANG_07 v22 — 2026-12-17)

- Extended the unified `v20-immersive` executive shell to **`مدیریت چالش` (`issues`)** and **`راهکارها` (`solutions`)**, bringing all 7 core operational menus (`صفحه اصلی`, `محصولات`, `پروژه‌ها`, `گزارشات`, `تصمیم‌های مدیریتی`, `مدیریت چالش`, `راهکارها`) onto a single consistent design token and interaction system.
- **Issues Hub (`viewIssuesHub`):** Live VaR/WIP/COPQ/Treasury-lag KPIs, 5M category filter & breakdown cards, `+ ثبت چالش جدید` modal (`v22-modal-issue`), CSV export, and direct `+ راهکار` linking to each issue.
- **Solutions Hub (`viewSolutionsHub`):** Live Protected Value / Cost / ROI KPIs, card-based pipeline with inline `تصویب ✓` and `رد ✕` synced with Home Page, `+ پیشنهاد راهکار جدید` modal (`v22-modal-solution`), and CSV export.


---

## 24. Complete Unified Executive Shell Across All 10 Operational Menus (MANG_07 v24 — 2026-12-17)

- Extended the unified `v20-immersive` executive shell, KPI strips, modal CRUD, and CSV exports to the remaining 4 operational menus:
  - **`نقشه ریسک و ارزش` (`viewRiskHub`)**: Live VaR/Critical/PNR KPI strip, Top-down case escalation button, and `pvpt-risk-v24.csv` export.
  - **`فرصت‌های مداخله` (`viewInterventionsHub`)**: Direct link to feasible-only decision modal (`v21-open-decision-modal`) and unified sub-tab pills (`windows`, `compare`, `simulate`).
  - **`منابع و ظرفیت` (`viewResourcesHub`)**: `+ ثبت منبع / ظرفیت جدید` modal (`v24-modal-resource`) persisted to SQLite `legacy.resources` + `legacy.catalogResources`, and `pvpt-resources-v24.csv` export.
  - **`دانش و تجربه` (`viewMemoryHub`)**: `+ ثبت درس‌آموخته جدید` modal (`v24-modal-lesson`) persisted to SQLite `legacy.lessons`, and `pvpt-memory-lessons-v24.csv` export.
- Expanded Playwright E2E suite (`tests/e2e/pvpt-cockpit.spec.mjs`) with **T11–T14** covering all 4 hubs, modals, and CSV downloads.


---

## 25. Approved Visual Cartables (Middle Manager & Expert) + Key-Resource Bridge + 2,500 Scenario Simulation (MANG_07 v25 — 2026-12-19)

- **Key-Resource Bridge on Every WBS / Production Order:** Added `key_resource_id`, `vp_domain`, and `commitment_id` to all 16 `wbsRecords` inside `mvp_master_data_seed.json`, `pvpt_master_and_state_db.json`, and `PVPT_WBS_REPOSITORY`.
- **Approved Visual Cartables (`viewManagerCockpit` & `viewExpertCockpit`):**
  - Switched `manager` and `expert` cartable default entries to `home/overview` (while preserving the CEO executive cockpit untouched for `ceo`).
  - Added graphical KPI cards (SVG donuts & sparklines), visual progress bars with Plan ticks, dual **Open/Closed Issues** and **Open/Closed Solutions** donuts, 5M bottleneck bar chart, EV/PV/AC comparison chart, PNR watch list, and live simulation trigger (`v25-run-live-sim`).
- **Automated Stress-Test Verification:** Executed **2,500 dynamic scenarios** across order state transitions (`CREATED → REL → PCNF → CNF → TECO`), evidence verification, cost variances, and delay spikes with **0 invariant violations**.


---

## 26. Role-Adaptive Grouped Sidebar Navigation (MANG_07 v26 — 2026-12-19)

- Replaced the static hide/show sidebar filter with a dynamic **`renderRoleSidebar(role)`** builder driven by **`ROLE_SIDEBAR_BLUEPRINTS`**.
- Each cartable now receives its own ordered, grouped, and contextually labeled sidebar:
  - **CEO (`ceo` — سطح راهبردی):** `فرماندهی و تصمیم` · `پایش کلان تعهدات` · `حاکمیت و حافظه`.
  - **Middle Manager (`manager` — سطح معاونت):** `داشبورد و کنترل ساخت` · `چالش، راهکار و منابع ۵M` · `تجربه و پیکربندی`.
  - **Specialist (`expert` — منبع کلیدی):** `میز کار ایستگاه تخصصی` · `ثبت عارضه و یادگیری`.
- **Full Process & Data Integrity:** All `KEYS`, `SUBS`, SQLite workspace sections (`legacy`, `cases`, `preferences`), and cross-page deep links (`navigateFromHome`) remain unchanged and synchronized.


---

## 27. Production-Clean UI (Zero Demo Indicators) & Overview Removal for Manager/Expert (v27 — 2026-12-19)

- **Removed Demo Indicators Across All 3 Cartables:** Stripped `.demo-pill`, `.pvpt-case-notice`, `.app-page-state`, `.app-page-footer`, `DEMO_SYNTHETIC` / `LOCAL DEMO` badge text, and demo modal warnings in both `demo/index.html` and `demo/app-engine.js`.
- **Removed "نمای کلان" (`overview`) for Middle Manager & Expert:** Filtered out `overview` tabs in `frame()`, `render()`, `viewIssuesHub`, `viewSolutionsHub`, and `viewResourcesHub` whenever `currentCartable !== 'ceo'`, backed by CSS rules scoped to `body[data-cartable="manager"]` and `body[data-cartable="expert"]`.


---

## 28. Role Portraits & Complete Banner Removal for Manager/Expert (v28 — 2026-12-19)

- Added CSS and JS rules to completely remove `.app-page-title` and `.app-subnav` in `manager` and `expert` cartables (`body[data-cartable="manager"]` and `body[data-cartable="expert"]`).
- Added role names and portraits across all 3 cartables (`مهندس قاسمی · مدیرعامل`, `مهندس رضایی · مدیر میانی معاونت`, `مهندس حمید علوی · کارشناس منبع کلیدی`) with `syncTopbarPortrait(role)`.


---

## 31. Production-Hardened Release: Unified Chain Validator, Commitment EVM, Audit Log & Reload-Safe Undo (v31 — 2026-12-19)

- Completed final sweep of remaining demo wording across `demo/index.html` and `demo/app-engine.js`.
- Added `window.pvptV31` API: `validateChain()`, `getCommitmentMetrics()`, `saveUndoSnapshot()`, `undo()` (localStorage + SQLite reload-safe), `readAuditLog()`, and `runBatchSimulation()`.
- Added Playwright regression test **T15** covering chain integrity, commitment-level EVM, batch simulation, audit log, and Undo.


---

## 32. UX Hardening, Breadcrumbs, Logic Chain Strip, Sticky Tables & Keyboard Search (v32 — 2026-12-19)

- Added clickable role-aware Breadcrumb bar (`v32RenderBreadcrumb`) and visual value-chain strip (`v32RenderLogicChainStrip`).
- Added `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard navigation on the global search popover.
- Added sticky table headers, KPI tooltips, `v32TriggerPulse` animation on state commits, and Playwright regression test **T16**.


---

## 33. Removed Design Studio Menu, Renamed Issues Page & Graphical Cards (v33 — 2026-12-19)

- Removed `design_studio` (صفحه طراحی) from sidebars across all 3 cartables.
- Renamed the issues page to **چالش‌ها** and added graphical issue cards (`v33RenderIssueCards`) with visual VaR, WIP, and PNR meters.


---

## 34. Standardized 5M Cascading Issue Chain & Auto-Routing (v34 — 2026-12-19)

- Added `PVPT_5M_CHAIN_CATALOG` and `v34RenderChainBuilder()` directly in the **چالش‌ها** hub.
- Implemented 6-step dropdown chain: **Key Resource → Production Order (linked to Commitment) → Standard 5M Issue → Standard Effect → Standard Order Impact → Standard Solution**, with automatic routing (`EXPERT_SELF` vs `ESCALATE_MANAGER`).
- Added 5 validated end-to-end scenarios (`SCN-5M-01` through `SCN-5M-05`) and Playwright test **T17**.


---

## 35. Visual Issue Registration Redesign & Dual Routing (v35 — 2026-12-19)

- Streamlined the **چالش‌ها** registration form with a 4-step visual stepper, compact PO chips, standard solution dropdown, and live dual-route indicator.
- Routing rule strictly driven by **شدت اولیه و سطح اختیار**: `LOW` → **کارتابل کارشناس (اجرای مستقیم)**, `MEDIUM`/`HIGH` → **کارتابل مدیر (بررسی و انتخاب راهکار)**.


---

## 36. Hybrid 5M Model, Controlled 'Other' Admin Queue & SAP S/4HANA Mapping (v36 — 2026-12-20)

- Decoupled **impacted location (`impacted_resource_id`)** from **root cause (`root_5m_domain`)** with automatic VP routing when `root_5m_domain !== key_resource.m5_type`.
- Added controlled **«سایر» (`OTHER`)** option requiring title + evidence, enqueuing records with **`PENDING_ADMIN_TAXONOMY`** for System Admin promotion into the master catalog.
- Added `data/pvpt_v36_hybrid_sap_mapping.json` documenting the SAP S/4HANA mapping (`MM`, `SD`, `PS`, `PP`, `QM`, `DMS`, `Workflow`).
- Added Playwright regression test **T18**.


---

## 37. Closed-Loop Interconnected Pages: Issues ↔ Solution Execution ↔ Reusable Lessons (v37 — 2026-12-20)

- **Issues Page (`issues`):** Added live 4-stage closed-loop navigation bar (`v37RenderLoopBar`), hybrid 5M routing (Expert self for `LOW`, Manager/CEO escalation for `MEDIUM/HIGH`), and automatic **Smart Lesson Recommendations** (`v37FindRecommendedLessons`) with 1-click apply.
- **Solutions Execution Page (`solutions`):** Added Manager/CEO approval-to-dispatch queue (`v37-approve-dispatch`) and **Expert Execution Desk** (`v37RenderSolutionsWorkspace`) supporting status reporting (`NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`), progress %, actual cost, shopfloor evidence, direct `TECO + Evidence` sync to the 3 CEO dashboards, and 1-click promotion to Lessons Learned.
- **Lessons Learned Page (`memory`):** Added `v37RenderLessonsWorkspace` with `recommendable` flag, effectiveness score, reuse counter (`usage_count`), and 1-click test/apply back into the Issue registration form.
- Added Playwright regression test **T19**.


---

## 38. 5,000B Toman Portfolio Recalibration & Iran Macroeconomic/Sanctions Risk Engine (v38 — 2026-12-20)

- Recalibrated all 16 WBS/Production Orders across 7 projects / 8 commitments so total portfolio sales equals **5,000.0 Billion Tomans** (`میلیارد تومان`).
- Modeled universal PLAN deviation across 100% of projects (`SPI < 1.0`, `CPI < 1.0`, `delay_days > 0`) reflecting imported BOM inflation, FX volatility, LC/customs sanctions lag, and **45% annual financing/carrying cost**.
- Added `v38RenderMacroStressPanel()` with interactive stress testing (`BASE_SANCTIONS`, `STRESS_15`, `FX_SHOCK_30`) integrated directly into `computeComponentRowMetrics()`, CEO Home, Reports, and Projects views.
- Added Playwright regression test **T20**.


---

## 40. Dynamic Database Engine, Transaction Ledger & Reactive Sync (v40 — 2026-12-20)

- Added `window.pvptDB` backed by **IndexedDB (`pvpt_db_v40`) + `localStorage` + normalized `tables` in `data/pvpt_master_and_state_db.json` (schema `40.0.0`)**.
- Added immutable transaction ledger (`v40RecordTransaction`, `v40OpenTxModal`) tracking every state mutation across WBS orders, issues, solutions, executions, lessons, decisions, and admin taxonomy queue.
- Hooked `commitLegacy`, `render`, and `startDatabase` for automatic hydration, persistence, KPI/chart refresh, JSON export, and full DB reset.
- Added Playwright regression test **T21**.


---

## 41. Explicit Solution Picker & Full Reactive Sync (v41 — 2026-12-20)

- Added explicit multi-option solution selector (`.v41-sol-select`) directly inside the Manager/CEO dispatch queue on the **Solutions** page (`solutions`) so the approver chooses the exact standard 5M solution before dispatching to the Expert execution desk.
- Added `window.pvptV41.syncAll()` hooked into `commitLegacy` to ensure all KPIs, tables, and charts refresh immediately after `TECO + Evidence` and database persistence.


---

## 42. Full SQLite Workspace Persistence, Auto-409 Retry & Transaction CSV Ledger (v42 — 2026-12-20)

- Extended `emptyLegacy`, `legacyValue()`, and `hydrateLegacy()` in `demo/app-engine.js` so `v37Executions`, `v37Lessons`, `adminTaxonomyQueue`, `v40Transactions`, `auditLog`, and `v38StressId` are persisted directly to the project's SQLite database via `PUT /api/workspace/legacy`.
- Added automatic single retry on HTTP `409` revision conflicts in `saveSection()`.
- Added `window.pvptV42` with CSV transaction log export (`v42ExportTxCsv`) and 1-click SQLite database rebuild/migration (`v42MigrateAndRebuildDb5000B`) to synchronize existing workspaces to the 5,000B Toman baseline.
- Added Playwright regression test **T23**.
