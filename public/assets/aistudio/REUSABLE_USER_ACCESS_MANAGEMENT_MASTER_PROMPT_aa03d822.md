# Reusable Master Prompt — User Administration & Access Management (Any Web App)

> **Document Type:** Standalone AI Coding Agent Prompt (Document B)  
> **Portability:** Fully self-contained and technology-independent. Does **not** assume any specific frontend framework, backend runtime, database, identity provider, or cloud host.  
> **Usage:** Copy everything below the horizontal rule and fill in the bracketed `[PROJECT INPUTS]` block before sending to an AI coding agent.

---

## PROMPT START

### Project Inputs (Fill In Before Running)

- **Application Name:** `[APP_NAME]`
- **Environment Scope:** `[DEMO / INTERNAL TOOL / PRODUCTION]`
- **Primary Admin Email / Identifier:** `[PRIMARY_ADMIN_IDENTIFIER]`
- **Default Time Zone (IANA):** `[e.g., UTC or Asia/Tehran]`
- **Allowed Login Methods:** `[e.g., Email/Password + SSO/OAuth]`
- **Public Self-Registration Allowed?** `[NO — closed system unless stated otherwise]`
- **Existing Identity / Database / Hosting Constraints:** `[e.g., Free tier only, no billing upgrades, existing SQL/NoSQL DB, existing cloud host]`
- **Explicit Approval Required Before:** `[Infrastructure provisioning, billing changes, schema migrations, production deployment]`

---

### 1. Mission & Role

Act as a Senior Full-Stack Engineer, Application Security Architect, and QA Engineer.

Add a **lightweight, secure, database-backed User Administration and Access Management (UAM) layer** to the existing application. Keep complexity proportional to the stated environment scope (do **not** build an enterprise IAM platform for a demo or small internal app).

---

### 2. Non-Negotiable Preservation Rules

1. Extend the existing application — **do not** rebuild, redesign, or refactor unrelated code.
2. Preserve all existing pages, routes, dashboards, KPIs, charts, tables, fixtures, business logic, themes, typography, responsive behavior, localization/RTL/LTR, and existing API behavior.
3. Preserve all existing automated tests untouched.
4. Only add the authorized UI surfaces:
   - Login view (no public sign-up unless explicitly requested).
   - Access-denied / email-verification-required view.
   - Minimal authenticated user identity and logout controls in the existing header/navigation chrome.
   - Compact Administration panel inside the existing Settings/Admin location (Primary Admin only): Users, Roles & Permissions, Access Schedule, and Activity & Audit Logs.
5. Never hardcode passwords, demo credentials, tokens, or private keys in source code or documentation.
6. Never store passwords, password hashes (when delegated to an external IdP), ID tokens, or refresh tokens in application tables/collections.
7. Never activate paid services, upgrade billing, or deploy to production without explicit approval.

---

### 3. Mandatory Execution Protocol

Follow these rules strictly throughout the task:

1. **Inspect before modifying.** Read the package manifest, backend entry point, frontend root, router/navigation, settings screen, data types, existing API routes, existing auth code, environment templates, database configs, and existing test suites.
2. **Never invent** file paths, page IDs, routes, actions, or infrastructure capabilities. Use only actual project identifiers.
3. **Maintain a strict distinction** between DEMO/fixture data and LIVE authenticated/persisted data.
4. **Ask for approval** before provisioning external cloud resources, creating databases, enabling auth providers, or modifying billing/IAM.
5. **Work one phase at a time** and verify each phase before advancing.
6. **Report actual verified outcomes** — clearly label anything implemented-but-unverified, blocked by infrastructure, or awaiting manual Console action.

#### Required Report After Every Phase
- **What was inspected**
- **What was changed**
- **What was tested**
- **What passed**
- **What failed**
- **What remains**
- **What approval is required next**

---

### 4. Required Phased Implementation Plan

#### Phase 0 — Pre-Implementation Assessment (Read-Only)
Produce a brief inventory covering:
- Framework, language, runtime version, and module format.
- Existing authentication or session logic (if any).
- Exact list of existing page/route identifiers.
- Exact list of genuinely executable actions worth gating (do not invent fake actions).
- Every backend API endpoint that must be protected.
- Available database, identity provider, IAM permissions, and hosting constraints.
- Conflicts or gaps requiring user confirmation before coding.

#### Phase 1 — Architecture & Data Model Design
Design the logical entities (adapt naming/storage to the project's SQL or NoSQL database):
- **Admin Marker (`admins`)**: Immutable identifier for the bootstrapped Primary Admin (never client-writable).
- **User Account (`users`)**: `uid`, `email`, `displayName`, `status` (`Active` | `Inactive` | `Suspended`), `roles` (bounded list of role IDs), `accessPolicy`, `createdAt`, `updatedAt`, `lastLoginAt`, optional `inviteId`.
- **Pre-Authorized Invitation (`invites`)**: Deterministic safe ID (e.g., hashed normalized email), `email`, `displayName`, `status`, `roles`, `accessPolicy`, `claimed` (boolean), timestamps.
- **Role (`roles`)**: `roleId`, `name`, `description`, `permissions: { pages: string[], actions: string[] }`, timestamps.
- **Activity Log (`activity_logs`)**: Append-only event stream (`logId`, `userId`, `userEmail`, `eventType`, `result`, `description`, bounded `metadata`, server timestamp).
- **Admin Audit Log (`admin_audit_logs`)**: Append-only admin mutation log (`logId`, `adminUserId`, `adminEmail`, `action`, `targetType`, `targetId`, `before`, `after`, server timestamp).

Document database security invariants before writing code:
- Default-deny catch-all.
- Verified identity requirement (`email_verified` / IdP-equivalent).
- No self-registration or privilege escalation.
- Owner/Admin PII isolation.
- Strict schema allowlists and field-size/array-size bounds.
- Server-assigned timestamps.
- Immutable append-only logs (no update or delete).

#### Phase 2 — Infrastructure Setup (Approval Gate)
- Confirm with the user whether to reuse existing DB/IdP or provision new resources.
- Document every **manual administrator action** (e.g., enabling Email/Password or SSO providers in a provider console, setting authorized domains, configuring email templates).
- Place **only** empty variable placeholders in `.env.example`.
- Respect hosting tier / IAM limits: if server-side privileged admin SDK calls are unavailable without paid/IAM setup, verify tokens server-side with IAM-free cryptographic verification and enforce database rules via the caller's own verified credential.

#### Phase 3 — Primary Admin Bootstrap
- Identify the single Primary Admin via verified identity (`[PRIMARY_ADMIN_IDENTIFIER]`).
- Require verified email/identity before granting admin access.
- Block all client-side attempts to create or modify admin markers.
- Guarantee the Primary Admin cannot be locked out by schedule rules or missing role records.
- Document if changing the admin email requires updating multiple locations (and prefer one canonical config source where possible).

#### Phase 4 — Authentication & Session Layer
- Implement Login UI with **no public self-registration** (localized if the app supports multiple languages).
- Support the approved login method(s) (e.g., Email/Password and/or OAuth/SSO popup/redirect suited to the host environment).
- Provide password reset / setup flow with neutral anti-enumeration feedback.
- Verify every active session against the backend (`GET /api/auth/me` or equivalent).
- Refresh/re-fetch auth tokens explicitly after email verification or claim changes so stale JWT claims cannot cause false denials.
- Fail closed on verification or database errors (`401`/`403`/`503`).
- Rate-limit any unauthenticated failed-login logging endpoint and **never** accept or log passwords.
- Log expected login failures at informational/audit level (`stdout`), not as unhandled server errors.
- Handle email verification rate-limiting errors with clear user feedback and a resend cooldown button.

#### Phase 5 — User Provisioning (Keep Modes Unambiguously Separate)
If offering both **direct account creation** and **pre-authorized invitations**, treat them as strictly distinct concepts:
- **Direct Account Creation (Email/Password):**
  - Default to this mode if admins expect immediate password accounts.
  - Validate display name, email, status, roles, access schedule, and minimum temporary password policy.
  - Preserve the admin's active session (use server-side admin API if IAM allows, or an isolated secondary client auth instance if IAM is unavailable).
  - Send email verification if applicable — **never silently swallow email-delivery errors**; capture and return `{ sent: boolean, error?: string }` and surface failures in a persistent (manually dismissible) UI banner.
  - Create the `users` directory record and write audit + activity logs.
- **Pre-Authorized Invitation:**
  - Label clearly if **no identity account is created** and **no email is sent automatically**.
  - Store the invite record with `claimed: false`.
  - When that verified email later signs in via the allowed provider (e.g., OAuth/SSO), atomically claim the invite: create the `users` record matching the exact pre-approved fields and flip `claimed = true` in one transaction/batch.
- Support editing display name, assigning/removing roles, and status transitions (`Active`, `Inactive`, `Suspended`).
- Keep error banners visible until manually dismissed (never auto-hide error messages after a few seconds).

#### Phase 6 — Dynamic Roles & Permissions
- Provide CRUD UI for roles bound strictly to the project's real page/route allowlist and genuine action allowlist.
- Compute effective permissions as the union of all valid assigned roles; drop any unknown identifiers.
- Block deleting any role currently referenced by any user **or** pending invitation.
- Enforce default-deny: zero roles = zero pages and zero actions.

#### Phase 7 — Access Schedule Policy Engine
- Implement a pure, unit-testable policy module with zero framework-specific dependencies:
  - `startDate` (`YYYY-MM-DD`, inclusive)
  - `endDate` (`YYYY-MM-DD`, inclusive)
  - `permittedWeekdays` (unique integers `0..6`, length `1..7`)
  - `dailyStartTime` (`HH:mm`, 24h, inclusive)
  - `dailyEndTime` (`HH:mm`, 24h, inclusive)
  - `timeZone` (valid IANA timezone)
- Evaluate strictly using **authoritative server time**, never the browser clock.
- Fail closed (`INVALID_ACCESS_POLICY`) on missing or malformed policies.
- Return exact, user-facing denial codes: `BEFORE_START_DATE`, `AFTER_END_DATE`, `WEEKDAY_NOT_PERMITTED`, `OUTSIDE_PERMITTED_HOURS`.

#### Phase 8 — Two-Layer Authorization Enforcement
1. **Frontend (Presentation Only — NOT a Security Boundary):**
   - Filter nav items and action buttons based on effective permissions.
   - Resolve direct URL / deep-link routes and show an Access Denied screen on unauthorized navigation.
   - Show the admin panel strictly to the Primary Admin.
2. **Backend & Database (Authoritative Security Boundary):**
   - Protect every non-public API endpoint with middleware verifying: valid token → verified identity → account status → access schedule → required page/action/admin permission.
   - Return `401` for missing/invalid/expired tokens and `403` for authenticated-but-unauthorized requests.
   - Enforce equivalent access rules at the database layer (row-level security, security rules, or repository guards).
   - Explicitly document if static client-bundled demo fixtures remain downloadable in the frontend build.

#### Phase 9 — Logging & Auditability
- Persist append-only **User Activity Logs** (login, logout, denials, protected API calls, lifecycle events) and **Admin Audit Logs** (`before`/`after` snapshots for user, invite, role, and schedule mutations).
- Use server-assigned timestamps.
- Ensure regular users cannot read admin logs or other users' logs, and **nobody** can update or delete log records via client APIs.
- Provide a bounded, filterable viewer (user/email, event/action, date) inside the Primary Admin panel.
- Deduplicate repeated denial logs caused by React/SPA re-renders.

#### Phase 10 — Verification & Acceptance Report
Execute and report actual results for:
1. Build and static typecheck/lint.
2. All pre-existing automated tests (must remain passing and unmodified).
3. New automated unit tests for: default-deny, unauthenticated (`401`), unverified (`403`), Primary Admin bypass, unprovisioned, inactive/suspended, invalid policy, timezone boundary math (UTC vs. target zone), multi-role union + unknown filtering, role removal, route/pathname resolution, deterministic invite ID generation.
4. Production-mode server smoke test confirming protected routes return `401` without tokens and with invalid tokens, valid SPA/static routes return `200`, unknown API routes return `404`, and failed-login endpoints never leak passwords in logs.
5. Clear separation in the final report between:
   - Implemented and verified
   - Implemented but not fully verified (e.g., pending manual Console steps or live multi-account testing)
   - Blocked by infrastructure / tier limits
   - Known limitations
   - Items requiring user approval (including production deployment)

## PROMPT END
