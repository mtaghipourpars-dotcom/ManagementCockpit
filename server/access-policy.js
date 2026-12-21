/**
 * Pure, framework-independent User Administration & Access Management (UAM)
 * policy engine, allowlists, and helpers for PVPT (MANG_08).
 *
 * Uses authoritative server time (never browser clock) and strictly fails closed.
 */
import { createHash } from 'node:crypto';

export const PVPT_DEFAULT_TIMEZONE = 'Asia/Tehran';

/** Exact active page identifiers from demo/app-engine.js ROLE_SIDEBAR_BLUEPRINTS */
export const PVPT_PAGE_ALLOWLIST = Object.freeze([
  'home',
  'decisions',
  'risk',
  'value_reports',
  'portfolio',
  'projects',
  'issues',
  'solutions',
  'interventions',
  'resources',
  'memory',
  'sources',
]);

/** Exact executable action identifiers from demo/app-engine.js */
export const PVPT_ACTION_ALLOWLIST = Object.freeze([
  // Products, Projects, WBS & Orders
  'v20-open-create-modal',
  'v20-edit-wbs',
  'v20-delete-product',
  'v20-delete-project',
  'wbs-next-order',
  'wbs-teco-order',
  'wbs-verify-evidence',
  'v20-capture-snapshot',
  // Decisions
  'v21-open-decision-modal',
  'v21-cycle-decision-status',
  'delete-decision',
  'topdown-case',
  // Issues, Hybrid 5M & Admin Taxonomy
  'v22-open-issue-modal',
  'v34-submit-chain',
  'v35-submit-issue',
  'v36-promote-other',
  // Solutions & Execution
  'v22-open-solution-modal',
  'approve-solution',
  'reject-solution',
  'v37-approve-dispatch',
  'v37-save-exec',
  'v37-sync-teco',
  // Lessons & Resources
  'v24-open-lesson-modal',
  'v37-promote-lesson',
  'v37-toggle-recommend',
  'v37-apply-lesson',
  'v24-open-resource-modal',
  // Simulations, Audit & Undo
  'v25-run-live-sim',
  'v31-batch-sim',
  'v31-undo',
  'v31-audit',
  // Exports & Maintenance
  'v20-export-report',
  'v20-print-report',
  'v21-export-decisions',
  'v22-export-issues',
  'v22-export-solutions',
  'v24-export-risk',
  'v24-export-resources',
  'v24-export-memory',
  'v40-export-db',
  'v42-export-tx-csv',
  'v40-open-tx',
  'v40-reset-db',
  'v42-rebuild-db',
]);

export const USER_STATUSES = Object.freeze(['Active', 'Inactive', 'Suspended']);

const PAGE_SET = new Set(PVPT_PAGE_ALLOWLIST);
const ACTION_SET = new Set(PVPT_ACTION_ALLOWLIST);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WEEKDAY_MAP = Object.freeze({
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
});

export function normalizeEmail(email) {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export function isValidEmail(email) {
  const norm = normalizeEmail(email);
  return norm.length >= 5 && norm.length <= 254 && EMAIL_RE.test(norm);
}

/** Deterministic safe invitation ID derived from normalized email. */
export function inviteIdForEmail(email) {
  const norm = normalizeEmail(email);
  if (!norm) throw new Error('Email is required to derive invite ID.');
  return 'inv_' + createHash('sha256').update(norm).digest('hex').slice(0, 32);
}

export function isValidDateStr(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isValidTimeStr(value) {
  if (typeof value !== 'string' || !TIME_RE.test(value)) return false;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function isValidTimeZone(tz) {
  if (typeof tz !== 'string' || !tz.trim() || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz.trim() }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

/** Build a sensible default open schedule in the configured IANA timezone. */
export function defaultAccessPolicy(timeZone = PVPT_DEFAULT_TIMEZONE) {
  const tz = isValidTimeZone(timeZone) ? timeZone : PVPT_DEFAULT_TIMEZONE;
  return {
    startDate: '2025-01-01',
    endDate: '2035-12-31',
    permittedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    dailyStartTime: '00:00',
    dailyEndTime: '23:59',
    timeZone: tz,
  };
}

/**
 * Validate an access schedule policy object strictly.
 * Returns { valid: true, policy } or { valid: false, reason }.
 */
export function validateAccessPolicy(policy) {
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) {
    return { valid: false, reason: 'policy_must_be_object' };
  }
  const { startDate, endDate, permittedWeekdays, dailyStartTime, dailyEndTime, timeZone } = policy;

  if (!isValidDateStr(startDate)) return { valid: false, reason: 'invalid_start_date' };
  if (!isValidDateStr(endDate)) return { valid: false, reason: 'invalid_end_date' };
  if (startDate > endDate) return { valid: false, reason: 'start_after_end_date' };

  if (!Array.isArray(permittedWeekdays) || permittedWeekdays.length < 1 || permittedWeekdays.length > 7) {
    return { valid: false, reason: 'invalid_permitted_weekdays' };
  }
  const seenDays = new Set();
  for (const day of permittedWeekdays) {
    if (!Number.isInteger(day) || day < 0 || day > 6 || seenDays.has(day)) {
      return { valid: false, reason: 'invalid_permitted_weekdays' };
    }
    seenDays.add(day);
  }

  if (!isValidTimeStr(dailyStartTime)) return { valid: false, reason: 'invalid_daily_start_time' };
  if (!isValidTimeStr(dailyEndTime)) return { valid: false, reason: 'invalid_daily_end_time' };
  if (dailyStartTime > dailyEndTime) return { valid: false, reason: 'start_after_end_time' };

  if (!isValidTimeZone(timeZone)) return { valid: false, reason: 'invalid_timezone' };

  return {
    valid: true,
    policy: {
      startDate,
      endDate,
      permittedWeekdays: [...seenDays].sort((a, b) => a - b),
      dailyStartTime,
      dailyEndTime,
      timeZone: timeZone.trim(),
    },
  };
}

/** Extract YYYY-MM-DD, HH:mm, and weekday (0=Sun..6=Sat) in a target IANA timezone. */
export function getLocalDateParts(nowDate, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(nowDate).map((p) => [p.type, p.value])
  );
  const hour = parts.hour === '24' ? '00' : parts.hour;
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const timeStr = `${hour}:${parts.minute}`;
  const weekday = WEEKDAY_MAP[parts.weekday];
  return { dateStr, timeStr, weekday };
}

/**
 * Evaluate an access schedule policy against authoritative server time.
 * Fails closed with exact denial codes.
 */
export function evaluateAccessPolicy(policy, nowDate = new Date()) {
  if (!(nowDate instanceof Date) || Number.isNaN(nowDate.getTime())) {
    return { allowed: false, code: 'INVALID_ACCESS_POLICY' };
  }
  const check = validateAccessPolicy(policy);
  if (!check.valid) {
    return { allowed: false, code: 'INVALID_ACCESS_POLICY', reason: check.reason };
  }
  const p = check.policy;
  const { dateStr, timeStr, weekday } = getLocalDateParts(nowDate, p.timeZone);

  if (dateStr < p.startDate) {
    return { allowed: false, code: 'BEFORE_START_DATE', localDate: dateStr, localTime: timeStr, timeZone: p.timeZone };
  }
  if (dateStr > p.endDate) {
    return { allowed: false, code: 'AFTER_END_DATE', localDate: dateStr, localTime: timeStr, timeZone: p.timeZone };
  }
  if (typeof weekday !== 'number' || !p.permittedWeekdays.includes(weekday)) {
    return { allowed: false, code: 'WEEKDAY_NOT_PERMITTED', localDate: dateStr, localTime: timeStr, weekday, timeZone: p.timeZone };
  }
  if (timeStr < p.dailyStartTime || timeStr > p.dailyEndTime) {
    return { allowed: false, code: 'OUTSIDE_PERMITTED_HOURS', localDate: dateStr, localTime: timeStr, timeZone: p.timeZone };
  }
  return { allowed: true, code: 'ALLOWED', localDate: dateStr, localTime: timeStr, weekday, timeZone: p.timeZone };
}

/** Filter a list of candidate page IDs strictly against PVPT_PAGE_ALLOWLIST. */
export function filterValidPages(pages) {
  if (!Array.isArray(pages)) return [];
  const out = new Set();
  for (const p of pages) {
    if (typeof p === 'string' && PAGE_SET.has(p)) out.add(p);
  }
  return [...out];
}

/** Filter a list of candidate action IDs strictly against PVPT_ACTION_ALLOWLIST. */
export function filterValidActions(actions) {
  if (!Array.isArray(actions)) return [];
  const out = new Set();
  for (const a of actions) {
    if (typeof a === 'string' && ACTION_SET.has(a)) out.add(a);
  }
  return [...out];
}

/**
 * Compute effective permissions as the union of all valid assigned roles.
 * Unknown role IDs, page IDs, and action IDs are silently dropped (default-deny).
 */
export function computeEffectivePermissions(rolesById, assignedRoleIds, isPrimaryAdmin = false) {
  if (isPrimaryAdmin) {
    return {
      pages: [...PVPT_PAGE_ALLOWLIST],
      actions: [...PVPT_ACTION_ALLOWLIST],
    };
  }
  if (!Array.isArray(assignedRoleIds) || assignedRoleIds.length === 0) {
    return { pages: [], actions: [] };
  }
  const pages = new Set();
  const actions = new Set();
  const lookup = rolesById instanceof Map
    ? (id) => rolesById.get(id)
    : (id) => (rolesById && Object.hasOwn(rolesById, id) ? rolesById[id] : undefined);

  for (const roleId of assignedRoleIds) {
    if (typeof roleId !== 'string') continue;
    const role = lookup(roleId);
    if (!role || !role.permissions) continue;
    for (const p of filterValidPages(role.permissions.pages)) pages.add(p);
    for (const a of filterValidActions(role.permissions.actions)) actions.add(a);
  }
  return { pages: [...pages], actions: [...actions] };
}

/** Resolve a requested page key or URL path to a canonical PVPT page identifier. */
export function resolveRequestedPage(input) {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim().replace(/^#\/?/, '').replace(/^\//, '').split(/[/?#]/)[0];
  if (!cleaned) return 'home';
  return PAGE_SET.has(cleaned) ? cleaned : null;
}

/** Map a list of PVPT pages to safe non-empty cartable access hints (presentation only). */
export function allowedCartablesForPermissions(permissions, isPrimaryAdmin = false) {
  if (isPrimaryAdmin) return ['ceo', 'manager', 'expert'];
  const pages = new Set(permissions?.pages || []);
  const out = [];
  if (pages.has('decisions') && pages.has('value_reports')) out.push('ceo');
  if (pages.has('issues') && pages.has('solutions') && pages.has('interventions')) out.push('manager');
  if (pages.has('issues') && pages.has('resources')) out.push('expert');
  if (!out.length && pages.size > 0) out.push('expert');
  return out;
}
