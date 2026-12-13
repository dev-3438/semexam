# Production Deployment — Vercel + Render

**Preparation only:** this repository has not been deployed. No production Atlas, Render, Vercel, Cloudinary, or Gemini credentials were available during Phase 7. Complete the post-deploy smoke tests below before calling a deployment live.

## Recommended topology

```text
Browser ── HTTPS ──> Vercel (React/Vite static SPA)
                      /api/* ── Vercel external rewrite ──> Render (Express API)
                                                           ├─ MongoDB Atlas
                                                           ├─ Cloudinary (raw PDF storage)
                                                           └─ Gemini API
```

Proxying `/api` through Vercel keeps browser requests on the frontend origin and avoids depending on cross-site cookies between `*.vercel.app` and `*.onrender.com`. A custom-domain alternative is `app.example.com` and `api.example.com`. Direct cross-site API calls can work with the production `SameSite=None; Secure` cookie, but browser privacy settings may block third-party cookies; prefer the same-origin proxy or same-site custom domains. See [MDN's cookie reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie).

## 1. MongoDB Atlas

1. Create an Atlas project and cluster in a region close to the Render API.
2. Create a **database user** for the app (separate from your Atlas dashboard user). Give it the least privilege needed, typically `readWrite` on the application database only.
3. Add the Render service's outbound IP ranges to the Atlas project's **Network Access** list. In Render, open the service, select **Connect → Outbound**, and add the listed ranges; if the service uses dedicated outbound IPs, allowlist those instead. Atlas only accepts client connections from IPs in its access list. Avoid `0.0.0.0/0` for production; use it only as a temporary diagnostic if unavoidable, then remove it. See [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/), [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/), and [Render outbound IPs](https://render.com/docs/outbound-ip-addresses).
4. Copy Atlas's **SRV connection string** and replace its database-user and database placeholders. URL-encode special characters in the database password. Set the complete string as Render's `MONGO_URI`; do not commit it.

## 2. Render API service

Create a **Web Service** connected to this repository. Set its root directory to the repository root (`.`), not `apps/server`, because npm workspaces and the root lockfile are used.

| Render setting | Value |
|---|---|
| Runtime | Node |
| Root directory | `.` |
| Build command | `npm ci --include=dev && npm run build --workspace=@semester-ai/server && npm prune --omit=dev` |
| Start command | `npm run start --workspace=@semester-ai/server` |
| Health check path | `/api/health` |
| Node version | 20.19 or newer (the repository root engine requirement) |

The API binds to `0.0.0.0` and reads Render's `PORT`; do not hard-code a production port. Render's web services use the configured `PORT` (default 10000). The health endpoint returns 200 only after Mongoose is connected and 503 otherwise, and server startup waits for MongoDB before listening. See [Render web services](https://render.com/docs/web-services) and [Render health checks](https://render.com/docs/health-checks).

Set these environment variables in Render's service settings (never in Vercel):

```dotenv
NODE_ENV=production
MONGO_URI=<Atlas SRV connection string>
JWT_SECRET=<random secret, at least 32 characters>
JWT_TTL_DAYS=7
BCRYPT_ROUNDS=12
CLIENT_ORIGIN=https://<your-production-frontend-origin>
CLOUDINARY_CLOUD_NAME=<cloud name>
CLOUDINARY_API_KEY=<API key>
CLOUDINARY_API_SECRET=<API secret>
GEMINI_API_KEY=<server-side Gemini key; optional if tutor is disabled>
GEMINI_MODEL=gemini-3.8-flash
```

`PORT` is supplied by Render. `CLIENT_ORIGIN` must be the exact browser origin, not the API URL and not a path: for example `https://semester-ai.vercel.app` or `https://app.example.com`. Multiple exact origins can be comma-separated. Production startup rejects missing, non-HTTPS, path-bearing, or wildcard origins. Use a fresh secret, e.g. generate one locally with `openssl rand -base64 48`; do not reuse a sample secret.

Cloudinary credentials are needed only for the PDF library; without them, other API modules can run, but upload/delete operations return a configuration error. Gemini is optional; without `GEMINI_API_KEY`, the tutor returns a clear 503. The Gemini key belongs only in Render. Google AI Studio currently documents authorization API keys and the `GEMINI_API_KEY` environment variable; use a current, restricted key rather than an unrestricted legacy key. The configured `gemini-3.8-flash` model is listed as stable in Google's model catalog, but verify availability and account access when adding the key. Review Google's current data-use terms before sending course PDFs: the model page currently marks free-tier inputs as usable to improve Google products and paid-tier inputs as not used for that purpose. Do not use a free-tier key for confidential course material without institutional approval. This application forwards prompts and retrieved PDF bytes to Google. The app itself does not persist the chat. See [Gemini key guidance](https://ai.google.dev/gemini-api/docs/api-key) and the [Gemini 3.8 Flash model page](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash).

### Provision the first administrator

Do not enable admin creation through public registration. Temporarily set `ADMIN_FULL_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the Render environment, run `npm run seed:admin` from the service shell, then remove those three values. The command creates an unused email only; it does not reset an existing account. Keep the bootstrap password out of shell history, logs, and source control.

## 3. Vercel frontend

Import the same repository as a separate Vercel project. Use the repository root so the root npm workspace and lockfile are visible.

| Vercel setting | Value |
|---|---|
| Framework preset | Vite (or Other with the commands below) |
| Root directory | `.` |
| Install command | `npm ci --include=dev` |
| Build command | `npm run build --workspace=@semester-ai/client` |
| Output directory | `apps/client/dist` |

Set the following **build-time, public** variable in Vercel's Production environment:

```dotenv
VITE_API_BASE_URL=/api
```

Do not put database, JWT, Cloudinary, Gemini, or admin secrets in any `VITE_*` variable; Vite embeds these values in browser assets. `VITE_API_PROXY_TARGET` is for local development only.

Add a root-level `vercel.json` after replacing the Render host below. The first rewrite proxies API calls; the second serves the SPA for client-side routes and refreshes:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://<your-render-service>.onrender.com/api/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Vercel supports external-origin rewrites as a reverse proxy and its Vite deployment guide calls out an SPA rewrite for deep links. See [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite) and [Vercel rewrites](https://vercel.com/docs/routing/rewrites). The first rewrite must stay ahead of the SPA fallback. A rewrite is not yet configured in this repository because the Render service hostname is not known.

If you intentionally skip the same-origin rewrite, set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` in Vercel instead. Keep Render's `CLIENT_ORIGIN` set to the exact Vercel/custom browser origin. Axios already uses `withCredentials: true`; the API sends credentialed CORS responses only for configured origins. For direct cross-origin API calls, browser third-party-cookie blocking may still prevent a session from persisting.

### Preview deployments

Do not use `*` for `CLIENT_ORIGIN`. Unique Vercel preview deployment hostnames are not automatically trusted. For end-to-end preview testing, use a separate staging API and a stable preview domain with an exact allowlist entry, or update the staging allowlist to the particular preview origin. Keep production and preview secrets/data separate.

## 4. Cookies, CORS, and request protection

- Production session cookies are `HttpOnly`, `Secure`, `SameSite=None`, `Path=/`, and expire with `JWT_TTL_DAYS`. Development/test cookies use `SameSite=Lax` without `Secure` for local HTTP.
- The logout cookie uses matching attributes so the browser removes the session correctly.
- Express CORS allows credentials only from the exact comma-separated `CLIENT_ORIGIN` list. Do not include a trailing route such as `/dashboard` or a wildcard.
- Production write requests (`POST`, `PUT`, `PATCH`, `DELETE`) require an `Origin` matching that allowlist. This is an additional CSRF defense; command-line write tests without an `Origin` header are expected to receive 403.
- `trust proxy` is enabled for production so Express can interpret the hosting proxy's forwarded metadata (including client IPs used by rate limiting). The cookie's `Secure` flag is set explicitly. Keep HTTPS in front of the service.

## 5. Post-deploy smoke test checklist

Do not mark the app deployed until these checks pass against the actual public domains:

1. `GET https://<render-service>.onrender.com/api/health` returns HTTP 200 with `{"status":"ok","database":"connected"}`. If using the Vercel rewrite, test `https://<frontend-domain>/api/health` too.
2. From a real browser over HTTPS, register or log in as a student, refresh a protected route, and confirm the session persists. Inspect the session response to ensure the cookie is `HttpOnly`, `Secure`, and `SameSite=None`; sign out and confirm it is cleared.
3. Log in with the provisioned admin; verify an admin route is allowed, a student cannot access it, and a mutation from a non-allowlisted origin is rejected.
4. With real Atlas data, confirm students see only their semester's subjects/schedules/materials and only their own progress and mock attempts.
5. Upload a small valid PDF through the admin UI, open its preview as a student, then delete it and verify Cloudinary plus MongoDB metadata are cleaned up.
6. With a valid Gemini key, submit a subject-scoped tutor question and confirm the provider response and any course-PDF source labels. Check Google AI Studio usage and data handling before sending sensitive course material; the UI tells students not to submit personal or confidential information.
7. Create an exam schedule in IST and confirm the student page displays the correct local date/time and countdown.
8. Test mobile layout and deep links (e.g. `/exams`, `/admin/exams`, `/practice`) after a hard refresh. Check browser Console/Network for CORS, cookie, and failed-asset errors.

The automated API/browser tests in this repository are useful pre-deploy checks, but they use temporary MongoDB or mocked APIs/providers and do not replace these live checks.

## References

- [Vercel Vite framework guide](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
- [Render web services](https://render.com/docs/web-services)
- [Render health checks](https://render.com/docs/health-checks)
- [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses)
- [MongoDB Atlas connect](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)
- [MongoDB Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- [Cloudinary Node.js SDK](https://cloudinary.com/documentation/node_integration)
- [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key)
- [Gemini 3.8 Flash](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash)
- [HTTP cookie attributes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie)
