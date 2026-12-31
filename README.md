# LifeDrop — Server

REST API for **LifeDrop**, a blood donation app (Express 5 + Mongoose 9 + TypeScript ESM, Node 24).

- **Repository**: https://github.com/zahidulislam420/lifedrop-server

Full API contract: [`../docs/API.md`](../docs/API.md) · Architecture: [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) · Data model: [`../docs/DATA_MODEL.md`](../docs/DATA_MODEL.md)

## Quick start

```bash
npm install
cp .env.example .env        # fill MONGODB_URI and JWT_SECRET
npm run seed                # admin + sample volunteer, donors, requests, fundings
npm run dev                 # http://localhost:5000
```

> macOS note: AirPlay Receiver listens on port 5000. If `http://localhost:5000` returns a 403 AirTunes page, set `PORT=5050` in `.env` and point the client's `API_PROXY_TARGET` at `http://localhost:5050`.

Health check: `GET http://localhost:5000/api/health` → `{ "success": true, "data": { "status": "ok", "db": "connected" } }`

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | `tsx watch src/server.ts` — hot-reloading dev server |
| `npm run build` | `tsc` → `dist/` |
| `npm start` | `node dist/server.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint 10 flat config |
| `npm run seed` | Idempotent seed: admin, volunteer, 8 donors, 12 requests, 12 fundings |

## Seed credentials

| Role | Email | Password |
|---|---|---|
| admin | `SEED_ADMIN_EMAIL` (`admin@lifedrop.app`) | `SEED_ADMIN_PASSWORD` (`Admin@12345`) |
| volunteer | `volunteer@lifedrop.app` | `Volunteer@12345` |
| donor | `rahim@example.com` (and 7 more `@example.com`) | `Donor@12345` |

Set `SEED_RESET=true` to wipe users, requests and fundings before seeding.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `PORT` | no (5000) | HTTP port |
| `NODE_ENV` | no (`development`) | `production` enables combined logs |
| `MONGODB_URI` | **yes** | local MongoDB or Atlas URI |
| `JWT_SECRET` | **yes** | long random string |
| `JWT_EXPIRES_IN` | no (`7d`) | token lifetime |
| `CLIENT_ORIGIN` | no (`http://localhost:3000`) | CORS origin (credentials allowed) |
| `COOKIE_SECURE` | no (`false`) | `true` behind HTTPS in production |
| `IMGBB_API_KEY` | no | avatar uploads → imgBB; otherwise data URL stored |
| `STRIPE_SECRET_KEY` | no | Stripe Checkout; otherwise `demo` funding mode |
| `PAYMENT_CURRENCY` | no (`bdt`) | funding currency; Stripe Checkout charges in this currency |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | no (`gemini-flash-lite-latest`) | chatbot: Google Gemini `generateContent` REST (raw fetch, no SDK) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | no | admin created/updated by `npm run seed` |
| `SEED_RESET` | no (`false`) | reset collections before seeding |

Without an AI key the chatbot answers from a built-in blood-donation knowledge base, and every reply still carries the medical disclaimer.

## Deployment (Render)

| Setting | Value |
|---|---|
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Env vars | `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `COOKIE_SECURE=true`, plus `STRIPE_SECRET_KEY`, `PAYMENT_CURRENCY=bdt`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `IMGBB_API_KEY` as needed |

- Do **not** set `PORT` — Render injects it and the app reads `process.env.PORT`.
- `typescript`, `tsx` and all `@types/*` packages are listed under `dependencies` (not `devDependencies`) so the build still succeeds if the install runs with `NODE_ENV=production` or `--omit=dev`. Lint-only packages stay in `devDependencies`.
- Run `npm run seed` once from the Render shell to create the admin/volunteer accounts.

## Project structure

```
src/
├── server.ts              # entry point: listen + graceful shutdown
├── app.ts                 # express app: helmet, cors, morgan, json, cookies, /api/health, /api/v1
├── routes/
│   ├── index.ts           # mounts module routers under /api/v1
│   └── health.routes.ts
├── config/                # env.ts (zod), db.ts (mongoose connect)
├── lib/                   # api-error, async-handler, avatar, constants, cookies, geo, jwt, pagination, serialize
├── middleware/            # auth (requireAuth/requireRole), validate (zod), error handler
├── models/                # user, donation-request, funding, contact
├── modules/               # auth, users, donors, requests, fundings, stats, chat, contact
│   └── <name>/<name>.{routes,controller,service,validation}.ts
├── scripts/seed.ts
├── data/bd-geo.json       # 64 districts, 497 upazilas
└── types/express.d.ts
```

Layers: `routes` (URL + middleware) → `controllers` (req/res) → `services` (rules + DB) → `models`. Every body/query/param is validated with zod; district/upazila pairs are checked against `bd-geo.json`.

## Conventions

- Envelope: success `{ success: true, data }`; lists `{ items, page, limit, total, totalPages }`; errors `{ success: false, message, errors?: [{ path, message }] }`.
- Auth: JWT in httpOnly cookie `lifedrop_token` (`sameSite=lax`) with `Authorization: Bearer` fallback. `requireAuth` loads the user and rejects blocked accounts with 403. `requireRole(...roles)` guards admin/volunteer routes.
- Roles: `donor` (default), `volunteer`, `admin`. Status: `active`, `blocked`.
- Public endpoints never leak emails/full addresses: `/donors` returns active users without email; `/requests` returns pending requests only with a reduced card shape.
- Passwords: bcryptjs 12 rounds; `passwordHash` is `select: false` and stripped from JSON.

## Main endpoints (under `/api/v1`)

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Users | `PATCH /users/me`; admin: `GET /users`, `PATCH /users/:id/status`, `PATCH /users/:id/role` |
| Donors | `GET /donors?bloodGroup=&district=&upazila=` (public) |
| Requests | `GET /requests` (public, pending); auth: `GET /requests/mine`, `GET /requests/:id`, `POST /requests`, `PATCH /requests/:id`, `DELETE /requests/:id`, `POST /requests/:id/donate`, `PATCH /requests/:id/status`; admin/volunteer: `GET /requests/all` |
| Fundings | `GET /fundings`, `POST /fundings/checkout`, `POST /fundings/verify` |
| Stats | `GET /stats/dashboard` (admin/volunteer) |
| Chat | `POST /chat` (public; AI or knowledge base, always with disclaimer) |
| Contact | `POST /contact` (public) |

See `../docs/API.md` for bodies, query params and access rules.

## Verified flow (curl)

Register → `/auth/me` → `PATCH /users/me` → create request → admin login → users list/block/unblock/role → donor login → donate (`pending → inprogress`) → requester marks `done` → funding demo checkout → volunteer `GET /requests/all` (403 on `/users`) → stats → chat → contact → logout. All return the documented envelopes; blocked users get 403 on login and on existing cookies.
