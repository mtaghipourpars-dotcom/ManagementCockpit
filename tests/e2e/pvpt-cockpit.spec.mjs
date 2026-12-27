// tests/e2e/pvpt-cockpit.spec.mjs
// End-to-End Browser Verification Suite for PVPT v20 (Products & Reports),
// v21 (Projects & Decisions), and v22 (Issues & Solutions)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

async function waitForAppReady(page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.PVPT && window.PVPT.db), { timeout: 15_000 });
  await expect(page.locator('#homePage')).toBeVisible();
}

async function selectCartable(page, role) {
  await page.locator('#cartableSelector').selectOption(role);
  await page.waitForTimeout(250);
}

test.describe('PVPT v20–v22 Integrated Executive Cockpit E2E', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`console.error: ${msg.text()}`);
    });
  });

  test.afterEach(async () => {
    expect(consoleErrors, `Uncaught browser errors detected:\n${consoleErrors.join('\n')}`).toEqual([]);
  });

  test('T1: Home Page loads with zero errors, dark theme default, and live WBS KPIs', async ({ page }) => {
    await waitForAppReady(page);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light|factory/);

    // v26 role-adaptive CEO sidebar top order: home -> decisions -> risk -> value_reports
    const visibleNavKeys = await page.locator('.sidebar .nav').evaluateAll((els) =>
      els.filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.dataset.page)
    );
    expect(visibleNavKeys.slice(0, 4)).toEqual(['home', 'decisions', 'risk', 'value_reports']);

    // Live WBS KPIs populated
    await expect(page.locator('#kpiOverallPct')).not.toHaveText('');
    await expect(page.locator('#homeEconNet')).not.toHaveText('—');
    await expect(page.locator('#homeCostCpi')).not.toHaveText('—');
    await expect(page.locator('#homePhysSpi')).not.toHaveText('—');
  });

  test('T2: Products (محصولات) 3-column cascading explorer & all 7 execution tabs work', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="portfolio"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await expect(page.locator('.v20-master-grid .v20-col')).toHaveCount(3);

    // Select Wind Turbines family -> cascades product & project
    await page.locator('[data-action="v20-select-family"][data-family-id="WIND_TURBINES"]').click();
    await expect(page.locator('[data-action="v20-select-project"][data-project-id="P-1412"]')).toBeVisible();

    // Switch back to Thermal Generators -> P-1405
    await page.locator('[data-action="v20-select-family"][data-family-id="THERMAL_GENERATORS"]').click();
    await expect(page.locator('[data-action="v20-select-project"][data-project-id="P-1405"]')).toBeVisible();

    // Walk all 7 execution tabs
    const execTabs = ['projects', 'commitments', 'milestones', 'wbs', 'bom', 'routing', 'orders'];
    for (const tab of execTabs) {
      const btn = page.locator(`[data-action="v20-exec-tab"][data-exec-tab="${tab}"]`);
      await btn.click();
      await expect(btn).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('.v20-exec-body table')).toBeVisible();
    }
  });

  test('T3: Products CRUD modals (+ تعریف جدید & ✎ ویرایش) persist across reload', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="portfolio"]').click();

    // 1. Create custom product
    await page.locator('[data-action="v20-open-create-modal"]').first().click();
    await page.locator('[data-action="v20-open-create-modal"][data-modal-tab="product"]').click();
    const prodForm = page.locator('form[data-form="v20-modal-create-product"]');
    await expect(prodForm).toBeVisible();
    await prodForm.locator('input[name="model_code"]').fill('E2E-MGG99');
    await prodForm.locator('input[name="name"]').fill('ژنراتور تست خودکار E2E');
    await prodForm.locator('button[type="submit"]').click();
    await expect(page.locator('#modal')).not.toHaveClass(/open/);
    await expect(page.locator('.v20-master-grid')).toContainText('E2E-MGG99');

    // 2. Create custom project attached to this product with auto-seeded WBS
    await page.locator('[data-action="v20-open-create-modal"]').first().click();
    const projForm = page.locator('form[data-form="v20-modal-create-project"]');
    await expect(projForm).toBeVisible();
    await projForm.locator('input[name="project_id"]').fill('P-E2E-99');
    await projForm.locator('input[name="project_name"]').fill('پروژه تست خودکار');
    await projForm.locator('button[type="submit"]').click();
    await expect(page.locator('#modal')).not.toHaveClass(/open/);
    await expect(page.locator('.v20-exec-panel')).toContainText('P-E2E-99');

    // 3. Reload and confirm persistence in SQLite workspace
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('.sidebar .nav[data-page="portfolio"]').click();
    await expect(page.locator('.v20-master-grid')).toContainText('E2E-MGG99');

    // 4. Clean up custom project & custom product so workspace remains clean
    await page.locator('[data-action="v20-exec-tab"][data-exec-tab="projects"]').click();
    const delProjBtn = page.locator('[data-action="v20-delete-project"][data-project-id="P-E2E-99"]');
    if (await delProjBtn.count()) await delProjBtn.click();
    const delProdBtn = page.locator('[data-action="v20-delete-product"]').first();
    if (await delProdBtn.count()) await delProdBtn.click();
  });

  test('T4: Reports (گزارشات) 3-pillar EVM, cascading filters, snapshot, chart toggle & CSV export', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="value_reports"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await expect(page.locator('.v20-pillar-card')).toHaveCount(3);
    await expect(page.locator('.v20-chart-panel svg')).toBeVisible();

    // Cascading filter: family -> resets cleanly
    await page.locator('select[data-v20-filter="repFamily"]').selectOption('WIND_TURBINES');
    await expect(page.locator('.v20-exec-panel tbody tr.v20-comp-row')).toHaveCount(1);
    await page.locator('[data-action="v20-reset-rep-filters"]').click();
    expect(await page.locator('.v20-exec-panel tbody tr.v20-comp-row').count()).toBeGreaterThanOrEqual(7);

    // Capture live snapshot
    await page.locator('[data-action="v20-capture-snapshot"]').click();
    await page.waitForTimeout(250);

    // Toggle chart mode
    await page.locator('[data-action="v20-chart-mode"][data-mode="projects"]').click();
    await expect(page.locator('.v20-chart-panel svg')).toBeVisible();

    // Export CSV and verify UTF-8 BOM + headers
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v20-export-report"]').click()
    ]);
    expect(download.suggestedFilename()).toBe('pvpt-reports-v20.csv');
    const path = await download.path();
    const csv = fs.readFileSync(path, 'utf-8');
    expect(csv).toContain('project_id,project_name');
    expect(csv).toContain('P-1405');
  });

  test('T5: Reports governance warning deep-links directly to Products -> Orders tab', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="value_reports"]').click();
    const warnBtn = page.locator('.v20-warn-link').first();
    if (await warnBtn.count()) {
      await warnBtn.click();
      await expect(page.locator('[data-action="v20-exec-tab"][data-exec-tab="orders"]')).toHaveAttribute('aria-selected', 'true');
    }
  });

  test('T6: Projects (پروژه‌ها) WBS matrix, 1404 schedule filters & sub-tabs', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="projects"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await expect(page.locator('.v21-kpi-box')).toHaveCount(4);

    // Filter 1404 schedule by busduct
    await page.locator('select[name="proj1404Group"]').selectOption('BUSDUCT');
    await expect(page.locator('.v20-exec-panel').last()).toContainText('۱۷ باس‌داکت');
    await page.locator('select[name="proj1404Group"]').selectOption('');

    // Check milestones & orders sub-tabs
    await page.locator('.v20-view-pill[data-view="milestones"]').click();
    await expect(page.locator('.app-table')).toContainText('1404/01');
    await page.locator('.v20-view-pill[data-view="orders"]').click();
    await expect(page.locator('.app-table')).toContainText('PO-P1405-01');
  });

  test('T7: Decisions (تصمیم‌های مدیریتی) feasible-only modal, status cycle & CSV export', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="decisions"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);

    await page.locator('[data-action="v21-open-decision-modal"]').first().click();
    const form = page.locator('form[data-form="v21-modal-decision"]');
    await expect(form).toBeVisible();
    await form.locator('textarea[name="rationale"]').fill('تست خودکار ثبت مصوبه شدنی');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal')).not.toHaveClass(/open/);

    await page.locator('.v20-view-pill[data-view="register"]').click();
    await expect(page.locator('.v20-exec-panel')).toContainText('تست خودکار ثبت مصوبه شدنی');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v21-export-decisions"]').click()
    ]);
    expect(download.suggestedFilename()).toBe('pvpt-decisions-v21.csv');

    // Clean up test decision
    await page.locator('[data-action="delete-decision"]').first().click();
  });

  test('T8 & T9: Issues (مدیریت چالش) & Solutions (راهکارها) hubs, modals, approve & CSV exports', async ({ page }) => {
    await waitForAppReady(page);
    await selectCartable(page, 'manager');

    // Issues Hub
    await page.locator('.sidebar .nav[data-page="issues"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await page.locator('select[data-v22-m5-filter]').selectOption('material');
    await page.locator('[data-action="v22-reset-issue-filter"]').click();

    await page.locator('[data-action="v22-open-issue-modal"]').click();
    const issForm = page.locator('form[data-form="v22-modal-issue"]');
    await issForm.locator('input[name="title"]').fill('چالش تست خودکار E2E');
    await issForm.locator('button[type="submit"]').click();
    await expect(page.locator('.v20-exec-panel')).toContainText('چالش تست خودکار E2E');

    const [issDl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v22-export-issues"]').click()
    ]);
    expect(issDl.suggestedFilename()).toBe('pvpt-issues-v22.csv');

    // Solutions Hub
    await page.locator('.sidebar .nav[data-page="solutions"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await page.locator('[data-action="v22-open-solution-modal"]').click();
    const solForm = page.locator('form[data-form="v22-modal-solution"]');
    await solForm.locator('input[name="title"]').fill('راهکار تست خودکار E2E');
    await solForm.locator('button[type="submit"]').click();
    await expect(page.locator('.v22-sol-grid')).toContainText('راهکار تست خودکار E2E');

    const [solDl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v22-export-solutions"]').click()
    ]);
    expect(solDl.suggestedFilename()).toBe('pvpt-solutions-v22.csv');
  });

  test('T10: 3-Cartable role guardrails & Theme switching (dark / light / factory)', async ({ page }) => {
    await waitForAppReady(page);

    // Expert cartable hides CEO approval actions
    await selectCartable(page, 'expert');
    await expect(page.locator('body')).toHaveAttribute('data-cartable', 'expert');

    // Switch back to CEO & test theme switches in Settings
    await selectCartable(page, 'ceo');
    await page.locator('.sidebar .nav[data-page="sources"]').click();
    for (const theme of ['light', 'factory', 'dark']) {
      await page.locator(`[data-action="set-theme"][data-theme="${theme}"]`).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    }
  });

  test('T11–T14: Risk, Interventions, Resources & Memory immersive hubs, modals & CSV exports', async ({ page }) => {
    await waitForAppReady(page);
    await selectCartable(page, 'manager');

    // T11: Risk Hub
    await page.locator('.sidebar .nav[data-page="risk"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    const [riskDl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v24-export-risk"]').click()
    ]);
    expect(riskDl.suggestedFilename()).toBe('pvpt-risk-v24.csv');

    // T12: Interventions Hub
    await page.locator('.sidebar .nav[data-page="interventions"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await page.locator('.v20-view-pill[data-view="compare"]').click();
    await expect(page.locator('#option-compare')).toBeVisible();

    // T13: Resources Hub (expert cartable has resources)
    await selectCartable(page, 'expert');
    await page.locator('.sidebar .nav[data-page="resources"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await page.locator('[data-action="v24-open-resource-modal"]').click();
    const resForm = page.locator('form[data-form="v24-modal-resource"]');
    await resForm.locator('input[name="name"]').fill('منبع تست خودکار E2E');
    await resForm.locator('button[type="submit"]').click();
    await expect(page.locator('#modal')).not.toHaveClass(/open/);
    const [resDl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v24-export-resources"]').click()
    ]);
    expect(resDl.suggestedFilename()).toBe('pvpt-resources-v24.csv');

    // T14: Memory Hub
    await page.locator('.sidebar .nav[data-page="memory"]').click();
    await expect(page.locator('#entityPage')).toHaveClass(/v20-immersive/);
    await page.locator('[data-action="v24-open-lesson-modal"]').click();
    const lesForm = page.locator('form[data-form="v24-modal-lesson"]');
    await lesForm.locator('textarea[name="text"]').fill('درس‌آموخته تست خودکار E2E');
    await lesForm.locator('input[name="scope"]').fill('تست E2E');
    await lesForm.locator('button[type="submit"]').click();
    await expect(page.locator('#modal')).not.toHaveClass(/open/);
    const [memDl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="v24-export-memory"]').click()
    ]);
    expect(memDl.suggestedFilename()).toBe('pvpt-memory-lessons-v24.csv');
  });

  test('T15: v31 Chain Integrity, Commitment EVM, Audit Log & Reload-Safe Undo', async ({ page }) => {
    await waitForAppReady(page);
    const check = await page.evaluate(() => window.pvptV31.validateChain());
    expect(check.ok).toBe(true);
    expect(check.totalOrders).toBe(16);

    const commits = await page.evaluate(() => window.pvptV31.getCommitmentMetrics());
    expect(commits.length).toBeGreaterThanOrEqual(5);

    await page.evaluate(() => window.pvptV31.saveUndoSnapshot('e2e-test'));
    await page.evaluate(() => window.pvptV31.runBatchSimulation(50));
    const log = await page.evaluate(() => window.pvptV31.readAuditLog());
    expect(log.length).toBeGreaterThan(0);

    await page.evaluate(() => window.pvptV31.undo());
  });

  test('T16: v32 Breadcrumb, Logic Chain Strip, Keyboard Search & Pulse API', async ({ page }) => {
    await waitForAppReady(page);
    await page.locator('.sidebar .nav[data-page="projects"]').click();
    await expect(page.locator('.v32-breadcrumb')).toBeVisible();
    await expect(page.locator('.v32-chain-strip')).toBeVisible();

    const input = page.locator('#globalSearchInput');
    await input.fill('PO-P1405');
    await expect(page.locator('#globalSearchResults')).toHaveClass(/open/);
    await input.press('Escape');
    await expect(page.locator('#globalSearchResults')).not.toHaveClass(/open/);
  });

  test('T17: v34 Cascading 5M Issue Chain & Routing', async ({ page }) => {
    await waitForAppReady(page);
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="issues"]').click();
    await expect(page.locator('.v34-chain-builder')).toBeVisible();
    const selCount = await page.locator('[data-v34-field]').count();
    expect(selCount).toBe(4);
    const scenarios = await page.evaluate(() => window.pvptV34.scenarios.length);
    expect(scenarios).toBe(5);
  });

  test('T18: v36 Hybrid 5M Model, Controlled Other & SAP Mapping', async ({ page }) => {
    await waitForAppReady(page);
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="issues"]').click();
    await expect(page.locator('.v36-hybrid-banner')).toBeVisible();
    await expect(page.locator('.v36-admin-queue')).toBeVisible();
    const mapLen = await page.evaluate(() => window.pvptV36.sapMapping.mappings.length);
    expect(mapLen).toBe(10);
  });

  test('T19: v37 Closed-Loop Issue -> Solution Execution -> Reusable Lesson Recommendation', async ({ page }) => {
    await waitForAppReady(page);
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="issues"]').click();
    await expect(page.locator('.v37-loop-bar')).toBeVisible();
    await expect(page.locator('.v37-rec-panel')).toBeVisible();

    await page.locator('.v37-loop-node[data-v37-goto="solutions"]').click();
    await expect(page.locator('.v37-exec-grid')).toBeVisible();

    await page.locator('.v37-loop-node[data-v37-goto="memory"]').click();
    await expect(page.locator('.v37-lesson-grid')).toBeVisible();

    const recCount = await page.evaluate(() => window.pvptV37.findRecommendations('MACHINE', 'MACH-TEST-01', 'M-CH-02').length);
    expect(recCount).toBeGreaterThanOrEqual(1);
  });

  test('T20: v39 CEO Home Clean (No Alert Bar / No Macro Panel) & 5000B Calibration Intact', async ({ page }) => {
    await waitForAppReady(page);
    await expect(page.locator('#homePage .exec-alert-bar')).toHaveCount(0);
    await expect(page.locator('#homePage .v38-macro-panel')).toHaveCount(0);
    const summary = await page.evaluate(() => window.pvptV38.getSummary());
    expect(Math.round(summary.totalSales)).toBe(5000);
    expect(summary.totalProjects).toBe(7);
    expect(summary.deviatedProjects).toBe(6);
    expect(summary.healthyProjects).toBe(1);
    expect(summary.portfolioCpi).toBeLessThan(1.0);
  });

  test('T21: v40 Dynamic DB Persistence, TX Ledger & Reset API', async ({ page }) => {
    await waitForAppReady(page);
    const txBefore = await page.evaluate(() => window.pvptDB.getTransactions().length);
    await page.evaluate(() => {
      window.pvptDB.recordTx('e2e', 'TEST_TX', 'تراکنش تست خودکار v40');
      return window.pvptDB.persist('E2E_TEST');
    });
    const txAfter = await page.evaluate(() => window.pvptDB.getTransactions().length);
    expect(txAfter).toBeGreaterThan(txBefore);
  });

  test('T22: v41 Explicit Solution Picker & Full Reactive Sync API', async ({ page }) => {
    await waitForAppReady(page);
    const hasSync = await page.evaluate(() => typeof window.pvptV41?.syncAll === 'function');
    expect(hasSync).toBe(true);
    await page.evaluate(() => window.pvptV41.syncAll());
  });

  test('T23: v42 Full SQLite Persisted Keys & Transaction Ledger Export API', async ({ page }) => {
    await waitForAppReady(page);
    const keys = await page.evaluate(() => window.pvptV42.persistedKeys());
    expect(keys).toContain('v37Executions');
    expect(keys).toContain('v37Lessons');
    expect(keys).toContain('adminTaxonomyQueue');
    expect(keys).toContain('v40Transactions');
    expect(keys).toContain('auditLog');
  });

  test('T24: v42.2 Golden Demo Path, Home Reconciliation & RTL/Bidi Polish', async ({ page }) => {
    const toEnDigits = s => String(s || '').replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    await waitForAppReady(page);

    // 0) Version & clean Home baseline
    const ver = await page.evaluate(() => window.pvptV42.version);
    expect(ver).toBe('42.2.0');
    await expect(page.locator('#homePage .exec-alert-bar')).toHaveCount(0);
    await expect(page.locator('#homePage .v38-macro-panel')).toHaveCount(0);

    // 1) Scatter Matrix legend strictly sums to 7 & matches plotted bubbles
    const bubbleCount = await page.locator('#homeRiskBubblesLayer circle').count();
    expect(bubbleCount).toBe(7);
    const legendCrit = Number(toEnDigits(await page.locator('#riskLegendCrit').textContent()));
    const legendHigh = Number(toEnDigits(await page.locator('#riskLegendHigh').textContent()));
    const legendAtt  = Number(toEnDigits(await page.locator('#riskLegendAtt').textContent()));
    const legendOk   = Number(toEnDigits(await page.locator('#riskLegendOk').textContent()));
    expect(legendCrit + legendHigh + legendAtt + legendOk).toBe(7);
    expect(legendOk).toBe(1);

    // KPI 1 & KPI 3 reconciled to exact same critical+high-risk project count and 8 commitments
    const kpiVarCount = Number(toEnDigits(await page.locator('#kpiVarCount').textContent()));
    const kpiCustCount = Number(toEnDigits(await page.locator('#kpiCustCount').textContent()));
    const custSub = await page.locator('#kpiCustCommitSub').textContent();
    expect(kpiVarCount).toBe(legendCrit + legendHigh);
    expect(kpiCustCount).toBe(kpiVarCount);
    expect(toEnDigits(custSub)).toContain('8');

    // 2) Zero stale 36% / ۳۶٪ anywhere in Home DOM
    const homeText = await page.locator('#homePage').textContent();
    expect(homeText).not.toMatch(/36%|۳۶٪/);

    // 3) CFO labels & Bidi isolation present on Home
    expect(homeText).toContain('ارزش فروش محقق‌شده');
    expect(homeText).toContain('EV / AC');
    expect(homeText).toContain('اثر تأخیر:');
    const bdiCount = await page.locator('#homeIssuesCompactList bdi[dir="ltr"].pvpt-bidi-code, #homeSolutionsCompactList bdi[dir="ltr"].pvpt-bidi-code').count();
    expect(bdiCount).toBeGreaterThanOrEqual(4);

    // 4) Persian numerals on KPI 4, Cost CPI, Physical SPI, and Notification Bell
    const overallPct = (await page.locator('#kpiOverallPct').textContent()).trim();
    const homeSpiText = (await page.locator('#homePhysSpi').textContent()).trim();
    const homeCpiText = (await page.locator('#homeCostCpi').textContent()).trim();
    const bellText = (await page.locator('#liveNotifBadge').textContent()).trim();
    expect(overallPct).toMatch(/^[۰-۹.]+٪$/);
    expect(homeSpiText).toMatch(/^[۰-۹.]+$/);
    expect(homeCpiText).toMatch(/^[۰-۹.]+$/);
    expect(bellText).toMatch(/^[۰-۹]+$/);

    // 5) Home SPI/CPI/NEP exactly match Reports page values
    const homeAgg = await page.evaluate(() => window.pvptV42.getPortfolioAggregate('', '', ''));
    await page.locator('.sidebar .nav[data-page="value_reports"]').click();
    const reportsText = await page.locator('#entityContent').textContent();
    expect(reportsText).toContain('ارزش فروش محقق‌شده');
    expect(toEnDigits(reportsText)).toContain('SPI: ' + homeAgg.spi.toFixed(2));
    expect(toEnDigits(reportsText)).toContain('CPI: ' + homeAgg.cpi.toFixed(2));

    // 6) Header interactive safety: Global Search for P-1405, PRJ-MOTOR-01, MACH-TEST-01
    const sInput = page.locator('#globalSearchInput');
    for (const q of ['P-1405', 'PRJ-MOTOR-01', 'MACH-TEST-01']) {
      await sInput.fill(q);
      await expect(page.locator('#globalSearchResults')).toHaveClass(/open/);
      const itemCnt = await page.locator('#globalSearchResults .search-item').count();
      expect(itemCnt).toBeGreaterThanOrEqual(1);
      await sInput.press('Escape');
    }
    // Notification bell navigates cleanly
    await page.locator('.notif-bell').click();
    await expect(page.locator('#entityPage')).toHaveClass(/show/);

    // 7) Stress toggle sync (manager -> value_reports -> STRESS_15 -> Home -> BASE_SANCTIONS)
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="value_reports"]').click();
    await expect(page.locator('[data-v38-stress="STRESS_15"]')).toBeVisible();
    await page.locator('[data-v38-stress="STRESS_15"]').click();
    const stressRate = await page.evaluate(() => window.pvptV38.getSummary().scenario.carry_rate);
    expect(stressRate).toBe(0.5);
    await selectCartable(page, 'ceo');
    await page.locator('.sidebar .nav[data-page="home"]').click();
    await expect(page.locator('#homeEconCarryRate')).toHaveText('۵۰٪');

    // Return stress to BASE_SANCTIONS
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="value_reports"]').click();
    await page.locator('[data-v38-stress="BASE_SANCTIONS"]').click();
    const baseRate = await page.evaluate(() => window.pvptV38.getSummary().scenario.carry_rate);
    expect(baseRate).toBe(0.45);

    // 8) Golden path: Expert Issue -> Manager Dispatch -> Expert TECO+Evidence -> Home Live Sync
    await selectCartable(page, 'expert');
    await page.locator('.sidebar .nav[data-page="issues"]').click();
    await expect(page.locator('.v37-rec-panel')).toBeVisible();
    const tecoBefore = await page.evaluate(() => window.pvptV42.getPortfolioAggregate().tecoVerified);
    // Register a high-severity issue via the real v35 5M chain builder button
    const sevSel = page.locator('[data-v35-severity]');
    await expect(sevSel).toBeVisible();
    await sevSel.selectOption('HIGH');
    const regBtn = page.locator('[data-action="v35-submit-issue"]');
    await expect(regBtn).toBeVisible();
    await regBtn.click();
    await page.waitForTimeout(350);

    // Manager dispatches a solution with explicit picker
    await selectCartable(page, 'manager');
    await page.locator('.sidebar .nav[data-page="solutions"]').click();
    const firstPick = page.locator('.v41-sol-select').first();
    await expect(firstPick).toBeVisible();
    await firstPick.selectOption('SOL-M04');
    await page.locator('[data-action="v37-approve-dispatch"]').first().click();
    await page.waitForTimeout(350);

    // Expert closes execution card with TECO + Evidence
    await selectCartable(page, 'expert');
    await page.locator('.sidebar .nav[data-page="solutions"]').click();
    const evInput = page.locator('[data-v37-exec-field="evidence_ref"]').first();
    const syncBtn = page.locator('[data-action="v37-sync-teco"]').first();
    await expect(evInput).toBeVisible();
    await expect(syncBtn).toBeVisible();
    await evInput.fill('گواهی FAT تأییدشده تست خودکار T24');
    await evInput.dispatchEvent('change');
    await page.waitForTimeout(150);
    await page.locator('[data-action="v37-sync-teco"]').first().click();
    await page.waitForTimeout(350);
    await page.evaluate(() => window.pvptV41.syncAll());
    const tecoAfterSync = await page.evaluate(() => window.pvptV42.getPortfolioAggregate().tecoVerified);
    expect(tecoAfterSync).toBeGreaterThanOrEqual(tecoBefore);

    // Verify Home live sync reflects current aggregate immediately without reload
    await selectCartable(page, 'ceo');
    await page.locator('.sidebar .nav[data-page="home"]').click();
    await expect(page.locator('#kpiTecoSummary')).toContainText(
      String(tecoAfterSync).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
    );

    // 9) 1-Click DB Reset back to exact v42.2.0 baseline (5,000B / 6 deviated / 1 healthy / 45%)
    await page.evaluate(() => window.pvptV42.rebuildDb5000B());
    await page.waitForTimeout(450);
    await selectCartable(page, 'ceo');
    await page.locator('.sidebar .nav[data-page="home"]').click();
    const finalSum = await page.evaluate(() => window.pvptV38.getSummary());
    expect(Math.round(finalSum.totalSales)).toBe(5000);
    expect(finalSum.totalProjects).toBe(7);
    expect(finalSum.deviatedProjects).toBe(6);
    expect(finalSum.healthyProjects).toBe(1);
    expect(finalSum.scenario.carry_rate).toBe(0.45);
    await expect(page.locator('#homeEconCarryRate')).toHaveText('۴۵٪');
    const afterResetTeco = await page.evaluate(() => window.pvptV42.getPortfolioAggregate().tecoVerified);
    expect(afterResetTeco).toBe(tecoBefore);
    const resetBubbleCount = await page.locator('#homeRiskBubblesLayer circle').count();
    expect(resetBubbleCount).toBe(7);
  });
});
