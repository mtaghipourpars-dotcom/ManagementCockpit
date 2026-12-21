/**
 * SQLite-backed User Administration & Access Management (UAM) store for PVPT.
 *
 * Security invariants enforced at the database/repository layer:
 * - Parameterized SQL queries everywhere.
 * - Passwords hashed with node:crypto scrypt + random 16-byte salt (never returned in API or logs).
 * - Session tokens stored only as SHA-256 hashes.
 * - Immutable Primary Admin marker (uam_admins).
 * - Append-only activity & admin audit logs protected by SQLite BEFORE UPDATE / BEFORE DELETE triggers.
 * - Strict field allowlists, size bounds, and default-deny semantics.
 */
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  PVPT_ACTION_ALLOWLIST,
  PVPT_DEFAULT_TIMEZONE,
  PVPT_PAGE_ALLOWLIST,
  USER_STATUSES,
  computeEffectivePermissions,
  defaultAccessPolicy,
  evaluateAccessPolicy,
  filterValidActions,
  filterValidPages,
  inviteIdForEmail,
  isValidEmail,
  normalizeEmail,
  validateAccessPolicy,
} from './access-policy.js';

const MAX_ROLES_PER_USER = 10;
const MAX_DISPLAY_NAME = 120;
const MAX_DESCRIPTION = 500;
const MAX_METADATA_BYTES = 2048;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_MAX_FAILURES = 10;
const DENIAL_DEDUP_MS = 10 * 1000; // 10 seconds

const ROLE_ID_RE = /^[a-z0-9][a-z0-9_-]{1,47}$/;
const STATUS_SET = new Set(USER_STATUSES);

function nowIso() {
  return new Date().toISOString();
}

function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  if (!salt || !hex || hex.length !== 128) return false;
  try {
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(hex, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeJsonParse(raw, fallback) {
  try {
    const val = JSON.parse(raw);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

function boundMetadata(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return '{}';
  // Strip any accidental credential-like keys unconditionally.
  const sanitized = {};
  for (const [k, v] of Object.entries(meta)) {
    if (/pass|token|secret|hash|cookie|authorization/i.test(k)) continue;
    sanitized[k] = typeof v === 'string' ? v.slice(0, 300) : v;
  }
  const encoded = JSON.stringify(sanitized);
  return encoded.length <= MAX_METADATA_BYTES ? encoded : JSON.stringify({ truncated: true });
}

function sanitizeSnapshot(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const copy = { ...obj };
  delete copy.password;
  delete copy.passwordHash;
  delete copy.password_hash;
  delete copy.tempPassword;
  return copy;
}

function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw error;
  }
}

function seedDefaultRoles(db, defaultTz) {
  const existingCount = db.prepare('SELECT COUNT(*) AS n FROM uam_roles').get().n;
  if (existingCount > 0) return;
  const stamp = nowIso();
  const insert = db.prepare(`
    INSERT INTO uam_roles (role_id, name, description, pages_json, actions_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const defaults = [
    {
      role_id: 'ceo_viewer',
      name: 'مدیرعامل (سطح راهبردی)',
      description: 'مشاهده داشبورد کلان، گزارشات، تصمیم‌ها و نقشه ریسک و ارزش.',
      pages: ['home', 'decisions', 'risk', 'value_reports', 'portfolio', 'projects', 'memory', 'sources'],
      actions: [
        'v21-open-decision-modal', 'v21-cycle-decision-status', 'topdown-case',
        'approve-solution', 'reject-solution', 'v37-approve-dispatch',
        'v20-export-report', 'v20-print-report', 'v21-export-decisions', 'v42-export-tx-csv',
        'v31-audit', 'v40-open-tx',
      ],
    },
    {
      role_id: 'vp_manager',
      name: 'مدیر میانی / معاونت',
      description: 'مدیریت چالش‌های ۵M، صف تصویب راهکارها، سفارشات ساخت و پنجره‌های مداخله.',
      pages: ['home', 'projects', 'value_reports', 'issues', 'solutions', 'interventions', 'risk', 'portfolio', 'memory', 'sources'],
      actions: [
        'v20-open-create-modal', 'v20-edit-wbs', 'v20-capture-snapshot',
        'v22-open-issue-modal', 'v34-submit-chain', 'v35-submit-issue',
        'v22-open-solution-modal', 'approve-solution', 'reject-solution', 'v37-approve-dispatch',
        'v24-open-lesson-modal', 'v37-toggle-recommend', 'v37-apply-lesson',
        'v25-run-live-sim', 'v31-batch-sim', 'v31-undo',
        'v20-export-report', 'v22-export-issues', 'v22-export-solutions', 'v24-export-risk', 'v24-export-memory',
      ],
    },
    {
      role_id: 'key_resource_expert',
      name: 'کارشناس منبع کلیدی',
      description: 'ثبت چالش در ایستگاه تخصصی، اجرای راهکار ابلاغ‌شده، ثبت شاهد کارگاهی و درس‌آموخته.',
      pages: ['home', 'portfolio', 'resources', 'issues', 'solutions', 'memory'],
      actions: [
        'v22-open-issue-modal', 'v34-submit-chain', 'v35-submit-issue',
        'v22-open-solution-modal', 'v37-save-exec', 'v37-sync-teco',
        'v24-open-resource-modal', 'v24-open-lesson-modal', 'v37-promote-lesson', 'v37-apply-lesson',
        'wbs-next-order', 'wbs-teco-order', 'wbs-verify-evidence',
        'v24-export-resources', 'v24-export-memory',
      ],
    },
  ];
  for (const r of defaults) {
    insert.run(
      r.role_id,
      r.name,
      r.description,
      JSON.stringify(filterValidPages(r.pages)),
      JSON.stringify(filterValidActions(r.actions)),
      stamp,
      stamp
    );
  }
  void defaultTz;
}

export function openUamDb(filename, options = {}) {
  if (filename !== ':memory:') {
    mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  }
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');

  const primaryAdminEmail = normalizeEmail(
    options.primaryAdminEmail || process.env.PVPT_ADMIN_EMAIL || 'mtaghipourpars@gmail.com'
  );
  const defaultTimeZone =
    options.defaultTimeZone || process.env.PVPT_DEFAULT_TIMEZONE || PVPT_DEFAULT_TIMEZONE;
  const envAdminPassword =
    typeof (options.envAdminPassword ?? process.env.PVPT_ADMIN_PASSWORD) === 'string'
      ? (options.envAdminPassword ?? process.env.PVPT_ADMIN_PASSWORD).trim()
      : '';

  db.exec(`
    CREATE TABLE IF NOT EXISTS uam_admins (
      email_norm TEXT PRIMARY KEY,
      uid TEXT,
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS uam_roles (
      role_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      pages_json TEXT NOT NULL,
      actions_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS uam_users (
      uid TEXT PRIMARY KEY,
      email_norm TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 1 CHECK(email_verified IN (0, 1)),
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive', 'Suspended')),
      roles_json TEXT NOT NULL,
      access_policy_json TEXT NOT NULL,
      invite_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_login_at TEXT
    ) STRICT;

    CREATE TABLE IF NOT EXISTS uam_invites (
      invite_id TEXT PRIMARY KEY,
      email_norm TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      display_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive', 'Suspended')),
      roles_json TEXT NOT NULL,
      access_policy_json TEXT NOT NULL,
      claimed INTEGER NOT NULL DEFAULT 0 CHECK(claimed IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      claimed_at TEXT
    ) STRICT;

    CREATE TABLE IF NOT EXISTS uam_sessions (
      token_hash TEXT PRIMARY KEY,
      uid TEXT NOT NULL REFERENCES uam_users(uid) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT
    ) STRICT;

    CREATE TABLE IF NOT EXISTS uam_activity_logs (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      user_email TEXT,
      event_type TEXT NOT NULL,
      result TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE TRIGGER IF NOT EXISTS uam_activity_logs_no_update
      BEFORE UPDATE ON uam_activity_logs
      BEGIN SELECT RAISE(ABORT, 'activity_logs_are_append_only'); END;

    CREATE TRIGGER IF NOT EXISTS uam_activity_logs_no_delete
      BEFORE DELETE ON uam_activity_logs
      BEGIN SELECT RAISE(ABORT, 'activity_logs_are_append_only'); END;

    CREATE TABLE IF NOT EXISTS uam_admin_audit_logs (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id TEXT NOT NULL,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT,
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE TRIGGER IF NOT EXISTS uam_admin_audit_logs_no_update
      BEFORE UPDATE ON uam_admin_audit_logs
      BEGIN SELECT RAISE(ABORT, 'admin_audit_logs_are_append_only'); END;

    CREATE TRIGGER IF NOT EXISTS uam_admin_audit_logs_no_delete
      BEFORE DELETE ON uam_admin_audit_logs
      BEGIN SELECT RAISE(ABORT, 'admin_audit_logs_are_append_only'); END;

    CREATE TABLE IF NOT EXISTS uam_login_attempts (
      attempt_id INTEGER PRIMARY KEY AUTOINCREMENT,
      rate_key TEXT NOT NULL,
      created_at_ms INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS idx_uam_login_attempts_key ON uam_login_attempts(rate_key, created_at_ms);
  `);

  // Seed immutable Primary Admin marker if absent (never overwritten via client API).
  if (isValidEmail(primaryAdminEmail)) {
    db.prepare(`
      INSERT OR IGNORE INTO uam_admins (email_norm, uid, created_at)
      VALUES (?, NULL, ?)
    `).run(primaryAdminEmail, nowIso());
  }

  seedDefaultRoles(db, defaultTimeZone);

  // In-memory denial deduplication cache to avoid log flooding during SPA re-renders.
  const recentDenials = new Map();

  function isPrimaryAdminEmail(email) {
    const norm = normalizeEmail(email);
    if (!norm || !isValidEmail(norm)) return false;
    const row = db.prepare('SELECT email_norm FROM uam_admins WHERE email_norm = ?').get(norm);
    return Boolean(row);
  }

  function mapRole(row) {
    if (!row) return null;
    return {
      roleId: row.role_id,
      name: row.name,
      description: row.description,
      permissions: {
        pages: filterValidPages(safeJsonParse(row.pages_json, [])),
        actions: filterValidActions(safeJsonParse(row.actions_json, [])),
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  function mapUser(row) {
    if (!row) return null;
    const roles = safeJsonParse(row.roles_json, []);
    return {
      uid: row.uid,
      email: row.email,
      displayName: row.display_name,
      emailVerified: Boolean(row.email_verified),
      status: row.status,
      roles: Array.isArray(roles) ? roles.filter((r) => typeof r === 'string') : [],
      accessPolicy: safeJsonParse(row.access_policy_json, defaultAccessPolicy(defaultTimeZone)),
      inviteId: row.invite_id || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastLoginAt: row.last_login_at || null,
      isPrimaryAdmin: isPrimaryAdminEmail(row.email_norm),
    };
  }

  function mapInvite(row) {
    if (!row) return null;
    const roles = safeJsonParse(row.roles_json, []);
    return {
      inviteId: row.invite_id,
      email: row.email,
      displayName: row.display_name,
      status: row.status,
      roles: Array.isArray(roles) ? roles.filter((r) => typeof r === 'string') : [],
      accessPolicy: safeJsonParse(row.access_policy_json, defaultAccessPolicy(defaultTimeZone)),
      claimed: Boolean(row.claimed),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      claimedAt: row.claimed_at || null,
    };
  }

  function rolesMap() {
    const map = new Map();
    for (const row of db.prepare('SELECT * FROM uam_roles').all()) {
      const role = mapRole(row);
      map.set(role.roleId, role);
    }
    return map;
  }

  function recordActivity({ userId = null, userEmail = null, eventType, result, description, metadata = {}, dedupKey = null }) {
    if (dedupKey) {
      const now = Date.now();
      const prev = recentDenials.get(dedupKey);
      if (prev && now - prev < DENIAL_DEDUP_MS) return null;
      recentDenials.set(dedupKey, now);
      if (recentDenials.size > 2000) {
        for (const [k, t] of recentDenials) {
          if (now - t >= DENIAL_DEDUP_MS) recentDenials.delete(k);
        }
      }
    }
    const info = db.prepare(`
      INSERT INTO uam_activity_logs (user_id, user_email, event_type, result, description, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId ? String(userId).slice(0, 120) : null,
      userEmail ? String(userEmail).slice(0, 254) : null,
      String(eventType || 'EVENT').slice(0, 80),
      String(result || 'INFO').slice(0, 40),
      String(description || '').slice(0, 500),
      boundMetadata(metadata),
      nowIso()
    );
    return Number(info.lastInsertRowid);
  }

  function recordAudit({ adminUserId, adminEmail, action, targetType, targetId, before = null, after = null }) {
    const info = db.prepare(`
      INSERT INTO uam_admin_audit_logs (admin_user_id, admin_email, action, target_type, target_id, before_json, after_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      String(adminUserId).slice(0, 120),
      String(adminEmail).slice(0, 254),
      String(action).slice(0, 80),
      String(targetType).slice(0, 60),
      String(targetId).slice(0, 160),
      before ? JSON.stringify(sanitizeSnapshot(before)) : null,
      after ? JSON.stringify(sanitizeSnapshot(after)) : null,
      nowIso()
    );
    return Number(info.lastInsertRowid);
  }

  function isRateLimited(rateKey) {
    const cutoff = Date.now() - LOGIN_WINDOW_MS;
    db.prepare('DELETE FROM uam_login_attempts WHERE created_at_ms < ?').run(cutoff);
    const n = db.prepare('SELECT COUNT(*) AS n FROM uam_login_attempts WHERE rate_key = ? AND created_at_ms >= ?')
      .get(rateKey, cutoff).n;
    return n >= LOGIN_MAX_FAILURES;
  }

  function recordFailedAttempt(rateKey) {
    db.prepare('INSERT INTO uam_login_attempts (rate_key, created_at_ms) VALUES (?, ?)')
      .run(String(rateKey).slice(0, 180), Date.now());
  }

  function clearFailedAttempts(rateKey) {
    db.prepare('DELETE FROM uam_login_attempts WHERE rate_key = ?').run(String(rateKey).slice(0, 180));
  }

  function primaryAdminRow() {
    if (!primaryAdminEmail) return null;
    return db.prepare('SELECT * FROM uam_users WHERE email_norm = ?').get(primaryAdminEmail) || null;
  }

  /** True only when Primary Admin has not been claimed AND no env passcode override is configured. */
  function needsBootstrap() {
    if (envAdminPassword.length > 0) return false;
    return !primaryAdminRow();
  }

  function createSession(uid) {
    const rawToken = randomBytes(32).toString('base64url');
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
    db.prepare(`
      INSERT INTO uam_sessions (token_hash, uid, created_at, expires_at, revoked_at)
      VALUES (?, ?, ?, ?, NULL)
    `).run(hashToken(rawToken), uid, createdAt, expiresAt);
    return { token: rawToken, expiresAt };
  }

  function revokeSession(rawToken) {
    if (!rawToken || typeof rawToken !== 'string') return;
    db.prepare('UPDATE uam_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
      .run(nowIso(), hashToken(rawToken));
  }

  function bootstrapPrimaryAdmin({ displayName, password }) {
    if (!primaryAdminEmail || !isValidEmail(primaryAdminEmail)) {
      return { error: 'primary_admin_email_invalid', status: 500 };
    }
    if (!needsBootstrap()) {
      return { error: 'bootstrap_already_completed', status: 409 };
    }
    const cleanName = typeof displayName === 'string' ? displayName.trim().slice(0, MAX_DISPLAY_NAME) : 'Primary Admin';
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return { error: 'invalid_password_policy', status: 400 };
    }
    return transaction(db, () => {
      if (primaryAdminRow()) return { error: 'bootstrap_already_completed', status: 409 };
      const uid = 'usr_' + randomBytes(12).toString('hex');
      const stamp = nowIso();
      const policy = defaultAccessPolicy(defaultTimeZone);
      const hash = hashPassword(password);
      db.prepare(`
        INSERT INTO uam_users (uid, email_norm, email, display_name, password_hash, email_verified, status, roles_json, access_policy_json, invite_id, created_at, updated_at, last_login_at)
        VALUES (?, ?, ?, ?, ?, 1, 'Active', '[]', ?, NULL, ?, ?, ?)
      `).run(uid, primaryAdminEmail, primaryAdminEmail, cleanName || 'Primary Admin', hash, JSON.stringify(policy), stamp, stamp, stamp);
      db.prepare('UPDATE uam_admins SET uid = ? WHERE email_norm = ?').run(uid, primaryAdminEmail);
      const session = createSession(uid);
      const user = mapUser(db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(uid));
      recordActivity({
        userId: uid,
        userEmail: user.email,
        eventType: 'PRIMARY_ADMIN_BOOTSTRAP',
        result: 'SUCCESS',
        description: 'Primary Admin account initialized via first-run claim.',
      });
      recordAudit({
        adminUserId: uid,
        adminEmail: user.email,
        action: 'BOOTSTRAP_PRIMARY_ADMIN',
        targetType: 'user',
        targetId: uid,
        before: null,
        after: user,
      });
      return { user, permissions: computeEffectivePermissions(rolesMap(), user.roles, true), session };
    });
  }

  function authenticatePassword(email, password, rateKey = 'unknown') {
    const norm = normalizeEmail(email);
    const key = `${rateKey}|${norm}`;
    if (isRateLimited(key)) {
      recordActivity({
        userEmail: isValidEmail(norm) ? norm : null,
        eventType: 'LOGIN_RATE_LIMITED',
        result: 'DENIED',
        description: 'Login temporarily blocked due to repeated failed attempts.',
      });
      return { error: 'rate_limited', status: 429 };
    }
    if (!isValidEmail(norm) || typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
      recordFailedAttempt(key);
      return { error: 'invalid_credentials', status: 401 };
    }

    // Environment passcode override for Primary Admin (if explicitly set in server env).
    const isAdminEmail = isPrimaryAdminEmail(norm);
    let userRow = db.prepare('SELECT * FROM uam_users WHERE email_norm = ?').get(norm) || null;
    let passwordOk = false;

    if (isAdminEmail && envAdminPassword.length > 0) {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envAdminPassword, 'utf8');
      passwordOk = a.length === b.length && timingSafeEqual(a, b);
      if (passwordOk && !userRow) {
        const uid = 'usr_' + randomBytes(12).toString('hex');
        const stamp = nowIso();
        const policy = defaultAccessPolicy(defaultTimeZone);
        db.prepare(`
          INSERT INTO uam_users (uid, email_norm, email, display_name, password_hash, email_verified, status, roles_json, access_policy_json, invite_id, created_at, updated_at, last_login_at)
          VALUES (?, ?, ?, 'Primary Admin', ?, 1, 'Active', '[]', ?, NULL, ?, ?, ?)
        `).run(uid, norm, norm, hashPassword(randomBytes(24).toString('hex')), JSON.stringify(policy), stamp, stamp, stamp);
        db.prepare('UPDATE uam_admins SET uid = ? WHERE email_norm = ?').run(uid, norm);
        userRow = db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(uid);
      }
    } else if (userRow) {
      passwordOk = verifyPassword(password, userRow.password_hash);
    } else {
      // Constant-work dummy hash verification to avoid timing-based email enumeration.
      verifyPassword(password, 'scrypt$00000000000000000000000000000000$' + '0'.repeat(128));
    }

    if (!passwordOk || !userRow) {
      recordFailedAttempt(key);
      recordActivity({
        userId: userRow?.uid || null,
        userEmail: isValidEmail(norm) ? norm : null,
        eventType: 'LOGIN_FAILED',
        result: 'DENIED',
        description: 'Authentication failed (invalid credentials).',
      });
      return { error: 'invalid_credentials', status: 401 };
    }

    clearFailedAttempts(key);
    const access = evaluateUserAccess(userRow, new Date());
    if (!access.allowed) {
      recordActivity({
        userId: userRow.uid,
        userEmail: userRow.email,
        eventType: 'LOGIN_DENIED',
        result: 'DENIED',
        description: `Login denied: ${access.code}`,
        metadata: { code: access.code },
      });
      return { error: access.code, status: 403, detail: access };
    }

    const stamp = nowIso();
    db.prepare('UPDATE uam_users SET last_login_at = ?, updated_at = ? WHERE uid = ?').run(stamp, stamp, userRow.uid);
    const refreshed = mapUser(db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(userRow.uid));
    const session = createSession(refreshed.uid);
    const permissions = computeEffectivePermissions(rolesMap(), refreshed.roles, refreshed.isPrimaryAdmin);
    recordActivity({
      userId: refreshed.uid,
      userEmail: refreshed.email,
      eventType: 'LOGIN_SUCCESS',
      result: 'SUCCESS',
      description: 'User authenticated successfully.',
    });
    return { user: refreshed, permissions, session };
  }

  function evaluateUserAccess(userRow, nowDate = new Date()) {
    if (!userRow) return { allowed: false, code: 'UNPROVISIONED' };
    const isAdmin = isPrimaryAdminEmail(userRow.email_norm);
    if (!userRow.email_verified) {
      return { allowed: false, code: 'EMAIL_NOT_VERIFIED' };
    }
    if (isAdmin) {
      // Primary Admin cannot be locked out by schedule rules or missing role records.
      return { allowed: true, code: 'PRIMARY_ADMIN_BYPASS', isPrimaryAdmin: true };
    }
    if (userRow.status !== 'Active') {
      return { allowed: false, code: userRow.status === 'Suspended' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_INACTIVE' };
    }
    const policy = safeJsonParse(userRow.access_policy_json, null);
    const schedule = evaluateAccessPolicy(policy, nowDate);
    if (!schedule.allowed) return schedule;
    return { allowed: true, code: 'ALLOWED', isPrimaryAdmin: false, schedule };
  }

  function resolveSession(rawToken, nowDate = new Date()) {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 20) {
      return { error: 'unauthenticated', status: 401 };
    }
    const sRow = db.prepare('SELECT * FROM uam_sessions WHERE token_hash = ?').get(hashToken(rawToken));
    if (!sRow || sRow.revoked_at || new Date(sRow.expires_at).getTime() <= nowDate.getTime()) {
      return { error: 'unauthenticated', status: 401 };
    }
    const uRow = db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(sRow.uid);
    if (!uRow) return { error: 'unauthenticated', status: 401 };
    const access = evaluateUserAccess(uRow, nowDate);
    if (!access.allowed) {
      return { error: access.code, status: 403, detail: access, user: mapUser(uRow) };
    }
    const user = mapUser(uRow);
    const permissions = computeEffectivePermissions(rolesMap(), user.roles, user.isPrimaryAdmin);
    return { user, permissions, sessionExpiresAt: sRow.expires_at };
  }

  function validateRoleIds(roleIds) {
    if (!Array.isArray(roleIds)) return { valid: false, error: 'roles_must_be_array' };
    if (roleIds.length > MAX_ROLES_PER_USER) return { valid: false, error: 'too_many_roles' };
    const map = rolesMap();
    const valid = [];
    const seen = new Set();
    for (const id of roleIds) {
      if (typeof id !== 'string' || !map.has(id) || seen.has(id)) {
        return { valid: false, error: 'unknown_role_id' };
      }
      seen.add(id);
      valid.push(id);
    }
    return { valid: true, roles: valid };
  }

  function listUsers() {
    return db.prepare('SELECT * FROM uam_users ORDER BY created_at DESC').all().map(mapUser);
  }

  function listInvites() {
    return db.prepare('SELECT * FROM uam_invites ORDER BY created_at DESC').all().map(mapInvite);
  }

  function listRoles() {
    return db.prepare('SELECT * FROM uam_roles ORDER BY role_id ASC').all().map(mapRole);
  }

  function createUser(adminUser, input) {
    const email = normalizeEmail(input?.email);
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    const status = STATUS_SET.has(input?.status) ? input.status : 'Active';
    const password = typeof input?.password === 'string' ? input.password : '';
    if (!isValidEmail(email)) return { error: 'invalid_email', status: 400 };
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) return { error: 'invalid_display_name', status: 400 };
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return { error: 'invalid_password_policy', status: 400 };
    }
    const roleCheck = validateRoleIds(input?.roles ?? []);
    if (!roleCheck.valid) return { error: roleCheck.error, status: 400 };
    const policyCheck = validateAccessPolicy(input?.accessPolicy ?? defaultAccessPolicy(defaultTimeZone));
    if (!policyCheck.valid) return { error: 'invalid_access_policy', reason: policyCheck.reason, status: 400 };

    if (db.prepare('SELECT uid FROM uam_users WHERE email_norm = ?').get(email)) {
      return { error: 'email_already_exists', status: 409 };
    }

    return transaction(db, () => {
      const uid = 'usr_' + randomBytes(12).toString('hex');
      const stamp = nowIso();
      db.prepare(`
        INSERT INTO uam_users (uid, email_norm, email, display_name, password_hash, email_verified, status, roles_json, access_policy_json, invite_id, created_at, updated_at, last_login_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, NULL, ?, ?, NULL)
      `).run(
        uid, email, email, displayName, hashPassword(password), status,
        JSON.stringify(roleCheck.roles), JSON.stringify(policyCheck.policy), stamp, stamp
      );
      const user = mapUser(db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(uid));
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'CREATE_USER', targetType: 'user', targetId: uid,
        before: null, after: user,
      });
      recordActivity({
        userId: adminUser.uid, userEmail: adminUser.email,
        eventType: 'USER_CREATED', result: 'SUCCESS',
        description: `Created direct account for ${email}.`,
        metadata: { targetUid: uid, roles: roleCheck.roles, status },
      });
      // Explicit email verification delivery outcome (no external SMTP configured in SQLite mode).
      return { user, emailVerification: { sent: false, error: 'email_delivery_not_configured_local_mode' } };
    });
  }

  function updateUser(adminUser, uid, patch) {
    const existingRow = db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(String(uid));
    if (!existingRow) return { error: 'user_not_found', status: 404 };
    const before = mapUser(existingRow);

    const displayName = patch?.displayName !== undefined
      ? (typeof patch.displayName === 'string' ? patch.displayName.trim() : '')
      : before.displayName;
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) return { error: 'invalid_display_name', status: 400 };

    let status = before.status;
    if (patch?.status !== undefined) {
      if (!STATUS_SET.has(patch.status)) return { error: 'invalid_status', status: 400 };
      if (before.isPrimaryAdmin && patch.status !== 'Active') {
        return { error: 'cannot_disable_primary_admin', status: 400 };
      }
      status = patch.status;
    }

    let roles = before.roles;
    if (patch?.roles !== undefined) {
      const roleCheck = validateRoleIds(patch.roles);
      if (!roleCheck.valid) return { error: roleCheck.error, status: 400 };
      roles = roleCheck.roles;
    }

    let accessPolicy = before.accessPolicy;
    if (patch?.accessPolicy !== undefined) {
      const policyCheck = validateAccessPolicy(patch.accessPolicy);
      if (!policyCheck.valid) return { error: 'invalid_access_policy', reason: policyCheck.reason, status: 400 };
      accessPolicy = policyCheck.policy;
    }

    let nextPasswordHash = existingRow.password_hash;
    let passwordChanged = false;
    if (typeof patch?.newPassword === 'string' && patch.newPassword.length > 0) {
      if (patch.newPassword.length < MIN_PASSWORD_LENGTH || patch.newPassword.length > MAX_PASSWORD_LENGTH) {
        return { error: 'invalid_password_policy', status: 400 };
      }
      nextPasswordHash = hashPassword(patch.newPassword);
      passwordChanged = true;
    }

    return transaction(db, () => {
      db.prepare(`
        UPDATE uam_users
        SET display_name = ?, status = ?, roles_json = ?, access_policy_json = ?, password_hash = ?, updated_at = ?
        WHERE uid = ?
      `).run(displayName, status, JSON.stringify(roles), JSON.stringify(accessPolicy), nextPasswordHash, nowIso(), existingRow.uid);
      if (status !== 'Active' && !before.isPrimaryAdmin) {
        db.prepare('UPDATE uam_sessions SET revoked_at = ? WHERE uid = ? AND revoked_at IS NULL')
          .run(nowIso(), existingRow.uid);
      }
      const after = mapUser(db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(existingRow.uid));
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: passwordChanged ? 'UPDATE_USER_AND_PASSWORD' : 'UPDATE_USER',
        targetType: 'user', targetId: after.uid, before, after,
      });
      return { user: after };
    });
  }

  function createInvite(adminUser, input) {
    const email = normalizeEmail(input?.email);
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    const status = STATUS_SET.has(input?.status) ? input.status : 'Active';
    if (!isValidEmail(email)) return { error: 'invalid_email', status: 400 };
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) return { error: 'invalid_display_name', status: 400 };
    const roleCheck = validateRoleIds(input?.roles ?? []);
    if (!roleCheck.valid) return { error: roleCheck.error, status: 400 };
    const policyCheck = validateAccessPolicy(input?.accessPolicy ?? defaultAccessPolicy(defaultTimeZone));
    if (!policyCheck.valid) return { error: 'invalid_access_policy', reason: policyCheck.reason, status: 400 };

    if (db.prepare('SELECT uid FROM uam_users WHERE email_norm = ?').get(email)) {
      return { error: 'email_already_exists', status: 409 };
    }
    const inviteId = inviteIdForEmail(email);
    if (db.prepare('SELECT invite_id FROM uam_invites WHERE invite_id = ?').get(inviteId)) {
      return { error: 'invite_already_exists', status: 409 };
    }

    return transaction(db, () => {
      const stamp = nowIso();
      db.prepare(`
        INSERT INTO uam_invites (invite_id, email_norm, email, display_name, status, roles_json, access_policy_json, claimed, created_at, updated_at, claimed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)
      `).run(inviteId, email, email, displayName, status, JSON.stringify(roleCheck.roles), JSON.stringify(policyCheck.policy), stamp, stamp);
      const invite = mapInvite(db.prepare('SELECT * FROM uam_invites WHERE invite_id = ?').get(inviteId));
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'CREATE_INVITE', targetType: 'invite', targetId: inviteId, before: null, after: invite,
      });
      return { invite };
    });
  }

  function deleteInvite(adminUser, inviteId) {
    const row = db.prepare('SELECT * FROM uam_invites WHERE invite_id = ?').get(String(inviteId));
    if (!row) return { error: 'invite_not_found', status: 404 };
    const before = mapInvite(row);
    return transaction(db, () => {
      db.prepare('DELETE FROM uam_invites WHERE invite_id = ?').run(row.invite_id);
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'DELETE_INVITE', targetType: 'invite', targetId: row.invite_id, before, after: null,
      });
      return { deleted: true, inviteId: row.invite_id };
    });
  }

  /** Atomically claim a pre-authorized invitation when a verified identity arrives. */
  function claimInviteForVerifiedEmail(email, uid) {
    const norm = normalizeEmail(email);
    const inviteId = inviteIdForEmail(norm);
    return transaction(db, () => {
      const inv = db.prepare('SELECT * FROM uam_invites WHERE invite_id = ? AND claimed = 0').get(inviteId);
      if (!inv) return null;
      const stamp = nowIso();
      db.prepare(`
        INSERT INTO uam_users (uid, email_norm, email, display_name, password_hash, email_verified, status, roles_json, access_policy_json, invite_id, created_at, updated_at, last_login_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        uid, norm, inv.email, inv.display_name, hashPassword(randomBytes(24).toString('hex')),
        inv.status, inv.roles_json, inv.access_policy_json, inviteId, stamp, stamp, stamp
      );
      db.prepare('UPDATE uam_invites SET claimed = 1, claimed_at = ?, updated_at = ? WHERE invite_id = ?')
        .run(stamp, stamp, inviteId);
      recordActivity({
        userId: uid, userEmail: inv.email,
        eventType: 'INVITE_CLAIMED', result: 'SUCCESS',
        description: `Pre-authorized invite ${inviteId} claimed atomically.`,
        metadata: { inviteId },
      });
      return mapUser(db.prepare('SELECT * FROM uam_users WHERE uid = ?').get(uid));
    });
  }

  function createRole(adminUser, input) {
    const roleId = typeof input?.roleId === 'string' ? input.roleId.trim().toLowerCase() : '';
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    const description = typeof input?.description === 'string' ? input.description.trim().slice(0, MAX_DESCRIPTION) : '';
    if (!ROLE_ID_RE.test(roleId)) return { error: 'invalid_role_id', status: 400 };
    if (!name || name.length > MAX_DISPLAY_NAME) return { error: 'invalid_role_name', status: 400 };
    if (db.prepare('SELECT role_id FROM uam_roles WHERE role_id = ?').get(roleId)) {
      return { error: 'role_already_exists', status: 409 };
    }
    const pages = filterValidPages(input?.permissions?.pages ?? []);
    const actions = filterValidActions(input?.permissions?.actions ?? []);

    return transaction(db, () => {
      const stamp = nowIso();
      db.prepare(`
        INSERT INTO uam_roles (role_id, name, description, pages_json, actions_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(roleId, name, description, JSON.stringify(pages), JSON.stringify(actions), stamp, stamp);
      const role = mapRole(db.prepare('SELECT * FROM uam_roles WHERE role_id = ?').get(roleId));
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'CREATE_ROLE', targetType: 'role', targetId: roleId, before: null, after: role,
      });
      return { role };
    });
  }

  function updateRole(adminUser, roleId, patch) {
    const row = db.prepare('SELECT * FROM uam_roles WHERE role_id = ?').get(String(roleId));
    if (!row) return { error: 'role_not_found', status: 404 };
    const before = mapRole(row);
    const name = patch?.name !== undefined ? (typeof patch.name === 'string' ? patch.name.trim() : '') : before.name;
    if (!name || name.length > MAX_DISPLAY_NAME) return { error: 'invalid_role_name', status: 400 };
    const description = patch?.description !== undefined
      ? String(patch.description).trim().slice(0, MAX_DESCRIPTION)
      : before.description;
    const pages = patch?.permissions?.pages !== undefined
      ? filterValidPages(patch.permissions.pages)
      : before.permissions.pages;
    const actions = patch?.permissions?.actions !== undefined
      ? filterValidActions(patch.permissions.actions)
      : before.permissions.actions;

    return transaction(db, () => {
      db.prepare(`
        UPDATE uam_roles SET name = ?, description = ?, pages_json = ?, actions_json = ?, updated_at = ?
        WHERE role_id = ?
      `).run(name, description, JSON.stringify(pages), JSON.stringify(actions), nowIso(), row.role_id);
      const after = mapRole(db.prepare('SELECT * FROM uam_roles WHERE role_id = ?').get(row.role_id));
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'UPDATE_ROLE', targetType: 'role', targetId: row.role_id, before, after,
      });
      return { role: after };
    });
  }

  function deleteRole(adminUser, roleId) {
    const id = String(roleId);
    const row = db.prepare('SELECT * FROM uam_roles WHERE role_id = ?').get(id);
    if (!row) return { error: 'role_not_found', status: 404 };
    const usersUsing = listUsers().filter((u) => u.roles.includes(id));
    if (usersUsing.length > 0) {
      return { error: 'role_in_use_by_users', status: 409, count: usersUsing.length };
    }
    const invitesUsing = listInvites().filter((inv) => !inv.claimed && inv.roles.includes(id));
    if (invitesUsing.length > 0) {
      return { error: 'role_in_use_by_invites', status: 409, count: invitesUsing.length };
    }
    const before = mapRole(row);
    return transaction(db, () => {
      db.prepare('DELETE FROM uam_roles WHERE role_id = ?').run(id);
      recordAudit({
        adminUserId: adminUser.uid, adminEmail: adminUser.email,
        action: 'DELETE_ROLE', targetType: 'role', targetId: id, before, after: null,
      });
      return { deleted: true, roleId: id };
    });
  }

  function listActivityLogs(filters = {}) {
    const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 250);
    const clauses = [];
    const params = [];
    if (filters.email) {
      clauses.push('LOWER(COALESCE(user_email, \'\')) LIKE ?');
      params.push(`%${String(filters.email).trim().toLowerCase().slice(0, 120)}%`);
    }
    if (filters.eventType) {
      clauses.push('event_type = ?');
      params.push(String(filters.eventType).trim().slice(0, 80));
    }
    if (filters.fromDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.fromDate)) {
      clauses.push('created_at >= ?');
      params.push(filters.fromDate + 'T00:00:00.000Z');
    }
    if (filters.toDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.toDate)) {
      clauses.push('created_at <= ?');
      params.push(filters.toDate + 'T23:59:59.999Z');
    }
    const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
    return db.prepare(`SELECT * FROM uam_activity_logs ${where} ORDER BY log_id DESC LIMIT ?`)
      .all(...params, limit)
      .map((r) => ({
        logId: r.log_id,
        userId: r.user_id,
        userEmail: r.user_email,
        eventType: r.event_type,
        result: r.result,
        description: r.description,
        metadata: safeJsonParse(r.metadata_json, {}),
        createdAt: r.created_at,
      }));
  }

  function listAdminAuditLogs(filters = {}) {
    const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 250);
    const clauses = [];
    const params = [];
    if (filters.email) {
      clauses.push('LOWER(admin_email) LIKE ?');
      params.push(`%${String(filters.email).trim().toLowerCase().slice(0, 120)}%`);
    }
    if (filters.action) {
      clauses.push('action = ?');
      params.push(String(filters.action).trim().slice(0, 80));
    }
    if (filters.fromDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.fromDate)) {
      clauses.push('created_at >= ?');
      params.push(filters.fromDate + 'T00:00:00.000Z');
    }
    if (filters.toDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.toDate)) {
      clauses.push('created_at <= ?');
      params.push(filters.toDate + 'T23:59:59.999Z');
    }
    const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
    return db.prepare(`SELECT * FROM uam_admin_audit_logs ${where} ORDER BY log_id DESC LIMIT ?`)
      .all(...params, limit)
      .map((r) => ({
        logId: r.log_id,
        adminUserId: r.admin_user_id,
        adminEmail: r.admin_email,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        before: r.before_json ? safeJsonParse(r.before_json, null) : null,
        after: r.after_json ? safeJsonParse(r.after_json, null) : null,
        createdAt: r.created_at,
      }));
  }

  function getOverview() {
    return {
      defaultTimeZone,
      pageAllowlist: [...PVPT_PAGE_ALLOWLIST],
      actionAllowlist: [...PVPT_ACTION_ALLOWLIST],
      statuses: [...USER_STATUSES],
      users: listUsers(),
      invites: listInvites(),
      roles: listRoles(),
      emailDeliveryAvailable: false,
    };
  }

  return {
    primaryAdminEmail,
    defaultTimeZone,
    needsBootstrap,
    isPrimaryAdminEmail,
    bootstrapPrimaryAdmin,
    authenticatePassword,
    resolveSession,
    revokeSession,
    recordActivity,
    recordAudit,
    listUsers,
    listInvites,
    listRoles,
    createUser,
    updateUser,
    createInvite,
    deleteInvite,
    claimInviteForVerifiedEmail,
    createRole,
    updateRole,
    deleteRole,
    listActivityLogs,
    listAdminAuditLogs,
    getOverview,
    close: () => db.close(),
  };
}
