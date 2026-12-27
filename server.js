import express from 'express';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openWorkspaceDb, validateWorkspaceWrite, workspaceCookie } from './server/workspace-db.js';
import { openTotalDemo, totalDemoRouter } from './server/total-demo.js';
import { openUamDb } from './server/uam-db.js';
import { createAdminUamRouter, createAuthRouter, createUamMiddleware, isHttpsRequest, isTrustedSameOrigin } from './server/uam-router.js';

const directory = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const app = express();
const databasePath = process.env.PVPT_DATABASE_PATH === ':memory:' ? ':memory:' :
  path.resolve(process.env.PVPT_DATABASE_PATH || path.join(directory, '.pvpt', 'demo.sqlite'));
const uamDatabasePath = process.env.PVPT_UAM_DATABASE_PATH === ':memory:' ? ':memory:' :
  databasePath === ':memory:' ? ':memory:' :
    path.resolve(process.env.PVPT_UAM_DATABASE_PATH || path.join(path.dirname(databasePath), 'uam.sqlite'));
const publicDirectories = ['data', 'demo', 'docs', 'public'].map(name => nearestRealPath(path.join(directory, name)));
const authEnabled = process.env.PVPT_AUTH_MODE !== 'disabled';

function nearestRealPath(filename) {
  if (existsSync(filename)) return realpathSync(filename);
  return path.join(nearestRealPath(path.dirname(filename)), path.basename(filename));
}

if (databasePath !== ':memory:') {
  const resolved = nearestRealPath(databasePath);
  if (publicDirectories.some(dir => resolved === dir || resolved.startsWith(dir + path.sep))) {
    throw new Error('PVPT_DATABASE_PATH must be outside the served project directories.');
  }
}
if (uamDatabasePath !== ':memory:') {
  const resolved = nearestRealPath(uamDatabasePath);
  if (publicDirectories.some(dir => resolved === dir || resolved.startsWith(dir + path.sep))) {
    throw new Error('PVPT_UAM_DATABASE_PATH must be outside the served project directories.');
  }
}

const storage = openWorkspaceDb(databasePath, {
  fixture: path.join(directory, 'data', 'product-project-fixture.json'),
  reference: path.join(directory, 'data', 'reference-datasets.json')
});
const uam = openUamDb(uamDatabasePath);
const uamMiddleware = createUamMiddleware({ uam, authEnabled });

const scenarioBankPath = nearestRealPath(path.resolve(process.env.PVPT_TOTAL_DEMO_DB ||
  path.join(directory, '.pvpt', 'total-demo.sqlite')));
if (publicDirectories.some(dir => scenarioBankPath === dir || scenarioBankPath.startsWith(dir + path.sep))) {
  throw new Error('PVPT_TOTAL_DEMO_DB must be outside the served project directories.');
}
const scenarioBank = openTotalDemo(scenarioBankPath);

const rawTrustProxy = String(process.env.PVPT_TRUST_PROXY ?? '2').trim().toLowerCase();
const trustProxyValue = rawTrustProxy === 'true' ? true
  : rawTrustProxy === 'false' ? false
  : Number.isFinite(Number(rawTrustProxy)) && rawTrustProxy !== '' ? Number(rawTrustProxy)
  : 2;

app.disable('x-powered-by');
app.set('trust proxy', trustProxyValue);
app.use('/api', (_request, response, next) => {
  response.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.set('CDN-Cache-Control', 'no-store');
  response.set('Cloudflare-CDN-Cache-Control', 'no-store');
  next();
});

function readCookie(request, name) {
  const cookie = (request.get('cookie') || '').split(';').map(value => value.trim())
    .find(value => value.startsWith(name + '='));
  return cookie?.slice(name.length + 1);
}

function sameOrigin(request) {
  return isTrustedSameOrigin(request);
}

app.get('/api/health', (_request, response) => {
  const healthy = storage.health();
  response.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'unavailable', app: 'PVPT Executive Demo', mode: 'DEMO_SYNTHETIC', storage: 'sqlite', authEnabled });
});

// Authentication & Primary Admin UAM endpoints
app.use('/api/auth', createAuthRouter({ uam, middleware: uamMiddleware, authEnabled }));
app.use('/api/admin/uam', createAdminUamRouter({ uam, middleware: uamMiddleware }));

app.get('/api/catalog', uamMiddleware.requireAuth, (_request, response) => {
  response.json({ fixture: storage.readReference('fixture'), reference: storage.readReference('reference') });
});

app.get('/data/product-project-fixture.json', uamMiddleware.requireAuth, (_request, response) => {
  response.set('Cache-Control', 'no-store').json(storage.readReference('fixture'));
});

function getWorkspace(request, response, create) {
  let id = storage.workspaceId(readCookie(request, workspaceCookie));
  if (!id && create) {
    const created = storage.createWorkspace();
    id = created.id;
    const isHttps = isHttpsRequest(request);
    response.cookie(workspaceCookie, created.token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: isHttps ? 'none' : 'lax',
      partitioned: isHttps,
      maxAge: 365 * 24 * 60 * 60 * 1000
    });
  }
  return id;
}

app.get('/api/workspace', uamMiddleware.requireAuth, (request, response) => {
  response.json(storage.readWorkspace(getWorkspace(request, response, true)));
});

app.put('/api/workspace/:section', uamMiddleware.requireAuth, express.json({ limit: '2mb' }), (request, response) => {
  if (!sameOrigin(request)) return response.status(403).json({ error: 'cross_origin_write' });
  const id = storage.workspaceId(readCookie(request, workspaceCookie));
  if (!id) return response.status(428).json({ error: 'workspace_required' });
  const section = request.params.section;
  const invalid = validateWorkspaceWrite(section, request.body);
  if (invalid) return response.status(400).json({ error: invalid });
  const result = storage.saveWorkspace(id, section, request.body.revision, request.body.value);
  if (result.invalid) return response.status(400).json({ error: result.invalid });
  if (result.conflict) return response.status(409).json({ error: 'revision_conflict', revision: result.revision, value: result.value });
  response.json(result);
});

app.use('/api/total-demo', uamMiddleware.requireAuth, totalDemoRouter({ bank: scenarioBank, storage, getWorkspace, allowWrite: sameOrigin }));

app.use('/api', (_request, response) => response.status(404).json({ error: 'not_found' }));

app.use((request, response, next) => {
  if (request.path === '/' || request.path === '/demo/' || request.path === '/demo/index.html' || request.path === '/index.html') {
    response.set('Cache-Control', 'no-cache, must-revalidate');
    response.set('CDN-Cache-Control', 'no-cache');
  }
  next();
});

app.use('/demo', express.static(path.join(directory, 'demo')));
app.use('/docs', (request, response, next) => {
  if (process.env.PVPT_HIDE_DOCS === 'true') {
    return response.status(404).json({ error: 'not_found' });
  }
  return uamMiddleware.requireAuth(request, response, next);
}, express.static(path.join(directory, 'docs')));
app.use(express.static(path.join(directory, 'demo')));

app.get('/', (_request, response) => {
  response.set('Cache-Control', 'no-cache, must-revalidate');
  response.set('CDN-Cache-Control', 'no-cache');
  response.sendFile(path.join(directory, 'demo', 'index.html'));
});

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);
  if (error.type === 'entity.too.large') return response.status(413).json({ error: 'payload_too_large' });
  if (error.type === 'entity.parse.failed') return response.status(400).json({ error: 'invalid_json' });
  if (error.code?.includes('SQLITE')) return response.status(503).json({ error: 'database_unavailable' });
  console.error('PVPT request failed:', error.code || error.name);
  response.status(500).json({ error: 'internal_error' });
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`PVPT server running on http://0.0.0.0:${server.address().port} (auth=${authEnabled ? 'enabled' : 'disabled'})`);
});

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  // Let in-flight requests finish first. A browser may keep a connection
  // open across restart, so bound the time it can delay shutdown.
  const deadline = setTimeout(() => server.closeAllConnections(), 2000);
  deadline.unref();
  server.close(() => {
    clearTimeout(deadline);
    scenarioBank.close();
    storage.close();
    uam.close();
  });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, stop);
