# Phase 7 — Final QA and deployment preparation

**Run date:** 2026-12-13 (Asia/Kolkata)  
**Scope:** Final testing, bug fixing, and deployment preparation for the existing Phases 1–6. No new product features or redesign were added.  
**Outcome:** Automated API and browser checks pass. Deployment instructions are prepared. **No production deployment or live provider validation was performed.**

## Findings and fixes

### 1. Production session cookies would not reliably survive a separate-origin Vercel/Render setup

The existing production cookie used `SameSite=Lax`. If the browser calls a Render `onrender.com` API directly from a Vercel `vercel.app` frontend, that is a cross-site request and the session cookie may not be sent, despite credentialed CORS.

**Fixed:** production cookies now use `SameSite=None; Secure; HttpOnly; Path=/`; development/test keeps `SameSite=Lax` over local HTTP. Logout clears the cookie with matching attributes. Production enables Express proxy trust for the HTTPS-terminating host. The deployment guide recommends a Vercel `/api` reverse rewrite or same-site custom domains because browser privacy settings can block third-party cookies.

### 2. Production write requests needed explicit CSRF/origin enforcement

CORS alone does not reject every cross-origin write request before it reaches an endpoint.

**Fixed:** production `POST`, `PUT`, `PATCH`, and `DELETE` requests now require an `Origin` matching the exact configured frontend allowlist. CORS remains credentialed and allowlist-based. Missing or untrusted write origins receive 403; trusted preflight requests continue to work.

### 3. Production origin configuration could be unsafe or malformed

A production `CLIENT_ORIGIN` using plain HTTP, a wildcard, an invalid URL, or a path could produce broken or overly broad trust settings.

**Fixed:** production startup validation now requires one or more exact HTTPS origins and rejects wildcards and paths. The same origin helper is used by CORS and the write-origin guard.

### 4. Gemini data-use notice needed more context

The tutor UI already disclosed that prompts and course PDFs are sent to Google and not retained by Semester.ai, but it did not direct students to review the data-use terms for the configured provider plan.

**Fixed:** the existing privacy notice now tells students that Google processes this content under the configured account's terms, asks them to check their institution's approved plan before sharing course material, and repeats the warning against personal/confidential data. The mobile browser test asserts that disclosure is visible. No provider-side data policy was changed or live-tested.

### Regression-test improvements

- Auth integration now verifies the stored bcrypt hash is not the plaintext password and both correct and incorrect password comparisons behave as expected.
- Session integration verifies registration, login, cookie persistence across `/me`, logout cookie expiry, and rejection of the logged-out session.
- Production tests verify `Secure`, `HttpOnly`, `SameSite=None`, credentialed CORS, allowlisted preflight, and rejected missing/untrusted origins.
- Added production environment-schema tests, a connected-database health-endpoint test, and a Playwright Chromium browser suite.

No other critical defect was confirmed in the exercised flows. The first browser-test attempt had brittle test locators and an overly short mock timer; those were test-harness issues, corrected before the final passing run.

## Verification coverage

### API/integration tests — 19 passing

Coverage includes:

- Student registration, normalized login, bcrypt hashing and comparison, session restoration, logout, role injection rejection, and protected administrator routes.
- Admin login/overview and active account counts.
- Admin subject/unit/topic CRUD; student semester scoping and private progress.
- PDF upload validation, semester-scoped material access, and the expected unconfigured-Cloudinary response. Provider network calls are stubbed.
- Semester-scoped questions and mock tests; active answer secrecy; attempt ownership; answer saving; server-side expiry and grading.
- Gemini tutor access, semester/unit checks, retrieved PDF scoping, and request construction. The external Gemini request is stubbed.
- Admin/student exam schedule access and period filters.
- `/api/health` returning ready when the test MongoDB connection is established.
- Production cookie/CORS/origin behavior and exact HTTPS environment configuration.

The API integration suite uses `mongodb-memory-server`; it is not an Atlas connectivity test.

### Browser tests — 6 passing

Chromium tests run against Vite with mocked `/api` and provider responses. They cover:

- Protected-route redirect, student login, session restoration on reload, and student rejection from an admin route.
- Student registration form submission and successful authentication.
- Dashboard progress failure, visible error feedback, retry, and recovery.
- Mobile-width navigation, no horizontal overflow, a countdown that updates with the clock, tutor privacy notice/question/response/source label, and the PDF preview modal/iframe shell.
- Mock-test start, answer persistence, timer expiry, automatic submission, and result display.
- Admin schedule form submission, including conversion of 9:00 IST to `03:30Z`.

The PDF browser test uses a stub URL/PDF response; it does not prove Cloudinary delivery or production PDF rendering.

## Final command results

| Command | Result |
|---|---|
| `npm run typecheck` | Passed — server and client |
| `npm run typecheck:e2e` | Passed — Playwright config and browser tests |
| `npm test` | Passed — 19/19 tests, 0 failed |
| `npm run test:e2e` | Passed — 6/6 Chromium tests, 0 failed |
| `npm run build` | Passed — server TypeScript build and client Vite production build |
| `npm audit` | Passed — 0 vulnerabilities reported |

The client build emitted a 463.53 kB JavaScript bundle (126.63 kB gzip) and 38.86 kB CSS (7.56 kB gzip) with Vite 6.4.6.

## Deployment instructions

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the prepared step-by-step setup covering:

- Vercel monorepo build/output settings and an external `/api` rewrite to Render.
- Render Node web-service commands, health path, environment variables, and admin bootstrap.
- MongoDB Atlas user, SRV URI, and Render outbound-IP allowlist.
- Cloudinary PDF credentials and server-only Gemini API configuration.
- Production HTTPS origin allowlists, credentialed CORS, CSRF/origin protection, and cookie behavior.
- Required real-world post-deployment smoke tests.

## Remaining limitations / unverified work

- **Not deployed:** no Vercel or Render project, domain, live API URL, or production build was configured. Do not interpret the successful local tests as deployment success.
- **No Atlas validation:** no live Atlas credentials/network allowlist were available. MongoDB behavior was tested against a temporary local test instance only.
- **No Cloudinary validation:** no upload/delete was made using real Cloudinary credentials. The integration tests stub provider calls.
- **No Gemini validation:** no request was made with a live Gemini key. The account's key type, quota, billing, model access, latency, and data terms must be checked during deployment.
- **No deployed cookie/CORS test:** production flags and origin rules were tested in-process; actual browser cookie persistence through Vercel/Render, TLS termination, rewrites, DNS, and third-party-cookie policies remain to be tested against the chosen domains.
- Browser end-to-end tests intentionally mock API responses. Use the deployment checklist in `DEPLOYMENT.md` for live role/semester isolation, file storage, tutor, countdown, and cookie checks.
- Express rate limits use the package's in-memory store; if the API is scaled horizontally, configure a shared rate-limit store so limits are consistent across instances.
- Existing feature boundaries remain: no expanded analytics or account editing; Cloudinary URLs can be shared by recipients; the tutor is not a substitute for an authoritative course source.
