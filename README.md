# UGC Agency Portfolio

React + Vite + Tailwind site and admin dashboard, with an Express + MongoDB API and Cloudinary media storage.
"Northframe Studio" and its copy are placeholders. Change them in Admin > Site settings.

## Run it locally
Needs Node 20.19+ (or 22.12+) and MongoDB configured as a replica set. Atlas is replica-set capable; a local standalone `mongod` must be started with `--replSet rs0` and initialized with `rs.initiate()` for transactional upload finalization.

```bash
cd server && npm install
cp .env.example .env        # set MONGODB_URI, JWT_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
npm run seed                # first admin, categories, services, FAQs, page copy
npm run dev                 # API on :5000

cd ../client && npm install # second terminal
npm run dev                 # site on :5173, admin on :5173/admin
```

Cloudinary credentials are required for the signed admin media-upload flow. The old Multer upload endpoints are intentionally no longer exposed.

## How it is put together, step by step
1. **Database** (`server/models`): 12 collections with validation, unique slugs, timestamps and indexes.
2. **Auth** (`controllers/auth.js`, `middleware/auth.js`): bcrypt passwords, JWT in an HttpOnly SameSite=Strict cookie, logout revokes tokens, `admin` and `editor` roles.
3. **API** (`routes/index.js`): public reads, protected writes, admin lists under `/api/v1/admin/*`. `controllers/crud.js` holds the shared list/create/update/delete logic.
4. **Media** (`services/media.js`): Multer writes a temporary file, its type is checked, then it goes to Cloudinary. MongoDB stores only URLs and metadata.
5. **Public site** (`client/src/pages`): one folder per page, shared pieces in `components`.
6. **Admin** (`client/src/pages/Admin`): `config.js` describes each form, so adding a field means adding one line (and the schema field).
7. **SEO** (`services/seo.js`): in production Express injects title, description, Open Graph, canonical, JSON-LD and a heading into the HTML, and serves `/sitemap.xml` and `/robots.txt`.

## Tests
```bash
cd server && npm test       # needs MongoDB; uses and then DROPS the database ugc_agency_test
```
Never point `TEST_MONGODB_URI` at real data.

## Deploy on Vercel (frontend and API as separate projects)

This project now includes separate Vercel configurations:
- `client/vercel.json` builds and serves the React SPA.
- `server/server.js` exports the Express app for Vercel's native Express function detection; it starts a normal listener only for local development.

Use custom domains on the same parent domain (for example, `www.example.com` and `api.example.com`). This keeps the authentication cookie same-site while allowing separate Vercel projects. The API uses credentialed CORS and an HttpOnly cookie; do not rely on unrelated default `*.vercel.app` domains for production cookie authentication.

### 1. MongoDB Atlas

Create a MongoDB Atlas database using a replica-set-capable deployment. **MongoDB transactions require a replica set**; standalone MongoDB will not support atomic upload-ticket consumption and video creation. Add the Vercel API's outbound connectivity as required by your Atlas network access policy and use a least-privilege database user.

### 2. Cloudinary

Create a Cloudinary account and configure the cloud name, API key, and API secret as server-only environment variables. The API secret must never be added to a `VITE_*` variable.

### 3. Deploy the API project

Create a Vercel project with Root Directory `server`. Add these environment variables for Production (and Preview only if you use separate test services):

- `NODE_ENV=production`
- `MONGODB_URI`
- `JWT_SECRET` (at least 32 random characters; use a unique value)
- `CLIENT_URL` (the exact frontend origin, e.g. `https://www.example.com`)
- `SITE_URL` (the canonical public website URL)
- `COOKIE_SAME_SITE=strict` (recommended with same-parent custom domains)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `MAX_VIDEO_MB` (optional; defaults to 100)
- `MAX_IMAGE_MB` (optional; defaults to 10)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_EMAIL` (only if inquiry email notifications are configured)

Deploy the API and assign `api.example.com`. The Express function reuses a warm MongoDB connection. Upload bytes go directly from the browser to Cloudinary; the Vercel function only signs and verifies uploads.

### 4. Deploy the frontend project

Create a second Vercel project with Root Directory `client`. Set:

- `VITE_API_URL=https://api.example.com/api/v1`

Build command: `npm run build`; output directory: `dist`. Assign `www.example.com` (or your chosen frontend custom domain). Configure the API project's `CLIENT_URL` to this exact origin.

### 5. Initialize the application

Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` temporarily on a trusted local environment, run `npm run seed` from `server`, then remove those variables. Do not seed automatically during serverless cold starts. Change the initial password after first login.

For local development, run the API from `server` and the Vite app from `client`. The Vite dev server proxies `/api` to `http://localhost:5000`.

## Backup and recovery
- Database: schedule `server/scripts/backup.sh` daily, store the archives off the server, and test a restore now and then. Atlas paid tiers also offer managed backups.
- Media: enable Cloudinary's automatic backup, or keep your original video files in separate storage.
- Secrets: keep a copy of the environment variables in a password manager.

## Before launch
- Replace placeholder text, contact email and About sections.
- Add real statistics, testimonials and team members. Those sections stay hidden or empty until you do.
- Try one real video upload, one inquiry email and the map embed.
- Add a privacy policy, since the site collects inquiries and email addresses.

## Known limits
- SEO uses meta and heading injection, not full server-side rendering. For heavy blog traffic, consider Next.js or a prerender service.
- The project page is the video case-study page. There is no separate URL per video.
- Replaced or deleted images referenced by content may remain in Cloudinary; clean up unreferenced assets periodically.
- Draft content is hidden by the API, but a media URL is viewable by anyone who has it.
- New image and video uploads are signed by the API and uploaded directly to Cloudinary. The API verifies Cloudinary metadata and enforces configured size/format limits before saving references.
- The newsletter stores addresses and exports CSV. It does not send mail or handle unsubscribes.
