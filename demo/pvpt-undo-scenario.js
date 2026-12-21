/* =====================================================================
   PVPT — STANDALONE UNDO / ROLLBACK SCRIPT FOR ONE-CLICK SCENARIO (v29)
   Usage:
     1) Include this file after app-engine.js, OR paste into Browser Console (F12).
     2) Call: await window.pvptUndoOneClickScenario();
   ===================================================================== */
(function () {
  'use strict';

  const SCENARIO_ID = 'SCN-P1405-FAT-01';
  const ORDER_ID = 'PO-P1405-05';
  const ISSUE_ID = 'ISS-101';
  const SOLUTION_ID = 'SOL-104';
  const LESSON_ID = 'LES-104';

  async function pvptUndoOneClickScenario() {
    if (!window.PVPT || !window.PVPT.db) {
      throw new Error('PVPT database is not initialized yet.');
    }
    const db = window.PVPT.db;

    // 1. If a v29 backup snapshot exists in memory, restore it verbatim
    if (db._pvptScenarioBackup) {
      const bak = db._pvptScenarioBackup;
      db.wbsRecords = structuredClone(bak.wbsRecords);
      db.issues = structuredClone(bak.issues || []);
      db.solutions = structuredClone(bak.solutions || []);
      db.decisions = structuredClone(bak.decisions || []);
      db.lessons = structuredClone(bak.lessons || []);
      db.wbsTrendSnapshots = structuredClone(bak.wbsTrendSnapshots || []);
      delete db._pvptScenarioBackup;
      db.lastScenarioReport = null;
    } else {
      // 2. Deterministic fallback rollback (works even after page reload)
      if (Array.isArray(db.wbsRecords)) {
        const rec = db.wbsRecords.find(r => r.production_order_id === ORDER_ID);
        if (rec) {
          rec.order_status = 'REL';
          rec.has_evidence = false;
          rec.settled_after_teco = false;
          rec.plan_progress_pct = 40.0;
          rec.routing_actual_hours = 20;
          rec.actual_cost_m = 32.0;
          rec.delay_days = 15;
          rec.evidence_ref = 'در صف ایستگاه آزمون MACH-TEST-01';
        }
      }

      if (Array.isArray(db.issues)) {
        db.issues = db.issues.filter(i => i.id !== ISSUE_ID);
      }

      if (Array.isArray(db.solutions)) {
        db.solutions = db.solutions.filter(s => s.id !== SOLUTION_ID);
      }

      if (Array.isArray(db.decisions)) {
        db.decisions = db.decisions.filter(d => d.scenario !== SCENARIO_ID);
      }

      if (Array.isArray(db.lessons)) {
        db.lessons = db.lessons.filter(l => l.id !== LESSON_ID);
      }

      if (Array.isArray(db.wbsTrendSnapshots)) {
        db.wbsTrendSnapshots = db.wbsTrendSnapshots.filter(
          sp => !String(sp.reason || '').includes(SCENARIO_ID)
        );
      }

      db.lastScenarioReport = null;
    }

    // 3. Remove the v29 simulator bar from the DOM if present
    document.querySelectorAll('.v29-sim-bar').forEach(el => el.remove());

    // 4. Persist rolled-back state to SQLite workspace & refresh UI
    if (typeof window.PVPT.saveModal === 'function') {
      await window.PVPT.saveModal();
    }
    if (typeof window.PVPT.render === 'function') {
      const pageEl = document.getElementById('entityContent');
      if (pageEl && pageEl.dataset.appPage) {
        window.PVPT.render(pageEl.dataset.appPage, pageEl.dataset.appView);
      } else if (typeof window.openPage === 'function') {
        window.openPage('home', 'overview');
      }
    }

    console.info('[PVPT UNDO] Scenario', SCENARIO_ID, 'reverted cleanly.');
    return { ok: true, revertedScenario: SCENARIO_ID, orderRestored: ORDER_ID };
  }

  window.pvptUndoOneClickScenario = pvptUndoOneClickScenario;
})();
