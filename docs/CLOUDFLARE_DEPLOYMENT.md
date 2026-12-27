# Cloudflare Deployment Runbook — PVPT Executive Demo (`v42.1.0`)

This guide documents deploying the **PARS Value Protection Tower (PVPT)** Executive Demo (`server.js` + SQLite + `demo/index.html`) behind **Cloudflare Proxy / Workers / Tunnel** (for example, `https://management.sarang3s.com`).

---

## 1. Origin Hosting Architecture

- **Runtime:** Node.js (`>=22.13` with native `node:sqlite`) running `npm start` (`node server.js`).
- **Listen Port:** `PORT=3000` (bound to `0.0.0.0`).
- **Persistent Storage (Outside Served Directories):**
  - Workspace DB: `PVPT_DATABASE_PATH=/var/data/pvpt/demo.sqlite`
  - Auth/UAM DB: `PVPT_UAM_DATABASE_PATH=/var/data/pvpt/uam.sqlite` (auto-defaults alongside `PVPT_DATABASE_PATH`)
  - Back up the `.sqlite` directory on a regular schedule (SQLite runs in `WAL` mode; use `sqlite3 .backup` or snapshot while stopped).
- **Important:** Do **not** deploy `server.js` as a stateless Cloudflare Worker/Pages function—SQLite requires a persistent origin disk (VPS, Docker volume, or Cloud Tunnel origin host).

---

## 2. Required Environment Variables

Configure on the origin host (see `.env.example`; never commit real passwords):

```env
PORT=3000
PVPT_AUTH_MODE=enabled
PVPT_TRUST_PROXY=2
PVPT_ALLOWED_ORIGINS=https://management.sarang3s.com
PVPT_HIDE_DOCS=true
PVPT_DATABASE_PATH=/var/data/pvpt/demo.sqlite
PVPT_DEFAULT_TIMEZONE=Asia/Tehran
PVPT_ADMIN_EMAIL=admin@your-domain.example
# Optional: leave PVPT_ADMIN_PASSWORD unset to claim via the first-run UI
PVPT_ADMIN_PASSWORD=
```

- **`PVPT_TRUST_PROXY`**: Set to `2` behind Cloudflare + reverse proxy (Nginx/Caddy/Traefik), `1` behind Cloudflare Tunnel directly (`cloudflared`), or `true` if hop count varies.
- **`PVPT_ALLOWED_ORIGINS`**: Comma-separated list of exact public origins permitted to perform state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **`PVPT_HIDE_DOCS=true`**: Returns `404` on `/docs/*` in public/executive demo deployments. When `false`, `/docs/*` still requires authentication (`requireAuth`).

---

## 3. Cloudflare Configuration

### A. DNS / Tunnel
- **Option 1 (Proxied DNS):** Point `management.sarang3s.com` (`A`/`AAAA`/`CNAME`) to your origin IP with **Proxy status: Proxied (orange cloud)**.
- **Option 2 (Cloudflare Tunnel — recommended):** Run `cloudflared` on the origin host forwarding `https://management.sarang3s.com` → `http://127.0.0.1:3000`. Keep port `3000` unexposed to the public internet.

### B. SSL/TLS Mode
- Set **SSL/TLS → Overview → Encryption mode** to **`Full (strict)`**.
- Enable **Always Use HTTPS** (cookies dynamically switch to `Secure; SameSite=None; Partitioned` when `X-Forwarded-Proto: https` is present).

### C. Cache Bypass Rules (Mandatory)
Even though `server.js` emits `Cache-Control: no-store, no-cache, must-revalidate, private`, `CDN-Cache-Control: no-store`, and `Cloudflare-CDN-Cache-Control: no-store` on `/api/*` (and `no-cache` on `/` and `/demo/index.html`), configure an explicit Cloudflare **Cache Rule**:

1. **Rule 1 — Bypass API:**
   - Match: `URI Path` starts with `/api/` OR equals `/data/product-project-fixture.json`
   - Action: **Bypass cache**
2. **Rule 2 — Revalidate App Shell:**
   - Match: `URI Path` equals `/` OR `/demo/index.html`
   - Action: **Respect origin** (uses `Cache-Control: no-cache, must-revalidate`)

### D. Security / WAF Tips
- Allow `PUT` and `PATCH` methods (required for `/api/workspace/:section` and `/api/admin/uam/users/:uid`).
- Ensure Cloudflare does **not** strip `Origin`, `X-Forwarded-Proto`, or `Cookie` headers.
- Keep `/api/health` reachable for uptime checks (it returns no sensitive user data).

---

## 4. 30-Second Pre-Pitch Verification Checklist

Run these checks from a terminal right before an executive presentation:

```bash
# 1. Origin health + Cloudflare no-store header
curl -i -sS https://management.sarang3s.com/api/health | grep -iE "HTTP/|cloudflare-cdn-cache-control|\"status\":\"ok\""

# 2. Docs hidden (expect 404)
curl -sS -o /dev/null -w "docs=%{http_code}\n" https://management.sarang3s.com/docs/07_MANG_07/DATABASE-RELATIONS.md

# 3. Protected API rejects unauthenticated access (expect 401)
curl -sS -o /dev/null -w "workspace_unauth=%{http_code}\n" https://management.sarang3s.com/api/workspace

# 4. Root HTML revalidates cleanly (expect 200)
curl -sS -o /dev/null -w "root=%{http_code}\n" https://management.sarang3s.com/
```

**In Browser:**
1. Confirm dark executive `#homePage` loads cleanly (no alert banner, no macro stress panel, no `DEMO MODE` badge).
2. Confirm portfolio baseline reads **`5,000.0`B Toman**, active carrying-cost rate **`45%`**, and **`6 deviated / 1 healthy`** (`PRJ-MOTOR-01` healthy, `P-1398` compressed/negative NEP due to `45%` carrying cost).
3. If needed, run the 1-click **بازسازی DB (۵,۰۰۰ م.ت)** (`window.pvptV42.rebuildDb5000B()`) reset button before starting the walkthrough.
