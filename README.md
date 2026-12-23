<<<<<<< HEAD
# SmartHire – AI-Powered Recruitment Management System

SmartHire is a production-ready **MERN Stack** modular monolith recruitment management system featuring strict RBAC across five roles, rotating HttpOnly refresh-token authentication, private S3/Cloudflare R2 CV storage with magic-byte validation, UTC/IANA timezone interview scheduling with conflict detection, immutable application stage history, cross-cutting audit logging, and **Google Gemini AI** resume parsing and explainable job matching (strictly advisory, human-in-the-loop).

> **No Docker / No Microservices:** SmartHire runs natively on Node.js 24 LTS and deploys directly via GitHub CD to **Vercel** (`/client`), **Render** (`/server`), and **MongoDB Atlas**.

---

## 1. Architecture & Project Structure

Full architecture blueprint: [`plans/smartHire-mvp-design.md`](plans/smartHire-mvp-design.md)

```text
SmartHire/
├── client/                     # React + Vite + Tailwind + Redux Toolkit + Axios SPA
│   ├── src/
│   │   ├── api/                # Axios instance (in-memory JWT + single-flight refresh) & API wrappers
│   │   ├── app/                # Redux store & hooks
│   │   ├── components/         # Common UI, Auth guards, Layouts, Domain modals & AI cards
│   │   ├── features/           # Redux Toolkit slices (auth, jobs, applications, interviews, notifications, ui)
│   │   ├── pages/              # Public, Auth, Candidate, Staff, Admin, Shared pages
│   │   ├── utils/              # Constants, dateUtils (UTC -> IANA), permissions
│   │   └── __tests__/          # Vitest + React Testing Library tests
│   ├── .env.example
│   └── package.json
├── server/                     # Node.js 24 LTS + Express + Mongoose ESM API
│   ├── src/
│   │   ├── config/             # Zod env validation, MongoDB, CORS, cookies, S3/R2, Gemini
│   │   ├── middlewares/        # Request ID, JWT auth, RBAC, Zod validate, rate limits, Multer, CSRF origin check
│   │   ├── modules/            # auth, users, jobs, candidates, applications, interviews, notifications, analytics, audit, ai
│   │   ├── scripts/            # seedAdmin.js
│   │   ├── services/           # Pino logger, Email (mock/SMTP/Resend), Storage (S3/R2), Token
│   │   ├── tests/              # Helpers (mongodb-memory-server, authHelper, mockStorage) & health.test.js
│   │   ├── utils/              # AppError, apiResponse, asyncHandler, fileSignature, pagination, constants
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── plans/
│   └── smartHire-mvp-design.md
├── render.yaml                 # Render Blueprint for /server (Node 24)
├── vercel.json                 # Vercel config for /client (SPA rewrites + security headers)
├── .gitignore
└── README.md
```

---

## 2. User Roles & Permissions

| Role | Access Summary |
|---|---|
| `admin` | Full system access, staff invitations (create/list/revoke), user role/status management, audit logs, job archive/delete, stage overrides |
| `hr_manager` | Manage users (read), jobs CRUD & archive, all applications/interviews, stage overrides, analytics, AI parsing & matching |
| `recruiter` | Manage owned/assigned jobs, view scoped applications, schedule/reschedule/cancel interviews, normal stage transitions, analytics, AI parsing & matching |
| `hiring_manager` | View assigned jobs/applications/interviews, submit feedback on assigned interviews only, limited stage transitions, AI match (advisory) |
| `candidate` | Public registration, profile & CV management, public job board, apply/withdraw/re-apply, view own interviews (no feedback), AI resume parse & confirm |

---

## 3. Core API Modules (`/api/v1`)

| Module | Base Path | Key Endpoints |
|---|---|---|
| Health | `/health`, `/api/v1/health` | Liveness & DB readiness checks |
| Auth | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /verify-email`, `POST /resend-verification`, `POST /forgot-password`, `POST /reset-password`, `POST /invitations`, `GET /invitations`, `POST /invitations/:id/revoke`, `POST /invitations/accept` |
| Users | `/api/v1/users` | `GET /me`, `PATCH /me`, `GET /`, `GET /staff-options`, `GET /:id`, `PATCH /:id/role`, `PATCH /:id/status` |
| Jobs | `/api/v1/jobs` | `GET /public`, `GET /public/:idOrSlug`, `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `POST /:id/publish`, `POST /:id/close`, `POST /:id/archive`, `DELETE /:id` |
| Candidates | `/api/v1/candidates` | `GET /me/profile`, `PATCH /me/profile`, `POST /me/cv`, `GET /me/cv/download-url`, `DELETE /me/cv`, `GET /:candidateId/profile`, `POST /cv/download-url` |
| Applications | `/api/v1/applications` | `POST /`, `GET /me`, `GET /me/:id`, `POST /:id/withdraw`, `GET /`, `GET /:id`, `PATCH /:id/stage`, `PATCH /:id/assign-recruiter` |
| Interviews | `/api/v1/interviews` | `GET /me`, `GET /`, `POST /`, `GET /:id`, `PATCH /:id/reschedule`, `POST /:id/cancel`, `POST /:id/complete`, `POST /:id/feedback` |
| Notifications | `/api/v1/notifications` | `GET /`, `GET /unread-count`, `PATCH /:id/read`, `POST /read-all` |
| Analytics | `/api/v1/analytics` | `GET /overview` |
| Audit | `/api/v1/audit` | `GET /logs` (Admin only) |
| AI | `/api/v1/ai` | `POST /resume/parse`, `POST /resume/confirm`, `POST /match` |

---

## 4. Environment Variables

### Backend (`/server/.env.example`)
Copy `server/.env.example` to `server/.env` and configure:
- `NODE_ENV`, `PORT`, `APP_VERSION`, `LOG_LEVEL`
- `MONGODB_URI` (MongoDB Atlas connection string in production)
- `CLIENT_URL`, `CORS_ORIGINS` (comma-separated exact origins, no trailing slashes)
- `JWT_ACCESS_SECRET` (64-char random hex), `JWT_ACCESS_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_DAYS=7`, `COOKIE_NAME=sh_refresh_token`
- `STORAGE_PROVIDER`, `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `CV_MAX_SIZE_MB=5`, `CV_SIGNED_URL_TTL_SECONDS=300`
- `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.8-flash` (configurable via env), `AI_TIMEOUT_MS=25000`
- `EMAIL_PROVIDER` (`mock` | `smtp` | `resend`), `EMAIL_FROM`, `SMTP_*` or `RESEND_API_KEY`
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`

### Frontend (`/client/.env.example`)
Copy `client/.env.example` to `client/.env`:
- `VITE_API_BASE_URL=http://localhost:5000/api/v1`
- `VITE_APP_NAME=SmartHire`

Never expose `GEMINI_API_KEY`, database credentials, or storage keys in `/client`.

---

## 5. Local Development & Testing

**Prerequisites:** Node.js 24 LTS, MongoDB (local or Atlas URI).

```powershell
# 1. Backend
cd server
npm install
copy .env.example .env
# Edit .env with MONGODB_URI and JWT_ACCESS_SECRET
npm run seed:admin   # Optional: creates initial Admin from SEED_ADMIN_*
npm run dev

# 2. Frontend (new terminal)
cd client
npm install
copy .env.example .env
npm run dev
```

**Lint, Test & Build Commands:**
```powershell
# Backend
cd server
npm run lint
npm test

# Frontend
cd client
npm run lint
npm test
npm run build
```

---

## 6. Deployment Guide

### A. MongoDB Atlas
1. Create an Atlas cluster (M0/M10+) with TLS enabled.
2. Create a dedicated database user with minimum required privileges (`readWrite` on the `smarthire` database).
3. Configure Network Access (restrict to Render outbound IPs where possible; avoid leaving unrestricted in production long-term).
4. Copy the SRV connection string to `MONGODB_URI` on Render.
5. Enable automated backups (M10+ continuous backups or scheduled snapshots).

### B. Backend on Render (`render.yaml`)
1. Connect this GitHub repository to Render (Blueprint or Web Service).
2. Root Directory: `server` | Runtime: `Node 24` | Build: `npm ci` | Start: `npm start` | Health Check: `/health`.
3. Set all secrets in Render Environment Variables (`MONGODB_URI`, `CLIENT_URL`, `CORS_ORIGINS`, `GEMINI_API_KEY`, `STORAGE_*`, `SMTP_*`/`RESEND_API_KEY`, `SEED_ADMIN_*`). `JWT_ACCESS_SECRET` is auto-generated by `render.yaml`.
4. After first deploy, verify `https://<your-render-url>/health` and `https://<your-render-url>/api/v1/health`.

### C. Frontend on Vercel (`vercel.json`)
1. Connect this GitHub repository to Vercel.
2. `vercel.json` automatically configures `installCommand`, `buildCommand`, `outputDirectory: "client/dist"`, SPA rewrites to `/index.html`, and security headers.
3. Set environment variable `VITE_API_BASE_URL=https://<your-render-url>/api/v1`.
4. Update Render `CLIENT_URL` and `CORS_ORIGINS` to include your deployed Vercel URL (no trailing slash).

### D. Post-Deployment Verification Checklist
- [ ] `GET /health` and `GET /api/v1/health` return `200` (`db: "connected"`).
- [ ] Candidate register, login, page refresh (silent `/auth/refresh` cookie), and logout work cross-origin.
- [ ] Admin invitation send, accept, and revoke flows work end-to-end.
- [ ] Role boundaries return `403` across unauthorized routes.
- [ ] Private CV upload passes magic-byte check; presigned download URL expires in 300s and logs `cv.downloaded`.
- [ ] `POST /api/v1/ai/resume/parse` (draft) → review/edit → `POST /api/v1/ai/resume/confirm` works.
- [ ] `POST /api/v1/ai/match` returns advisory-only output with disclaimer.

---

## 7. Security & QA Status

- **Code & Security Review (`reviewer`):** **`APPROVED`** after fixing 1 Critical ESM import (`auth.validator.js`), 1 Medium Mongoose enum (`refreshToken.model.js`), 6 High DTO field mismatches across frontend pages (`candidate`/`job`/`interviewer` vs IDs), and 1 Medium KPI card slice in `AnalyticsPage.jsx`.
- **Static QA Verification (`qa-tester`):** **`PASS_WITH_ENV_BLOCKER`** — Dependencies, env parity, deployment configs, and all backend/frontend test suites passed static review with zero bugs found. Live execution of `npm install`, `npm run lint`, `npm test`, and `npm run build` was blocked in the build sandbox by Windows Group Policy (`This program is blocked by group policy`) and must be run in an unrestricted shell / CI environment before final production deploy.

## 8. Architectural Update Notes & Deferred Features

- **Model Default Update:** `GEMINI_MODEL` defaults to `gemini-3.8-flash` (instead of `gemini-2.5-flash` from the initial draft) because `gemini-2.5-*` is deprecated. Override anytime via `GEMINI_MODEL`.
- **Deferred Post-MVP:** Advanced analytics (time-to-hire cohorts, source attribution, exports), automated stage-change/interview reminder emails, WebSocket push notifications, calendar sync/ICS feeds, SSO/OAuth, multi-tenant org isolation.
=======
# SmartHire
>>>>>>> 92fbe4d727f121966e0bb5470b6a8d731578692d
