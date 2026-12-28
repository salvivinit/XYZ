# UGC Agency — Production Audit and Change Report

Audit date: 2026-12-28

## Scope and limits

Inspected the uploaded repository structure, frontend and backend manifests/lockfiles, Vercel configuration, Express app and route wiring, controllers, database and Cloudinary configuration, authentication and upload middleware, frontend API client, data-fetch hooks, pages and upload UI. No production Vercel, Atlas, or Cloudinary credentials were supplied separately, and no live deployment was accessed.

## Confirmed findings

| Severity | File(s) | Confirmed issue | Action / status |
|---|---|---|---|
| Critical | `server/.env` in supplied ZIP | The archive contains a populated local environment file. Its values are intentionally not reproduced here. | Excluded from the corrected archive. Treat every credential in that file as exposed and rotate it. |
| Critical | `server/.env.example` in Git history | Earlier commits contain credential-looking values in the tracked example file, including JWT, Cloudinary, SMTP, and seed-admin settings. | Current template is placeholders only. Rotate any real values that were ever used and rewrite remote Git history / invalidate affected credentials. |
| High | `client/src/services/api.js`, `client/vercel.json` | The frontend silently fell back to relative `/api/v1` when `VITE_API_URL` was missing. In a split Vercel deployment, that request goes to the frontend project, whose catch-all rewrite serves `index.html`; Axios then receives HTML instead of API JSON. This is a direct code path matching the reported HTML response. | Production builds now fail fast unless `VITE_API_URL` is a valid absolute HTTPS API URL ending in `/api/v1`. Local development retains the relative fallback. Set the Vercel frontend build environment variable. |
| Medium | `client/src/components/layout/index.jsx` | Search result rendering called `.map()` on `data.projects` and `data.posts` without confirming that the response fields were arrays. | Added array checks and empty-array fallbacks. |
| Medium | `client/src/pages/Home/index.jsx`, `client/src/pages/Portfolio/index.jsx` | Several page sections assumed API payload arrays existed, and some empty-state checks dereferenced `.length` before validating the field. | Added array guards for the data-driven collections and empty-state checks. |
| Medium | `server/app.js` | `/api/health` previously returned success without checking MongoDB, so it could report healthy while the database was unreachable. | Health endpoint now checks MongoDB and sends a JSON error through the Express error handler on failure. |
| Medium | `.gitignore` | The supplied archive included a populated local `.env`; the ignore file did not explicitly re-allow the sanitized server example file. | Added explicit `!server/.env.example`; `.env` remains ignored. |

## Existing deployment and API design verified by inspection

- Backend is an Express 5 app default-exported from `server/server.js`, with the local listener disabled when `VERCEL` is set.
- `server/vercel.json` targets `server.js`; deploy this as a Vercel project with Root Directory `server`.
- Frontend has its own Vercel SPA rewrite and must be deployed as a separate project with Root Directory `client`.
- Backend routes are mounted below `/api/v1`; health is `/api/health`.
- The API has JSON 404 and error middleware for `/api` requests; the health route is explicitly JSON.
- Auth uses credentialed CORS and an HttpOnly cookie. The repository documents same-parent custom domains for frontend and API, which is important for the configured SameSite cookie policy.
- Uploads use a signed direct-to-Cloudinary flow with server-side finalization. The old Multer upload route is not mounted. MongoDB transactions are used for ticket consumption and video finalization, so Atlas / a replica set is required.

## Verification performed

- Passed `node --check` for all backend JavaScript files.
- Imported the backend Express app successfully; confirmed `server.js` default-exports a function in Vercel mode.
- Confirmed `/api/health` responds as JSON in a local HTTP smoke test before the health route was strengthened. The subsequent health implementation is syntax-checked but cannot report healthy without a running MongoDB instance.
- Confirmed the portfolio request fails locally with JSON 500 when the configured local MongoDB at `127.0.0.1:27017` is unavailable. This is an expected dependency failure, not proof of the production 500 root cause.
- `npm test` is blocked: no MongoDB server is running at `127.0.0.1:27017` (`ECONNREFUSED`).
- `npm run build` is blocked in this archive environment: the installed client dependency tree lacks the Linux Rolldown native binding. The Vite executable also lacks execute permission in the extracted tree. This is an environment/dependency-install issue; it does not establish that the source build passes.
- Live login, Atlas connectivity, admin CRUD, Cloudinary image/video uploads, cookie behavior, and production page-refresh checks remain unverified because they require deployed services and valid rotated credentials.

## Required Vercel configuration

### API project

- Root Directory: `server`
- Build command: leave default / no frontend build required
- Environment variables (Production): `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (32+ random characters), `CLIENT_URL` (exact HTTPS frontend origin), `SITE_URL` (canonical HTTPS frontend URL), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- Optional: `COOKIE_SAME_SITE=strict`, `MAX_VIDEO_MB`, `MAX_IMAGE_MB`, SMTP settings if email notifications are used.
- Do not set seed-admin credentials for routine serverless runtime. Run the seed script securely once, then remove those variables.
- Use MongoDB Atlas with replica-set support and allow the API's network access in Atlas.

### Frontend project

- Root Directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://<your-api-domain>/api/v1`
- Use HTTPS custom domains on the same parent domain for the frontend and API (for example `www.example.com` and `api.example.com`) to support the HttpOnly cookie authentication design. Set `CLIENT_URL` to the exact frontend origin.

## Deployment gates still required

1. Rotate all credentials contained in the supplied `server/.env` and any real values ever committed in `.env.example` history. Remove leaked values from remote Git history; deleting the current file alone is insufficient.
2. Configure the actual Vercel frontend/API domains and environment variables. The archive cannot determine your account's deployed domains.
3. Install dependencies cleanly in a Linux CI/Vercel environment (`npm ci` in each project), then rerun `npm run build` and `npm test` with a dedicated test MongoDB replica set.
4. Run live smoke tests for health, portfolio, login/logout, admin APIs, signed image/video upload and finalization, browser refresh routes, CORS and cookies after deployment.

No production deployment is claimed as complete until these external checks pass.
