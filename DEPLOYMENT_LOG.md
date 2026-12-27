# PVPT — Deployment & Recursive Development Log (`MANG_08`)

این فایل سند مرجع استقرار، وضعیت پایگاه داده و زنجیرهٔ توسعهٔ بازگشتی (Recursive) سامانه **PVPT (PARS Value Protection Tower)** در مخزن `MANG_08` است. هر عامل توسعه (AI Agent / Developer) پیش از اعمال هر تغییر باید این فایل را بخواند و پس از تأیید هماهنگ‌کننده، نتیجهٔ گام جدید را در پایین همین سند ثبت کند.

---

## ۱. مشخصات نسخه و معماری مرجع (Baseline)

| پارامتر | مقدار رسمی |
| :--- | :--- |
| **نام سامانه** | PVPT — PARS Value Protection Tower |
| **مخزن هدف** | `https://github.com/mtaghipourpars-dotcom/MANG_08` |
| **نسخهٔ فعلی کد و اسکیما** | `v42.2.0` |
| **مبنای فروش سالانه سبد** | `5,000.0` میلیارد تومان (`7` پروژه / `16` سفارش ساخت `PO`) |
| **نرخ هزینهٔ خواب سرمایه و تأمین مالی** | `45%` سالانه (با شبیه‌سازی استرس تحریم و تورم) |
| **موتور پایگاه داده** | `SQLite (/api/workspace/legacy)` + `IndexedDB (pvpt_db_v40)` + `localStorage` |
| **نگاشت استاندارد ERP** | SAP S/4HANA (`MM, SD, PS, PP, QM, CO, DMS, Flexible Workflow`) |

---

## ۲. قوانین غیرقابل‌تغییر (Non-Negotiable Architecture Rules)

1. **ممنوعیت مطلق دادهٔ فیک و حدسی:** تولید هرگونه عدد، شاهد، وضعیت سفارش یا درس‌آموختهٔ ساختگی ممنوع است. در نبود داده، وضعیت `DATA_REQUIRED` یا `UNVERIFIED` نمایش داده شود.
2. **گیت پیشرفت واقعی (`TECO + شاهد`):** تنها سفارش‌های دارای وضعیت `TECO` و شاهد معتبر مجاز به افزایش پیشرفت فیزیکی حاکمیتی و بازمحاسبهٔ `EV / SPI / CPI / NEP` هستند.
3. **مدل هیبریدی ۵M:** تفکیک قطعی `impacted_resource_id` (محل وقوع؛ عمدتاً `Machine/Material`) از `root_5m_domain` (ریشهٔ واقعی ۵M) با مسیریابی خودکار به معاونت مالک ریشه.
4. **گزینهٔ کنترل‌شدهٔ «سایر» (`OTHER`):** ثبت با عنوان و شاهد اجباری و ارسال به صف `PENDING_ADMIN_TAXONOMY` برای ارتقای نسخه‌دار توسط ادمین سیستم.
5. **چرخهٔ بستهٔ ۳ صفحه:** ارتباط زنده بین `issues` (ثبت چالش + پیشنهاد هوشمند درس‌آموخته) ↔ `solutions` (انتخاب چندگزینه‌ای راهکار در صف مدیر/مدیرعامل + کارتابل اجرای کارشناس) ↔ `memory` (بانک درس‌آموخته‌های قابل پیشنهاد مجدد).
6. **تراکنش‌ها و پایداری:** تمام جداول (`wbsRecords`, `issues`, `solutions`, `v37Executions`, `v37Lessons`, `adminTaxonomyQueue`, `v40Transactions`, `auditLog`, `decisions`, `v38StressId`) باید در SQLite ذخیره و پس از `Reload` بازیابی شوند (`Auto-409 Retry`).
7. **تمیزی کارتابل مدیرعامل:** در صفحهٔ اصلی مدیرعامل (`#homePage`)، بنر «هشدار بحرانی» و پنل «پایش کلان اقتصادی...» حذف شده‌اند و نباید بازگردانده شوند.

---

## ۳. وضعیت گام‌های توسعهٔ بازگشتی (Recursive Gates)

| گام | عنوان گام | وضعیت | گیت صحه‌گذاری | حکم هماهنگ‌کننده |
| :---: | :--- | :---: | :--- | :---: |
| **گام ۱** | معماری دیتابیس، SQLite/IDB و دفتر تراکنش‌ها | تکمیل‌شده (`v42`) | پایداری پس از `Reload` + لاگ `TX-*` + `CSV/JSON` | `APPROVED` |
| **گام ۲** | مدل هیبریدی ۵M، RACI و صف ادمین «سایر» | تکمیل‌شده (`v36/v42`) | الزام شاهد برای `OTHER` + ارجاع معاونت | `APPROVED` |
| **گام ۳** | انتخاب چندگزینه‌ای راهکار و کارتابل اجرای کارشناس | تکمیل‌شده (`v37/v41`) | قفل `TECO` بدون شاهد + همگام‌سازی واکنشی | `APPROVED` |
| **گام ۴** | بانک درس‌آموخته‌ها و پیشنهاد هوشمند در چالش‌ها | تکمیل‌شده (`v37/v42`) | اعمال تک‌کلیکی روی فرم + افزایش `usage_count` | `APPROVED` |
| **گام ۵** | کالیبراسیون ۵,۰۰۰ میلیارد تومان و تمیزی داشبورد مدیرعامل | تکمیل‌شده (`v38/v39`) | جمع فروش ۵,۰۰۰ م.ت + انحراف ۱۰۰٪ `PLAN` | `APPROVED` |
| **گام ۶** | تست سرتاسری (Playwright `T1–T23`) و استقرار در `MANG_08` | تکمیل‌شده (تأییدشده) | `19/19` تست (`T1–T23`) سبز روی Chromium + SQLite واقعی | `APPROVED` |
| **گام ۷** | اجرای زنده روی پورت `3000` و راستی‌آزمایی `Auto-409 Retry` و ۷ خط قرمز | **تست‌شده — در انتظار تأیید نهایی** | پورت `3000` زنده + `Auto-409` + ری‌استارت + `19/19` سبز | `PENDING_SIGNOFF` |
| **گام ۸** | **Release `v42.1.0` — Demo Polish & Cloudflare Readiness** | تکمیل‌شده (تأییدشده فنی) | `0` ارجاع `36%` + `6 deviated / 1 healthy` + `19/19` Playwright + `7/7` UAM + Cloudflare Proxy سبز | `APPROVED` |
| **گام ۹** | **Release `v42.2.0` — Demo-Path Integrity, Numeric Reconciliation & RTL/Bidi Polish** | تکمیل‌شده (تأییدشده فنی) | ماتریس ریسک `۲+۲+۲+۱=۷` + `۵ از ۸ تعهد` + `SPI ۰.۸۱` / `CPI ۰.۷۱` + `20/20` Playwright (`T1–T24`) + `7/7` UAM + `0` خطای کنسول | `PENDING_SIGNOFF` |

---

## ۴. گزارش استقرار (Deployment History)

### `2026-12-20` — Release `v42.0.0` (Initial Baseline for `MANG_08`)
- **تغییرات اصلی:**
  - افزودن تمام جداول جدید (`v37Executions`, `v37Lessons`, `adminTaxonomyQueue`, `v40Transactions`, `auditLog`, `v38StressId`) به `emptyLegacy` برای ذخیرهٔ مستقیم در SQLite.
  - افزودن `Auto-409 Retry` در `saveSection()`، خروجی `CSV` دفتر تراکنش‌ها و دکمهٔ بازسازی یک‌کلیکی دیتابیس روی مبنای ۵,۰۰۰ میلیارد تومان.
  - حفظ تمیزی صفحهٔ اصلی مدیرعامل و انتخاب چندگزینه‌ای راهکار در صف ابلاغ مدیر/مدیرعامل.
- **تست‌های رگرسیون تعریف‌شده:** `T1` تا `T23` در `tests/e2e/pvpt-cockpit.spec.mjs`.
- **اقدام بعدی برای Agent / توسعه‌دهنده:** خواندن این فایل، اجرای تست‌های `Playwright`، رفع هرگونه خطای احتمالی به‌صورت بازگشتی، و ثبت گزارش گام جدید در همین بخش.

### `2026-12-20` — گام ۶: تست سرتاسری Playwright (`T1–T23`) و رفع بازگشتی ۳ باگ بحرانی (`APPROVED`)
- **نتیجهٔ اجرای اولیه (خط مبنا روی کامیت `be9ba01`):** `8 PASS / 11 FAIL` از `19` تست (`T1–T23`).
- **۳ علت ریشه‌ای شناسایی و رفع‌شده:**
  1. **بازگشت بی‌نهایت در ذخیره (`demo/app-engine.js`):** `commitLegacy` تابع `v40PersistDatabase` را صدا می‌زد و `v40PersistDatabase` دوباره `window.PVPT.saveModal()` (`commitLegacy`) را اجرا می‌کرد؛ موجب قفل شدن ذخیره‌سازی در `T3, T7, T8/T9, T11–T14, T15, T21`. رفع شد با پارامتر `{ skipSqlSave: true }` در فراخوانی از `commitLegacy` و فراخوانی مستقیم `save()` در حالت مستقل.
  2. **بلعیده شدن رویداد `submit` مودال‌ها (`demo/app-engine.js`):** شنوندهٔ قدیمی `submit` در فاز capture (خط `3663`) با `e.stopImmediatePropagation()` فرم‌های `v20-modal-*`, `v21-modal-*`, `v22-modal-*`, `v24-modal-*` را متوقف می‌کرد. استثنای این ۴ پیشوند افزوده شد.
  3. **عدم تطابق کلید `product_id` در `v20AllProjects` (`demo/app-engine.js`):** مقدار `wFirst?.product_id` (کد کوتاه WBS مثل `P-WIND-001`) جایگزین شناسهٔ رسمی کاتالوگ (`PUB-WIND-MWT2.5-103-G-I`) می‌شد و در تب `محصولات` پروژهٔ `P-1412` دیده نمی‌شد (`T2`). رفع شد با اولویت‌دهی به شناسهٔ موجود در `v20CatalogProducts()`.
- **هم‌راستاسازی آزمون‌های قدیمی با قراردادهای تصویب‌شده (`tests/e2e/pvpt-cockpit.spec.mjs`):**
  - `T1`: ترتیب ۴ آیتم اول منوی مدیرعامل منطبق با `v26` (`['home', 'decisions', 'risk', 'value_reports']`).
  - `T17–T19`: انتخاب کارتابل `manager` پیش از ورود به `issues` (مطابق `v26`) و تطبیق شمارش `4` فیلد استپر بصری `v35` در `T17`.
- **نتیجهٔ اجرای نهایی روی SQLite واقعی (`node server.js` + Chromium):** **`19 passed / 0 failed` (`FINAL_EXIT=0`، مدت `1.1m`)** با `0` خطای کنسول/صفحه و ثبت واقعی در جداول SQLite (`workspaces: 19`, `workspace_sections: 8`, `workspace_changes: 16`).
- **محدودیت ثبت‌شده:** فایل `tests/e2e/run-smoke.ps1` مخصوص Windows PowerShell است؛ در لینوکس معادل آن با `playwright.config.mjs` اجرا شد. پوشهٔ `.agents/skills` نیز در مخزن `MANG_08` موجود نیست (`validate-agent-skills.mjs`).
- **حکم هماهنگ‌کننده:** `APPROVED` (تأییدشده توسط کاربر؛ انتقال به گام ۷).

### `2026-12-20` — گام ۷: استقرار زنده روی پورت `3000`، تست `Auto-409 Retry`، ری‌استارت و صحه‌گذاری ۷ خط قرمز (`PENDING_SIGNOFF`)
- **تغییرات اعمال‌شده (`package.json`):** تغییر اسکریپت `dev` به `PORT=3000 node server.js` و `start` به `node server.js`؛ راه‌اندازی مجدد سرور پیش‌نمایش و سرو مستقیم سامانه `PVPT v42.0.0` روی پورت `3000`.
- **نتایج راستی‌آزمایی زنده (`http://127.0.0.1:3000`):**
  - **سلامت سرور:** `/api/health` → `200 OK` (`storage: "sqlite"`) و `/` → `demo/index.html` (`PVPT`).
  - **قانون ۱ (تمیزی و نبود دادهٔ نامعتبر):** `0` خطای غیرمنتظره و بدون `NaN`/`undefined` در `#homePage`.
  - **قانون ۲ (گیت `TECO + شاهد`):** `16` سفارش ساخت (`tecoNoEv: 1`, `tecoWithEv: 6`, `chainOk: true`).
  - **قوانین ۳، ۴ و ۵ (۵M هیبریدی، صف ادمین، چرخهٔ بسته):** بنر هیبریدی ۵M، صف ادمین `PENDING_ADMIN_TAXONOMY`، نوار چرخهٔ بسته، پنل پیشنهاد درس‌آموخته (`recCount >= 1`) و نگاشت SAP (`10` ردیف) همگی فعال و تأیید شدند.
  - **قانون ۶ (`Auto-409 Retry` + پایداری پس از ری‌استارت):** برخورد واقعی مرورگر با `409 revision_conflict` (`saw409: true`)، retry خودکار موفق (`sawRetry200: true`)، بازیابی پس از `Reload` (`foundInTx: true`, `21` کلید پایدار) و بازیابی کامل پس از توقف و اجرای مجدد سرور SQLite (`rev=1`, `v38StressId=STRESS_15`, `tx=TX-RESTART-1`).
  - **قانون ۷ (تمیزی `#homePage` + مبنای ۵٬۰۰۰ م.ت و ۴۵٪):** `alerts: 0`, `macros: 0`, `totalSales: 5000`, `carry_rate: 0.45`, `deviatedProjects: 7/7`, `portfolioCpi: 0.7`, `avgSpi: 0.78`.
  - **رگرسیون کامل روی پورت `3000` زنده:** **`19 passed / 0 failed` (`LIVE_EXIT=0`، `1.1m`)**.
- **وضعیت گیت:** در انتظار تأیید نهایی هماهنگ‌کننده (`Orchestrator Sign-Off`) و همگام‌سازی/Push به مخزن `MANG_08`.

### `2026-12-25` — گام ۸: Release `v42.1.0` — Demo Polish & Cloudflare Readiness (`PENDING_SIGNOFF`)
- **بسته‌های کاری اجراشده (`WP-1` تا `WP-6`):**
  - **WP-1 (یکسان‌سازی نرخ خواب سرمایه `36%` → `45%`):** جایگزینی ارجاعات ایستا و همگام‌سازی پویا از `v38GetActiveStress().carry_rate` در `demo/index.html`, `demo/app-engine.js`, `data/pvpt_5m_issue_chain_catalog.json`, `data/pvpt_master_and_state_db.json` و ثبت یادداشت تطبیق در `ARCHITECTURE_FINAL.md`. نتیجه اسکن: `ZERO_STALE_36_FOUND`.
  - **WP-2 (کالیبراسیون تضاد سبد روی `5,000.0` م.ت):** تغییر فقط `PRJ-MOTOR-01` (`PO-MOTOR-01`) به وضعیت سالم (`TECO`, `has_evidence: true`, `delay_days: 0`, `actual_cost_m: 136.0`, `SPI=1.00`, `CPI=1.04`, `carryingCost=0.0`, `NEP=+74.0`) در `data/pvpt_master_and_state_db.json` (هر دو بخش) و `PVPT_WBS_REPOSITORY`؛ حفظ تضاد پروژه‌های پرارزش (`P-1405`: `sales=1,650`, `gov=69.0%`, `carry=31.2`, `NEP=-18.7`; `P-1398`: `sales=1,150`, `gov=96.3%`, `carry=17.8`, `NEP=+231.1`) و کل سبد (`totalSales=5000.0`, `totalCarry=88.4`, `totalNep=110.4`, `portfolioCpi=0.71`, `avgSpi=0.8`, `deviatedProjects=6`, `healthyProjects=1`). به‌روزرسانی `T20` در `tests/e2e/pvpt-cockpit.spec.mjs`.
  - **WP-3 (سازگاری Cloudflare Proxy / Workers / Tunnel):** افزودن `PVPT_TRUST_PROXY` در `server.js` (پیش‌فرض `2`)، ارتقای `isTrustedSameOrigin(request)` با `PVPT_ALLOWED_ORIGINS` و هدرهای `X-Forwarded-Host` / `X-Forwarded-Proto` و `Referer` در `server/uam-router.js`، تنظیم پویای فلگ‌های کوکی HTTPS (`secure`, `sameSite: 'none'`, `partitioned`) و افزودن هدرهای `Cache-Control`, `CDN-Cache-Control`, `Cloudflare-CDN-Cache-Control` برای `/api` و HTML.
  - **WP-4 (حفاظت `/docs` و پاک‌سازی متادیتا):** قفل `/docs` (`PVPT_HIDE_DOCS === 'true'` → `404`, در غیر این صورت `requireAuth`)، به‌روزرسانی عنوان `index.html` به `PVPT — سامانه حفاظت از ارزش پارس`، نام بسته در `package.json` به `pvpt-management-cockpit`، افزودن یادداشت رانتایم فعال در `README.md` و ارتقای نسخه `window.pvptV42.version` به `42.1.0`.
  - **WP-5 (مستندسازی و پیکربندی):** به‌روزرسانی `.env.example` و ایجاد `docs/CLOUDFLARE_DEPLOYMENT.md`.
- **نتایج راستی‌آزمایی (`WP-6`):**
  - `node --test tests/unit/uam.test.mjs` → **`7 pass / 0 fail`** (`1178.76ms`).
  - تست Cloudflare Proxy (پورت ایزوله `4190`, `PVPT_AUTH_MODE` فعال, `PVPT_TRUST_PROXY=2`, `PVPT_ALLOWED_ORIGINS=https://management.sarang3s.com`, `PVPT_HIDE_DOCS=true`): `/api/health` → `200` با هدرهای `no-store` و `authEnabled: true`، کوکی HTTPS با `HttpOnly; Secure; Partitioned; SameSite=None`، درخواست `PUT` هم‌مبدأ → `200`، درخواست `Origin: https://evil.example.com` → `403 cross_origin_write`، `/docs/...` → `404`، `/` → `Cache-Control: no-cache, must-revalidate`, `CDN-Cache-Control: no-cache`.
  - Playwright E2E (`T1–T23` روی پورت ایزوله `4191`, `PVPT_AUTH_MODE=disabled`): **`19 passed (57.3s)` / `0 failed` / `0` خطای کنسول**.
  - بازسازی تک‌کلیکی `window.pvptV42.rebuildDb5000B()` (پورت ایزوله `4192`): `version: "42.1.0"`, `totalSales: 5000`, `carryRate: 0.45`, `deviatedProjects: 6`, `healthyProjects: 1`, `portfolioCpi: 0.71`, `totalCarry: 88.4`, `totalNep: 110.4`, `homeCarryRate: "۴۵٪"`.
- **مغایرت‌ها و مشاهدات ثبت‌شده:**
  - فایل `data/mvp_master_data_seed.json` در مخزن وجود ندارد؛ دادهٔ بذر فعال در `data/pvpt_master_and_state_db.json` و `PVPT_WBS_REPOSITORY` همگام‌سازی شد.
  - روی پورت زندهٔ پیش‌نمایش `3000`، `/api/health` هدرهای Cloudflare (`no-store`) را برمی‌گرداند اما مقدار `"authEnabled":false` گزارش شد (به‌دلیل پیکربندی محیط پیش‌نمایش؛ در استقرار Cloudflare باید `PVPT_AUTH_MODE=enabled` و `PVPT_HIDE_DOCS=true` ست شود).
- **وضعیت گیت:** آمادهٔ تأیید نهایی (`Orchestrator Sign-Off`) و انتشار پشت Cloudflare.

### `2026-12-26` — گام ۹: Release `v42.2.0` — Demo-Path Integrity, Numeric Reconciliation & RTL/Bidi Polish (`PENDING_SIGNOFF`)
- **بسته‌های کاری اجراشده (`WP-1` تا `WP-5`):**
  - **WP-1 (یکپارچه‌سازی عددی Single-Source-of-Truth روی `#homePage`):**
    - افزودن `computePortfolioAggregate()` به‌عنوان تابع مشترک بین `#homePage` و `گزارشات کلان و سه‌گانه` (`value_reports`) جهت حذف کامل انحراف گردکردن (`SPI: ۰.۸۱`, `CPI: ۰.۷۱`, `NEP: ۱۱۰ م.ت`, `خواب سرمایه: ۸۸.۴ م.ت`, `TECO+شاهد: ۷/۱۶`).
    - افزودن `computeHomeRiskProfile()` و `renderHomeRiskScatterAndKpis()` جهت رندر پویای حباب‌ها و ۴ شمارنده راهنمای ماتریس ریسک از همان آرایه `7` پروژه زنده: **بحرانی `۲` (`P-1405`, `P-1398`) + پرریسک `۲` (`P-1412`, `P-1401`) + نیازمند توجه `۲` (`P-1395`, `PRJ-BUSD-01`) + مطلوب `۱` (`PRJ-MOTOR-01`) = `۷`**.
    - هم‌ترازی کامل کارت `۱` (`۲,۸۸۰ میلیارد تومان` · `۴ پروژه بحرانی / پرریسک`)، کارت `۲` (`۱,۱۸۰ میلیارد تومان` · `۲ مرحله وصول معوق`) و کارت `۳` (`۴ پروژه در معرض ریسک` · **`۵ از ۸ تعهد`** بر مبنای `8` شناسه `commitment_id` یکتا در WBS).
  - **WP-2 (شفاف‌سازی برچسب‌های مدیریتی و CFO):**
    - تغییر `ارزش محقق‌شده` به **`ارزش فروش محقق‌شده`** در `#homePage` و `value_reports`.
    - تغییر زیرنویس کارت `پیشرفت هزینه` به **`شاخص CPI بر مبنای بهای تمام‌شده (EV / AC)`**.
    - تغییر برچسب روزها در `چالش‌های کلیدی سازمانی` از `بحرانی · X روز` به **`اثر تأخیر: X روز`** جهت رفع ابهام با محور X ماتریس (`PNR`).
  - **WP-3 (ارقام فارسی یکپارچه و ایزوله‌سازی Bidi):**
    - افزودن `pvptToFaDigits()`، `pvptFmtNum()` و `pvptFormatBidiHtml()` و قاعده CSS `.pvpt-bidi-code { direction: ltr; unicode-bidi: isolate; display: inline-block; }`.
    - یکسان‌سازی تمام ارقام KPIها، درصدها، راهنمای ماتریس، زنگ اعلان و کارت‌های مدیریتی/کارشناسی به ارقام فارسی؛ حفظ کدهای فنی در `<bdi dir="ltr" class="pvpt-bidi-code">` (`۱۲` گره `bdi` تأییدشده در `#homePage`).
  - **WP-4 (سخت‌سازی مسیر طلایی دمو):**
    - افزودن `key_resource_id` و `evidence_ref` به جستجوی سراسری (`#globalSearchInput`) تا جستجوی `MACH-TEST-01` نتیجه زنده برگرداند.
    - رفع شرط مقداردهی اولیه `db.issues` خالی در هندلرهای `v34`, `v35` و `v37-approve-dispatch`.
    - ارتقای `window.pvptV42.version` به `'42.2.0'` و افشای `getHomeRiskProfile` و `getPortfolioAggregate`.
  - **WP-5 (رگرسیون `T1–T24` و صحه‌گذاری):**
    - افزودن **`T24`** (`v42.2 Golden Demo Path, Home Reconciliation & RTL/Bidi Polish`) به `tests/e2e/pvpt-cockpit.spec.mjs`.
- **نتایج دقیق تست‌ها:**
  - `node --check demo/app-engine.js` → `JS_SYNTAX_OK`.
  - اسکن `36%` / `۳۶٪` / `0.36` → `ZERO_STALE_36_FOUND`.
  - `node --test tests/unit/uam.test.mjs` → **`7 pass / 0 fail`** (`1196.28ms`).
  - تست Cloudflare Proxy (پورت ایزوله `4190`, `PVPT_AUTH_MODE=enabled`, `PVPT_TRUST_PROXY=2`, `PVPT_ALLOWED_ORIGINS=https://management.sarang3s.com`, `PVPT_HIDE_DOCS=true`): `/api/health` → `200` (`no-store` + `authEnabled: true`)، `/` → `no-cache, must-revalidate`، `/docs/...` → `404`، کوکی HTTP (`HttpOnly; SameSite=Lax`)، کوکی HTTPS (`pvpt_auth_session` و `pvpt_workspace`: `HttpOnly; Secure; Partitioned; SameSite=None`)، `Origin: https://evil.example.com` → `403 cross_origin_write`.
  - Playwright E2E زنده روی پورت `3000` (`T1–T24`): **`20 passed (1.1m)` / `0 failed` / `0` خطای کنسول**.
  - راستی‌آزمایی `rebuildDb5000B()` → `totalSales: 5000`, `carry_rate: 0.45`, `7` پروژه (`6` دارای انحراف / `1` سالم), `legend: ۲+۲+۲+۱=۷`, `comm: ۵ از ۸ تعهد`, `PAGE_ERRORS: 0`.
- **وضعیت گیت:** آمادهٔ ارائه مدیریتی و تأیید نهایی (`Orchestrator Sign-Off`).


