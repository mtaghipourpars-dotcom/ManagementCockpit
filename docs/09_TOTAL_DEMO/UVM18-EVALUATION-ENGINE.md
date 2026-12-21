# UVM-18 — Action vs No-Action Evaluation Engine

**Issue:** [#21](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/21)  
**Status (2026-12-13):** DEMO ENGINE DELIVERED (KEEP_SIMPLIFIED)  
**Module:** `server/uvm18-evaluation.js`  
**Tests:** `tests/unit/uvm18-evaluation.test.mjs` (10 assertions, pure Node — no Express/SQLite)

## Scope delivered

Pure deterministic evaluation engine for comparing **no-action** vs **action options**:

| Rule | Behavior |
|------|----------|
| EAC0 | `AC + ETC0` |
| EAC1 | `AC + ETC1 + SC` only when SC is **not** already included in ETC1 |
| Money vs days | Reported in separate arrays (`moneyEffects`, `dayEffects`) |
| Timing benefit | `amount × annualRate × recoveredDays / 365` when all known; else `UNKNOWN` (never zero-filled) |
| Shared collection | Deduped by `eventKey` — counted once |
| Feasibility first | Infeasible / deadline-breach options are `rankEligible: false` before ranking |
| Auto-approve | **Forbidden** (`policy.autoApprove: false`) |

## API (library)

```js
import { compareActionNoAction, evaluateOption, computeEac, timingBenefit } from '../server/uvm18-evaluation.js';

const report = compareActionNoAction({
  actualCost: 5000,
  etcNoAction: 10800,
  dataClass: 'DEMO_SYNTHETIC',
  options: [ /* OptionInput[] */ ],
});
```

## Not in this increment

- HTTP route wiring into `/api/total-demo` (optional follow-up)
- UI comparison table / drill-down (depends on engine output schema above)
- Real ROI rates, Monte Carlo, or AI optimization (pilot/deploy stages per issue)
- Changes to Main Page or fabrication of real PARS data

## Test command

```sh
node --test tests/unit/uvm18-evaluation.test.mjs
```

## Agent note

Implemented under AGENTS discipline: small pure module, explicit acceptance tests, no Main Page touch, DEMO_SYNTHETIC only.
