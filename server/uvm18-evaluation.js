/**
 * UVM-18 — Action vs No-Action economic evaluation engine (pure, deterministic).
 * Demo scope KEEP_SIMPLIFIED. No auto-approval. Unknown financials stay explicit.
 *
 * Acceptance anchors (Issue #21):
 * - EAC0 = AC + ETC0
 * - EAC1 = AC + ETC1 + SC only when SC is not already inside ETC1
 * - Money and day effects reported separately
 * - Timing benefit = amount * annualRate * recoveredDays / 365 when inputs known
 * - Shared collection event counted once (dedupe)
 * - Donor-infeasible / deadline-breach options blocked before ranking
 */

export const ENGINE_ID = 'uvm18-evaluation';
export const ENGINE_VERSION = '1.0.0-demo';

function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function delta(a, b) {
  if (!isNum(a) || !isNum(b)) return null;
  return b - a;
}

/** Timing benefit educational formula. */
export function timingBenefit({ amount, annualRate, recoveredDays }) {
  if (!isNum(amount) || !isNum(annualRate) || !isNum(recoveredDays)) {
    return { value: null, status: 'UNKNOWN', reason: 'missing_amount_rate_or_days' };
  }
  const value = (amount * annualRate * recoveredDays) / 365;
  return { value, status: 'CALCULATED', unit: 'money', recoveredDays, amount, annualRate };
}

/** Dedupe shared collection events by eventKey (or commitmentId+type). */
export function dedupeCollectionEffects(effects) {
  const seen = new Set();
  const out = [];
  for (const row of effects || []) {
    if (row.type !== 'collection') {
      out.push({ ...row, deduped: false });
      continue;
    }
    const key = row.eventKey || `${row.commitmentId}::collection`;
    if (seen.has(key)) {
      out.push({ ...row, deduped: true, skippedInTotals: true });
      continue;
    }
    seen.add(key);
    out.push({ ...row, deduped: false, skippedInTotals: false });
  }
  return out;
}

export function computeEac({ actualCost: ac, etc, solutionCost: sc, scIncludedInEtc }) {
  if (!isNum(ac) || !isNum(etc)) {
    return { eac: null, status: 'UNKNOWN', formula: null };
  }
  if (scIncludedInEtc || !isNum(sc) || sc === 0) {
    return { eac: ac + etc, status: 'CALCULATED', formula: 'AC+ETC' };
  }
  return { eac: ac + etc + sc, status: 'CALCULATED', formula: 'AC+ETC+SC' };
}

/** Evaluate one option against no-action baseline. */
export function evaluateOption(input, option) {
  const dataClass = input.dataClass || 'DEMO_SYNTHETIC';
  const effects = dedupeCollectionEffects(option.effects || []);

  if (option.feasible === false) {
    return {
      optionId: option.id,
      title: option.title,
      dataClass,
      engine: ENGINE_ID,
      engineVersion: ENGINE_VERSION,
      status: 'BLOCKED_INFEASIBLE',
      blockerCodes: option.blockerCodes || ['NOT_FEASIBLE'],
      rankEligible: false,
      eac0: computeEac({ actualCost: input.actualCost, etc: input.etcNoAction, solutionCost: 0, scIncludedInEtc: true }),
      eac1: { eac: null, status: 'NOT_EVALUATED', formula: null },
      netMoney: null,
      dayEffects: [],
      moneyEffects: [],
      timing: { value: null, status: 'NOT_EVALUATED' },
      partialUnknown: true,
      evidence: { effects },
    };
  }

  const dayEffects = [];
  const moneyEffects = [];
  let timing = { value: null, status: 'UNKNOWN', reason: 'no_collection_row' };
  let partialUnknown = false;

  for (const row of effects) {
    if (row.skippedInTotals) continue;

    if (row.type === 'cost') {
      const d = delta(row.noAction, row.withAction);
      if (d === null) partialUnknown = true;
      moneyEffects.push({
        commitmentId: row.commitmentId,
        type: 'cost',
        noAction: row.noAction,
        withAction: row.withAction,
        delta: d,
        donorSide: Boolean(row.donorSide),
      });
      continue;
    }

    if (row.type === 'collection') {
      const recoveredDays = isNum(row.noAction) && isNum(row.withAction)
        ? row.noAction - row.withAction
        : null;
      if (recoveredDays === null || !isNum(row.amount) || !isNum(row.annualRate)) {
        partialUnknown = true;
        timing = {
          value: null,
          status: 'UNKNOWN',
          reason: 'collection_or_rate_unknown',
          commitmentId: row.commitmentId,
        };
      } else {
        timing = timingBenefit({
          amount: row.amount,
          annualRate: row.annualRate,
          recoveredDays,
        });
      }
      dayEffects.push({
        commitmentId: row.commitmentId,
        type: 'collection',
        noAction: row.noAction,
        withAction: row.withAction,
        recoveredDays,
        deadline: row.deadline ?? null,
        donorSide: Boolean(row.donorSide),
      });
      continue;
    }

    const recoveredDays = isNum(row.noAction) && isNum(row.withAction)
      ? row.noAction - row.withAction
      : null;
    if (recoveredDays === null) partialUnknown = true;
    const deadlineBreach = isNum(row.deadline) && isNum(row.withAction) && row.withAction > row.deadline;
    dayEffects.push({
      commitmentId: row.commitmentId,
      type: row.type,
      noAction: row.noAction,
      withAction: row.withAction,
      recoveredDays,
      deadline: row.deadline ?? null,
      deadlineBreach: Boolean(deadlineBreach),
      donorSide: Boolean(row.donorSide),
    });
    if (deadlineBreach) {
      return {
        optionId: option.id,
        title: option.title,
        dataClass,
        engine: ENGINE_ID,
        engineVersion: ENGINE_VERSION,
        status: 'BLOCKED_DEADLINE',
        blockerCodes: ['DEADLINE_BREACH', row.commitmentId],
        rankEligible: false,
        eac0: computeEac({ actualCost: input.actualCost, etc: input.etcNoAction, solutionCost: 0, scIncludedInEtc: true }),
        eac1: { eac: null, status: 'NOT_EVALUATED', formula: null },
        netMoney: null,
        dayEffects,
        moneyEffects,
        timing,
        partialUnknown: true,
        evidence: { effects },
      };
    }
  }

  let derivedEtc1 = isNum(option.directCost) ? option.directCost : null;
  if (!isNum(derivedEtc1)) {
    const costRows = moneyEffects.filter(m => m.type === 'cost' && isNum(m.withAction));
    if (costRows.length) {
      derivedEtc1 = costRows.reduce((s, m) => s + m.withAction, 0);
    }
  }

  const eac0 = computeEac({
    actualCost: input.actualCost,
    etc: input.etcNoAction,
    solutionCost: 0,
    scIncludedInEtc: true,
  });
  const eac1 = computeEac({
    actualCost: input.actualCost,
    etc: derivedEtc1 ?? input.etcNoAction,
    solutionCost: option.solutionCost ?? option.directCost ?? 0,
    scIncludedInEtc: Boolean(option.scIncludedInEtc),
  });

  let costSaving = null;
  if (isNum(input.etcNoAction) && isNum(derivedEtc1)) {
    costSaving = input.etcNoAction - derivedEtc1;
  }
  let netMoney = null;
  if (isNum(costSaving) && timing.status === 'CALCULATED') {
    netMoney = costSaving + timing.value;
  } else if (isNum(costSaving) && timing.status !== 'CALCULATED') {
    partialUnknown = true;
    netMoney = null;
  } else {
    partialUnknown = true;
  }

  return {
    optionId: option.id,
    title: option.title,
    dataClass,
    engine: ENGINE_ID,
    engineVersion: ENGINE_VERSION,
    status: 'EVALUATED',
    blockerCodes: [],
    rankEligible: true,
    eac0,
    eac1,
    etc0: input.etcNoAction,
    etc1: derivedEtc1,
    solutionCost: option.solutionCost ?? option.directCost ?? null,
    scIncludedInEtc: Boolean(option.scIncludedInEtc),
    costSaving,
    netMoney,
    dayEffects,
    moneyEffects,
    timing,
    partialUnknown,
    evidence: { effects },
  };
}

/** Compare all options; feasibility precedes ranking. */
export function compareActionNoAction(input) {
  const results = (input.options || []).map(opt => evaluateOption(input, opt));
  const ranked = results
    .filter(r => r.rankEligible && r.status === 'EVALUATED' && isNum(r.netMoney))
    .sort((a, b) => b.netMoney - a.netMoney);
  const blocked = results.filter(r => !r.rankEligible);
  const unevaluatedMoney = results.filter(r => r.rankEligible && !isNum(r.netMoney));

  return {
    engine: ENGINE_ID,
    engineVersion: ENGINE_VERSION,
    dataClass: input.dataClass || 'DEMO_SYNTHETIC',
    noAction: {
      eac0: computeEac({
        actualCost: input.actualCost,
        etc: input.etcNoAction,
        solutionCost: 0,
        scIncludedInEtc: true,
      }),
      etc0: input.etcNoAction,
      actualCost: input.actualCost,
    },
    results,
    ranking: ranked.map((r, i) => ({ rank: i + 1, optionId: r.optionId, netMoney: r.netMoney })),
    blocked: blocked.map(r => ({ optionId: r.optionId, status: r.status, blockerCodes: r.blockerCodes })),
    partialUnknownOptions: unevaluatedMoney.map(r => r.optionId),
    policy: {
      feasibilityBeforeRank: true,
      autoApprove: false,
      unknownNotZero: true,
      sharedCollectionDedupe: true,
      scAddedOnlyIfNotInEtc: true,
    },
  };
}

export default {
  ENGINE_ID,
  ENGINE_VERSION,
  timingBenefit,
  dedupeCollectionEffects,
  computeEac,
  evaluateOption,
  compareActionNoAction,
};
