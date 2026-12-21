# PVPT v20–v22 Automated E2E Test Suite (Playwright / Chromium)

## Prerequisites (Windows / Node.js)
```powershell
npm install -D @playwright/test --legacy-peer-deps
npx playwright install chromium
```

## Run Tests
1. Start your local PVPT Express + SQLite server (default `http://localhost:3000`).
2. Run the suite:
```powershell
npx playwright test --reporter=list
```
Or with a custom port:
```powershell
.\tests\e2e\run-smoke.ps1 -BaseUrl "http://localhost:5173"
```

## Scenarios Covered (T1–T10)
- **T1:** Home Page zero console errors, RTL direction, sidebar order, live WBS KPIs.
- **T2:** `محصولات` 3-column cascading hierarchy + all 7 execution tabs (`لیست پروژه‌ها`, `تعهدات`, `نقاط عطف`, `WBS`, `BOM و Cell`, `مسیر و فعالیت`, `سفارش و اجرا`).
- **T3:** `محصولات` CRUD modals (`+ تعریف جدید` product/project) + SQLite reload persistence + cleanup.
- **T4:** `گزارشات` 3-pillar EVM cards, cascading filters, live Snapshot capture, chart toggle, and UTF-8 BOM CSV export.
- **T5:** `گزارشات` TECO governance warning deep-link to `محصولات → سفارش و اجرا`.
- **T6:** `پروژه‌ها` WBS/EVM matrix, 1404 schedule filters, milestones, and orders.
- **T7:** `تصمیم‌های مدیریتی` feasible-only modal, ledger, status cycling, and CSV export.
- **T8 & T9:** `مدیریت چالش` & `راهکارها` 5M filter, modals, and CSV exports.
- **T10:** 3-cartable role guardrails (`ceo` / `manager` / `expert`) and `dark` / `light` / `factory` theme persistence.

- **T11–T14:** `نقشه ریسک و ارزش`, `فرصت‌های مداخله`, `منابع و ظرفیت` (modal + CSV), and `دانش و تجربه` (lesson modal + CSV).
