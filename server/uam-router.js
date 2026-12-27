/**
 * Express authentication, authorization, and Primary Admin UAM router for PVPT.
 *
 * Supports:
 * - Authorization: Bearer <token> header (preferred for API callers)
 * - HttpOnly; Secure; SameSite=None; Partitioned session cookie (iframe-safe reload persistence)
 * - Same-origin verification via Origin matching X-Forwarded-Host / Host or X-Requested-With header
 *   on cookie-authenticated mutating requests.
 */
import express from 'express';
import { allowedCartablesForPermissions } from './access-policy.js';

export const UAM_SESSION_COOKIE = 'pvpt_auth_session';
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function readCookieValue(request, name) {
  const header = request.get('cookie') || '';
  const match = header
    .split(';')
    .map((v) => v.trim())
    .find((v) => v.startsWith(name + '='));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

function extractToken(request) {
  const auth = request.get('authorization') || '';
  if (auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookieToken = readCookieValue(request, UAM_SESSION_COOKIE);
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return { token: '', source: 'none' };
}

export function isHttpsRequest(request) {
  if (request.secure) return true;
  const fwdProto = String(request.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  return fwdProto === 'https';
}

function getAllowedOrigins() {
  return String(process.env.PVPT_ALLOWED_ORIGINS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => {
      try {
        return new URL(v).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

function extractRequestOrigin(request) {
  const origin = request.get('origin');
  if (origin) return origin.trim();
  const referer = request.get('referer');
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      return referer.trim();
    }
  }
  return '';
}

export function isTrustedSameOrigin(request) {
  const method = (request.method || 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;

  const candidateOrigin = extractRequestOrigin(request);
  if (candidateOrigin) {
    let parsed;
    try {
      parsed = new URL(candidateOrigin);
    } catch {
      return false;
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(parsed.origin)) return true;

    const forwardedHost = String(request.get('x-forwarded-host') || request.get('host') || '').split(',')[0].trim();
    const forwardedProto = String(request.get('x-forwarded-proto') || request.protocol || 'http').split(',')[0].trim().toLowerCase();
    if (forwardedHost && ['http', 'https'].includes(forwardedProto)) {
      const expectedOrigin = `${forwardedProto}://${forwardedHost}`;
      if (parsed.origin === expectedOrigin) return true;
    }
    return false;
  }

  if (request.get('authorization')?.startsWith('Bearer ')) return true;
  if (request.get('x-requested-with') === 'PVPT') return true;
  const fetchSite = request.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return false;
  return true;
}

function setSessionCookie(request, response, token) {
  const isHttps = isHttpsRequest(request);
  response.cookie(UAM_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });
}

function clearSessionCookie(request, response) {
  const isHttps = isHttpsRequest(request);
  response.clearCookie(UAM_SESSION_COOKIE, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
  });
}

function clientIp(request) {
  const fwd = request.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  return String(request.socket?.remoteAddress || 'unknown').slice(0, 64);
}

export function createUamMiddleware({ uam, authEnabled = true }) {
  function requireAuth(request, response, next) {
    if (!authEnabled) {
      request.uam = {
        bypassed: true,
        user: null,
        permissions: null,
        isPrimaryAdmin: false,
      };
      return next();
    }
    const { token, source } = extractToken(request);
    if (!token) {
      return response.status(401).json({ error: 'unauthenticated', message: 'Authentication required.' });
    }
    if (source === 'cookie' && !isTrustedSameOrigin(request)) {
      return response.status(403).json({ error: 'cross_origin_write', message: 'Cross-origin request rejected.' });
    }
    let resolved;
    try {
      resolved = uam.resolveSession(token, new Date());
    } catch {
      return response.status(503).json({ error: 'auth_service_unavailable' });
    }
    if (resolved.error) {
      if (resolved.status === 403 && resolved.user) {
        uam.recordActivity({
          userId: resolved.user.uid,
          userEmail: resolved.user.email,
          eventType: 'ACCESS_DENIED',
          result: 'DENIED',
          description: `Denied ${request.method} ${request.originalUrl}: ${resolved.error}`,
          metadata: { code: resolved.error, path: request.originalUrl },
          dedupKey: `${resolved.user.uid}|${resolved.error}|${request.path}`,
        });
      }
      return response.status(resolved.status).json({ error: resolved.error, detail: resolved.detail || null });
    }
    request.uam = {
      bypassed: false,
      user: resolved.user,
      permissions: resolved.permissions,
      isPrimaryAdmin: resolved.user.isPrimaryAdmin,
      token,
    };
    return next();
  }

  function requirePrimaryAdmin(request, response, next) {
    return requireAuth(request, response, () => {
      if (!authEnabled || request.uam.isPrimaryAdmin) return next();
      uam.recordActivity({
        userId: request.uam.user?.uid,
        userEmail: request.uam.user?.email,
        eventType: 'ADMIN_ACCESS_DENIED',
        result: 'DENIED',
        description: `Non-admin attempted ${request.method} ${request.originalUrl}`,
        metadata: { path: request.originalUrl },
        dedupKey: `${request.uam.user?.uid}|ADMIN_DENIED|${request.path}`,
      });
      return response.status(403).json({ error: 'admin_required' });
    });
  }

  function requirePermission({ page = null, action = null } = {}) {
    return (request, response, next) =>
      requireAuth(request, response, () => {
        if (!authEnabled || request.uam.isPrimaryAdmin) return next();
        const perms = request.uam.permissions || { pages: [], actions: [] };
        if (page && !perms.pages.includes(page)) {
          uam.recordActivity({
            userId: request.uam.user?.uid,
            userEmail: request.uam.user?.email,
            eventType: 'PAGE_DENIED',
            result: 'DENIED',
            description: `Page access denied: ${page}`,
            metadata: { page },
            dedupKey: `${request.uam.user?.uid}|PAGE|${page}`,
          });
          return response.status(403).json({ error: 'forbidden_page', page });
        }
        if (action && !perms.actions.includes(action)) {
          uam.recordActivity({
            userId: request.uam.user?.uid,
            userEmail: request.uam.user?.email,
            eventType: 'ACTION_DENIED',
            result: 'DENIED',
            description: `Action access denied: ${action}`,
            metadata: { action },
            dedupKey: `${request.uam.user?.uid}|ACTION|${action}`,
          });
          return response.status(403).json({ error: 'forbidden_action', action });
        }
        return next();
      });
  }

  return { requireAuth, requirePrimaryAdmin, requirePermission };
}

export function createAuthRouter({ uam, middleware, authEnabled = true }) {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.get('/status', (_request, response) => {
    if (!authEnabled) {
      return response.json({ authEnabled: false, needsBootstrap: false, defaultTimeZone: uam.defaultTimeZone });
    }
    response.json({
      authEnabled: true,
      needsBootstrap: uam.needsBootstrap(),
      defaultTimeZone: uam.defaultTimeZone,
      selfRegistration: false,
      methods: ['password'],
    });
  });

  router.post('/bootstrap', (request, response) => {
    if (!authEnabled) return response.status(400).json({ error: 'auth_disabled' });
    if (!isTrustedSameOrigin(request)) return response.status(403).json({ error: 'cross_origin_write' });
    if (!uam.needsBootstrap()) return response.status(409).json({ error: 'bootstrap_already_completed' });
    const result = uam.bootstrapPrimaryAdmin({
      displayName: request.body?.displayName,
      password: request.body?.password,
    });
    if (result.error) return response.status(result.status || 400).json({ error: result.error });
    setSessionCookie(request, response, result.session.token);
    return response.status(201).json({
      user: result.user,
      permissions: result.permissions,
      allowedCartables: allowedCartablesForPermissions(result.permissions, true),
      token: result.session.token,
      expiresAt: result.session.expiresAt,
    });
  });

  router.post('/login', (request, response) => {
    if (!authEnabled) return response.status(400).json({ error: 'auth_disabled' });
    if (!isTrustedSameOrigin(request)) return response.status(403).json({ error: 'cross_origin_write' });
    const email = request.body?.email;
    const password = request.body?.password;
    const result = uam.authenticatePassword(email, password, clientIp(request));
    if (result.error) {
      console.info(`[UAM] login_denied code=${result.error} ip=${clientIp(request)}`);
      return response.status(result.status || 401).json({ error: result.error, detail: result.detail || null });
    }
    setSessionCookie(request, response, result.session.token);
    return response.json({
      user: result.user,
      permissions: result.permissions,
      allowedCartables: allowedCartablesForPermissions(result.permissions, result.user.isPrimaryAdmin),
      token: result.session.token,
      expiresAt: result.session.expiresAt,
    });
  });

  router.post('/logout', (request, response) => {
    const { token } = extractToken(request);
    if (token) {
      const resolved = uam.resolveSession(token, new Date());
      uam.revokeSession(token);
      if (resolved.user) {
        uam.recordActivity({
          userId: resolved.user.uid,
          userEmail: resolved.user.email,
          eventType: 'LOGOUT',
          result: 'SUCCESS',
          description: 'User signed out.',
        });
      }
    }
    clearSessionCookie(request, response);
    return response.json({ ok: true });
  });

  // Neutral anti-enumeration password reset guidance endpoint (no email provider in local SQLite mode).
  router.post('/password-reset-request', (request, response) => {
    const ip = clientIp(request);
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase().slice(0, 254) : '';
    if (email) {
      uam.recordActivity({
        userEmail: null,
        eventType: 'PASSWORD_RESET_REQUESTED',
        result: 'INFO',
        description: 'Password reset requested (neutral response returned; automated email not configured).',
        metadata: { ip },
        dedupKey: `reset|${ip}`,
      });
    }
    return response.json({
      ok: true,
      message: 'If the account exists, please contact the Primary Admin to reset your password (automated email delivery is not configured).',
    });
  });

  router.get('/me', middleware.requireAuth, (request, response) => {
    if (!authEnabled) {
      return response.json({ authEnabled: false, user: null, permissions: null });
    }
    return response.json({
      authEnabled: true,
      user: request.uam.user,
      permissions: request.uam.permissions,
      allowedCartables: allowedCartablesForPermissions(request.uam.permissions, request.uam.isPrimaryAdmin),
      serverTime: new Date().toISOString(),
    });
  });

  router.post('/resync', middleware.requireAuth, (request, response) => {
    if (!authEnabled) return response.json({ authEnabled: false });
    return response.json({
      user: request.uam.user,
      permissions: request.uam.permissions,
      allowedCartables: allowedCartablesForPermissions(request.uam.permissions, request.uam.isPrimaryAdmin),
      serverTime: new Date().toISOString(),
    });
  });

  return router;
}

export function createAdminUamRouter({ uam, middleware }) {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));
  router.use(middleware.requirePrimaryAdmin);

  router.get('/overview', (_request, response) => {
    response.json(uam.getOverview());
  });

  router.post('/users', (request, response) => {
    const result = uam.createUser(request.uam.user, request.body);
    if (result.error) return response.status(result.status || 400).json(result);
    response.status(201).json(result);
  });

  router.patch('/users/:uid', (request, response) => {
    const result = uam.updateUser(request.uam.user, request.params.uid, request.body);
    if (result.error) return response.status(result.status || 400).json(result);
    response.json(result);
  });

  router.post('/invites', (request, response) => {
    const result = uam.createInvite(request.uam.user, request.body);
    if (result.error) return response.status(result.status || 400).json(result);
    response.status(201).json(result);
  });

  router.delete('/invites/:inviteId', (request, response) => {
    const result = uam.deleteInvite(request.uam.user, request.params.inviteId);
    if (result.error) return response.status(result.status || 400).json(result);
    response.json(result);
  });

  router.post('/roles', (request, response) => {
    const result = uam.createRole(request.uam.user, request.body);
    if (result.error) return response.status(result.status || 400).json(result);
    response.status(201).json(result);
  });

  router.patch('/roles/:roleId', (request, response) => {
    const result = uam.updateRole(request.uam.user, request.params.roleId, request.body);
    if (result.error) return response.status(result.status || 400).json(result);
    response.json(result);
  });

  router.delete('/roles/:roleId', (request, response) => {
    const result = uam.deleteRole(request.uam.user, request.params.roleId);
    if (result.error) return response.status(result.status || 400).json(result);
    response.json(result);
  });

  router.get('/activity-logs', (request, response) => {
    response.json({
      logs: uam.listActivityLogs({
        email: request.query.email,
        eventType: request.query.eventType,
        fromDate: request.query.fromDate,
        toDate: request.query.toDate,
        limit: request.query.limit,
      }),
    });
  });

  router.get('/audit-logs', (request, response) => {
    response.json({
      logs: uam.listAdminAuditLogs({
        email: request.query.email,
        action: request.query.action,
        fromDate: request.query.fromDate,
        toDate: request.query.toDate,
        limit: request.query.limit,
      }),
    });
  });

  return router;
}
