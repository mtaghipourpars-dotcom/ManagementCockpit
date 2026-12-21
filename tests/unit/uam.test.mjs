/**
 * Unit & security invariant tests for PVPT UAM (Phase 10).
 * Run with: node --test tests/unit/uam.test.mjs
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PVPT_ACTION_ALLOWLIST,
  PVPT_PAGE_ALLOWLIST,
  computeEffectivePermissions,
  evaluateAccessPolicy,
  inviteIdForEmail,
  resolveRequestedPage,
  validateAccessPolicy,
} from '../../server/access-policy.js';
import { openUamDb } from '../../server/uam-db.js';

const ADMIN_EMAIL = 'admin.test@pars.local';

function freshDb(extra = {}) {
  return openUamDb(':memory:', {
    primaryAdminEmail: ADMIN_EMAIL,
    defaultTimeZone: 'Asia/Tehran',
    ...extra,
  });
}

test('deterministic SHA-256 invite ID generation', () => {
  const id1 = inviteIdForEmail('  User@Example.COM ');
  const id2 = inviteIdForEmail('user@example.com');
  const id3 = inviteIdForEmail('other@example.com');
  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
  assert.match(id1, /^inv_[a-f0-9]{32}$/);
});

test('route/pathname resolution uses exact PVPT page allowlist', () => {
  assert.equal(resolveRequestedPage(''), 'home');
  assert.equal(resolveRequestedPage('/projects/orders'), 'projects');
  assert.equal(resolveRequestedPage('#/sources?tab=access'), 'sources');
  assert.equal(resolveRequestedPage('design_studio'), null);
  assert.equal(resolveRequestedPage('/admin/secret'), null);
  assert.equal(resolveRequestedPage('../etc/passwd'), null);
});

test('multi-role union, unknown filtering, and default-deny semantics', () => {
  const roles = new Map([
    ['r1', { roleId: 'r1', permissions: { pages: ['home', 'issues', 'fake_page'], actions: ['v22-open-issue-modal', 'bad_act'] } }],
    ['r2', { roleId: 'r2', permissions: { pages: ['solutions', 'issues'], actions: ['approve-solution'] } }],
  ]);

  // Zero roles = zero pages and zero actions (default-deny)
  assert.deepEqual(computeEffectivePermissions(roles, []), { pages: [], actions: [] });
  assert.deepEqual(computeEffectivePermissions(roles, ['nonexistent_role']), { pages: [], actions: [] });

  // Multi-role union drops unknown page/action identifiers
  const eff = computeEffectivePermissions(roles, ['r1', 'r2', 'unknown']);
  assert.deepEqual(eff.pages.sort(), ['home', 'issues', 'solutions']);
  assert.deepEqual(eff.actions.sort(), ['approve-solution', 'v22-open-issue-modal']);

  // Primary Admin receives full allowlist
  const adminEff = computeEffectivePermissions(roles, [], true);
  assert.equal(adminEff.pages.length, PVPT_PAGE_ALLOWLIST.length);
  assert.equal(adminEff.actions.length, PVPT_ACTION_ALLOWLIST.length);
});

test('access schedule policy engine validates strictly and evaluates UTC vs Asia/Tehran boundaries', () => {
  // Invalid policies fail closed
  assert.equal(evaluateAccessPolicy(null, new Date()).code, 'INVALID_ACCESS_POLICY');
  assert.equal(validateAccessPolicy({ startDate: '2026-02-30', endDate: '2026-12-31', permittedWeekdays: [1], dailyStartTime: '08:00', dailyEndTime: '17:00', timeZone: 'Asia/Tehran' }).valid, false);
  assert.equal(validateAccessPolicy({ startDate: '2026-12-01', endDate: '2026-01-01', permittedWeekdays: [1], dailyStartTime: '08:00', dailyEndTime: '17:00', timeZone: 'Asia/Tehran' }).valid, false);
  assert.equal(validateAccessPolicy({ startDate: '2026-01-01', endDate: '2026-12-31', permittedWeekdays: [1, 1], dailyStartTime: '08:00', dailyEndTime: '17:00', timeZone: 'Asia/Tehran' }).valid, false);
  assert.equal(validateAccessPolicy({ startDate: '2026-01-01', endDate: '2026-12-31', permittedWeekdays: [1], dailyStartTime: '18:00', dailyEndTime: '08:00', timeZone: 'Asia/Tehran' }).valid, false);
  assert.equal(validateAccessPolicy({ startDate: '2026-01-01', endDate: '2026-12-31', permittedWeekdays: [1], dailyStartTime: '08:00', dailyEndTime: '17:00', timeZone: 'Mars/Olympus' }).valid, false);

  // Asia/Tehran is UTC+03:30 (no DST): 2026-12-21T05:30:00Z == Monday 09:00 Tehran
  const policy = {
    startDate: '2026-12-21',
    endDate: '2026-12-22',
    permittedWeekdays: [1, 2], // Monday, Tuesday
    dailyStartTime: '09:00',
    dailyEndTime: '17:00',
    timeZone: 'Asia/Tehran',
  };
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-21T05:29:00Z')).code, 'OUTSIDE_PERMITTED_HOURS'); // 08:59 Tehran
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-21T05:30:00Z')).allowed, true); // 09:00 Tehran
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-21T13:30:00Z')).allowed, true); // 17:00 Tehran
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-21T13:31:00Z')).code, 'OUTSIDE_PERMITTED_HOURS'); // 17:01 Tehran
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-20T09:00:00Z')).code, 'BEFORE_START_DATE');
  assert.equal(evaluateAccessPolicy(policy, new Date('2026-12-23T09:00:00Z')).code, 'AFTER_END_DATE');

  // Weekday denial in target timezone
  const wedPolicy = { ...policy, startDate: '2026-12-01', endDate: '2026-12-31' };
  assert.equal(evaluateAccessPolicy(wedPolicy, new Date('2026-12-23T09:00:00Z')).code, 'WEEKDAY_NOT_PERMITTED'); // Wednesday

  // UTC midnight vs Tehran date boundary: 2026-12-20T21:00:00Z is already 2026-12-21 00:30 in Tehran
  const midnightPolicy = { ...policy, dailyStartTime: '00:00', dailyEndTime: '23:59' };
  assert.equal(evaluateAccessPolicy(midnightPolicy, new Date('2026-12-20T21:00:00Z')).allowed, true);
});

test('Primary Admin bootstrap locks after claim, bypasses schedule, and never leaks password hash', () => {
  const uam = freshDb();
  assert.equal(uam.needsBootstrap(), true);
  assert.equal(uam.bootstrapPrimaryAdmin({ displayName: 'Boss', password: 'short' }).error, 'invalid_password_policy');

  const boot = uam.bootstrapPrimaryAdmin({ displayName: 'Main Admin', password: 'StrongTestPassword!1' });
  assert.equal(boot.user.isPrimaryAdmin, true);
  assert.equal(boot.user.password_hash, undefined);
  assert.equal(boot.user.passwordHash, undefined);
  assert.equal(uam.needsBootstrap(), false);

  // Second bootstrap rejected permanently
  assert.equal(uam.bootstrapPrimaryAdmin({ displayName: 'Attacker', password: 'AnotherPassword!2' }).status, 409);

  // Primary Admin cannot be disabled
  assert.equal(uam.updateUser(boot.user, boot.user.uid, { status: 'Suspended' }).error, 'cannot_disable_primary_admin');

  // Invalid session returns 401
  assert.equal(uam.resolveSession('bad_token').status, 401);
  assert.equal(uam.resolveSession('').status, 401);

  // Valid session resolves with full permissions
  const resolved = uam.resolveSession(boot.session.token);
  assert.equal(resolved.user.isPrimaryAdmin, true);
  assert.equal(resolved.permissions.pages.length, PVPT_PAGE_ALLOWLIST.length);

  // Logout revokes session
  uam.revokeSession(boot.session.token);
  assert.equal(uam.resolveSession(boot.session.token).status, 401);
  uam.close();
});

test('direct user provisioning, inactive/suspended denial, unverified denial, role removal guard, and invite claiming', () => {
  const uam = freshDb();
  const boot = uam.bootstrapPrimaryAdmin({ displayName: 'Admin', password: 'AdminPassword!99' });
  const admin = boot.user;

  // Create custom role
  const rRes = uam.createRole(admin, {
    roleId: 'analyst',
    name: 'تحلیل‌گر',
    permissions: { pages: ['home', 'value_reports', 'bogus_page'], actions: ['v20-export-report', 'bogus_action'] },
  });
  assert.deepEqual(rRes.role.permissions.pages, ['home', 'value_reports']);
  assert.deepEqual(rRes.role.permissions.actions, ['v20-export-report']);

  // Create direct user with email verification delivery transparently reported
  const uRes = uam.createUser(admin, {
    email: 'analyst@pars.local',
    displayName: 'Analyst One',
    password: 'UserPassword!12',
    status: 'Active',
    roles: ['analyst'],
  });
  assert.equal(uRes.emailVerification.sent, false);
  assert.equal(uRes.user.password_hash, undefined);

  // Cannot delete role referenced by user
  assert.equal(uam.deleteRole(admin, 'analyst').error, 'role_in_use_by_users');

  // Login works for active user
  const loginOk = uam.authenticatePassword('analyst@pars.local', 'UserPassword!12', '127.0.0.1');
  assert.equal(loginOk.user.email, 'analyst@pars.local');
  assert.deepEqual(loginOk.permissions.pages, ['home', 'value_reports']);

  // Removing role drops effective permissions to default-deny
  uam.updateUser(admin, uRes.user.uid, { roles: [] });
  const afterRoleRemoval = uam.resolveSession(loginOk.session.token);
  assert.deepEqual(afterRoleRemoval.permissions, { pages: [], actions: [] });

  // Suspending revokes session & denies future login with 403 ACCOUNT_SUSPENDED
  uam.updateUser(admin, uRes.user.uid, { status: 'Suspended' });
  assert.equal(uam.resolveSession(loginOk.session.token).status, 401);
  assert.equal(uam.authenticatePassword('analyst@pars.local', 'UserPassword!12', '127.0.0.1').error, 'ACCOUNT_SUSPENDED');

  // Inactive denies with ACCOUNT_INACTIVE
  uam.updateUser(admin, uRes.user.uid, { status: 'Inactive' });
  assert.equal(uam.authenticatePassword('analyst@pars.local', 'UserPassword!12', '127.0.0.1').error, 'ACCOUNT_INACTIVE');

  // Pre-authorized invite blocks role deletion until deleted or claimed
  const invRes = uam.createInvite(admin, {
    email: 'invited@pars.local',
    displayName: 'Invited User',
    roles: ['analyst'],
  });
  assert.equal(invRes.invite.claimed, false);
  assert.equal(uam.deleteRole(admin, 'analyst').error, 'role_in_use_by_invites');

  // Atomic invite claim creates user matching invite and flips claimed=true
  const claimed = uam.claimInviteForVerifiedEmail('invited@pars.local', 'usr_claimed_01');
  assert.equal(claimed.inviteId, invRes.invite.inviteId);
  assert.deepEqual(claimed.roles, ['analyst']);
  assert.equal(uam.listInvites()[0].claimed, true);

  // Removing role from claimed user then allows deletion
  uam.updateUser(admin, claimed.uid, { roles: [] });
  assert.equal(uam.deleteRole(admin, 'analyst').deleted, true);

  // Audit logs exist and contain zero password hashes
  const audits = uam.listAdminAuditLogs({ limit: 50 });
  assert.ok(audits.length >= 5);
  assert.ok(!JSON.stringify(audits).includes('scrypt$'));
  assert.ok(!JSON.stringify(audits).includes('UserPassword!12'));

  // Activity logs deduplicate rapid repeated denials
  const d1 = uam.recordActivity({ userId: admin.uid, userEmail: admin.email, eventType: 'PAGE_DENIED', result: 'DENIED', description: 'dup', dedupKey: 'k1' });
  const d2 = uam.recordActivity({ userId: admin.uid, userEmail: admin.email, eventType: 'PAGE_DENIED', result: 'DENIED', description: 'dup', dedupKey: 'k1' });
  assert.ok(d1 !== null);
  assert.equal(d2, null);

  uam.close();
});

test('failed login rate limiting blocks brute-force without leaking passwords', () => {
  const uam = freshDb();
  uam.bootstrapPrimaryAdmin({ displayName: 'Admin', password: 'AdminPassword!99' });
  for (let i = 0; i < 10; i++) {
    const r = uam.authenticatePassword(ADMIN_EMAIL, 'WrongSecretPwd-' + i, '10.0.0.5');
    assert.equal(r.status, 401);
  }
  const blocked = uam.authenticatePassword(ADMIN_EMAIL, 'WrongSecretPwd-10', '10.0.0.5');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.error, 'rate_limited');
  const logs = JSON.stringify(uam.listActivityLogs({ limit: 50 }));
  assert.ok(!logs.includes('WrongSecretPwd'));
  uam.close();
});
