# FounderReach — Architecture

## Overview

FounderReach is a full-stack web application with a React frontend, a Node.js/Express backend, and a SQLite database. The architecture is designed for easy local development and straightforward migration to production hosting.

```
┌─────────────────────────────────────────────────────────┐
│                    Browser                               │
│  ┌─────────────────────────────────────────────────┐    │
│  │  React 19 + Vite + TypeScript                   │    │
│  │  Tailwind CSS + Lucide Icons                    │    │
│  │  TanStack Query + React Router                  │    │
│  └───────────────────┬─────────────────────────────┘    │
└──────────────────────┼──────────────────────────────────┘
                       │  HTTP (proxied /api → :3001)
                       │
┌──────────────────────▼──────────────────────────────────┐
│                    Backend (:3001)                       │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Node.js + Express 5 + TypeScript               │    │
│  │  JWT Authentication                             │    │
│  │  Multer (file upload)                           │    │
│  │  Rate limiting                                  │    │
│  │  Zod (input validation)                         │    │
│  └─────────┬───────────────────────────────────────┘    │
│            │                                             │
│  ┌─────────▼──────────┐  ┌───────────────────────────┐  │
│  │  Prisma ORM        │  │  Services                 │  │
│  │  SQLite (dev)      │  │  - resumeParser           │  │
│  │  PostgreSQL (prod) │  │  - matchingEngine         │  │
│  └────────────────────┘  │  - emailGenerator         │  │
│                           │  - emailSender            │  │
│                           │  - followUpService        │  │
│                           └───────────────────────────┘  │
│                                          │                │
│                           ┌──────────────▼─────────────┐ │
│                           │  Ollama (optional)          │ │
│                           │  llama3.2 or any model      │ │
│                           │  Falls back to template     │ │
│                           └────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend (`/frontend`)

| Path | Purpose |
|---|---|
| `src/App.tsx` | Root routing: auth → onboarding → workspace |
| `src/pages/AuthPage.tsx` | Registration and login with editorial left-panel |
| `src/pages/OnboardingPage.tsx` | 4-step onboarding: upload → review → profile → rank |
| `src/pages/WorkspacePage.tsx` | Main shell with sidebar navigation |
| `src/pages/PeoplePage.tsx` | Ranked founder directory (central experience) |
| `src/pages/DraftsPage.tsx` | Two-panel email review and editing workspace |
| `src/pages/OutreachPage.tsx` | Pipeline status management and activity log |
| `src/pages/MeetingsPage.tsx` | Meeting records with preparation and follow-up notes |
| `src/pages/StartupsPage.tsx` | Startup database browser |
| `src/pages/ProfilePage.tsx` | Full profile editing with all dimensions |
| `src/pages/AccountPage.tsx` | System status, email mode, AI provider info |
| `src/components/ui.tsx` | Design system: Button, Badge, EmptyState, Modal, inputClass |
| `src/components/FounderProfilePanel.tsx` | Slide-in founder profile with match breakdown |
| `src/components/BatchGenerateModal.tsx` | Batch email generation flow |
| `src/lib/api.ts` | Typed `apiFetch` wrapper with token injection |
| `src/types.ts` | Shared TypeScript types for all data models |

### Backend (`/backend`)

| Path | Purpose |
|---|---|
| `src/index.ts` | Express server: all routes, auth middleware, error handling |
| `src/lib/prisma.ts` | Prisma client singleton |
| `src/services/resumeParser.ts` | PDF/DOCX text extraction and profile parsing |
| `src/services/matchingEngine.ts` | Deterministic 7-dimension founder scoring |
| `src/services/emailGenerator.ts` | Ollama + template email generation |
| `src/services/emailSender.ts` | Safe test-send with strict allowlist |
| `src/services/followUpService.ts` | Cadence-based follow-up reminder generation |
| `prisma/schema.prisma` | Database schema |
| `prisma/seed.ts` | Database seeding from JSON files |
| `data/startups.json` | 35 researched Indian startups |
| `data/founders.json` | 50 researched founders with source attribution |

## API Route Structure

```
Auth
  POST   /api/auth/register
  POST   /api/auth/login
  POST   /api/auth/logout
  GET    /api/auth/me

Profile
  POST   /api/profile/resume         (file upload)
  POST   /api/profile/resume/confirm
  GET    /api/profile
  PUT    /api/profile

Matching
  POST   /api/matches/generate
  GET    /api/matches

People
  GET    /api/people                 (ranked, filtered)
  GET    /api/people/:id             (founder + match detail)
  POST   /api/people/:id/save
  DELETE /api/people/:id/save

Startups
  GET    /api/startups
  GET    /api/startups/:id

Drafts
  POST   /api/drafts/batch
  POST   /api/drafts/generate
  GET    /api/drafts
  GET    /api/drafts/:id
  PUT    /api/drafts/:id
  POST   /api/drafts/:id/regenerate
  DELETE /api/drafts/:id
  POST   /api/drafts/:id/test-send

Outreach
  GET    /api/outreach
  POST   /api/outreach
  PUT    /api/outreach/:id
  GET    /api/outreach/analytics

Follow-ups
  GET    /api/followups
  POST   /api/followups/generate
  PUT    /api/followups/:id

Meetings
  GET    /api/meetings
  POST   /api/meetings
  PUT    /api/meetings/:id
  DELETE /api/meetings/:id

Account
  GET    /api/account/status
  GET    /api/health
  GET    /api/test-email-logs
```

## Data Flow: Resume → Rankings

1. `POST /api/profile/resume` → multer stores file in memory → `extractTextFromBuffer` extracts plain text → `parseResumeText` returns structured JSON → stored as `Resume` with `extractedJson`.
2. `POST /api/profile/resume/confirm` → user edits applied → `UserProfile` upserted.
3. `PUT /api/profile` → additional profile fields saved, `completeOnboarding: true` marks user as onboarded.
4. `POST /api/matches/generate` → `computeFounderMatch` runs for every (user, founder) pair → results sorted descending → `Match` records upserted with rank, score, breakdown, connections, evidence.
5. `GET /api/people` → `Match` join `Founder` join `Startup` → filtered and paginated → `isSaved`, `outreachStatus`, `hasDraft` decorators attached.

## Data Flow: Email Generation → Safe Send

1. `POST /api/drafts/batch` or `/generate` → `generatePersonalizedEmail` called with profile + founder + match → Ollama tried first, template fallback if unavailable → `EmailDraft` created → `Outreach` upserted with `status: "Draft ready"`.
2. `GET /api/drafts` → draft list with founder and match data.
3. `PUT /api/drafts/:id` → user edits saved to `body` and `subject`.
4. `POST /api/drafts/:id/test-send` → `sendSafeTestEmail` checks allowlist → only delivers to `user.email` → `TestEmailLog` created → `Outreach` activity logged.

## Security

- All auth-required routes protected by `auth` middleware (JWT Bearer token).
- Passwords hashed with bcryptjs (10 rounds).
- JWT expires after 7 days.
- File upload limited to 5 MB, restricted to PDF/DOCX/TXT MIME types.
- Rate limiting: 600 requests per 15 minutes on all `/api` routes.
- Email allowlist: `sendSafeTestEmail` only sends to the authenticated user's email. Founder emails are explicitly blocked at the service layer.
- CORS restricted to `FRONTEND_URL` env var.
- Zod input validation on all POST/PUT routes.

## Database Schema (key relations)

```
User ──── UserProfile (1:1)
     ──── Resume (1:many)
     ──── Match ──── Founder ──── Startup (many:1)
     ──── SavedFounder ──── Founder
     ──── EmailDraft ──── Founder
     ──── Outreach ──── Founder
                  └──── OutreachActivity
                  └──── FollowUp
     ──── Meeting ──── Founder
     ──── TestEmailLog

Founder ──── FounderSource (many:many)
        ──── FounderEmail
        ──── Startup (many:1)
```

## Deployment

**Docker Compose (recommended):**
```bash
docker-compose up --build
```
- Backend: `http://localhost:3001`
- Frontend: `http://localhost:80`

**Manual (development):**
```bash
# Terminal 1 — backend
cd backend && npm install && npx prisma migrate dev && npm run db:seed && npm run dev

# Terminal 2 — frontend
cd frontend && npm install && npm run dev
```

**Production migration checklist:**
1. Change `DATABASE_URL` to PostgreSQL connection string.
2. Run `npx prisma migrate deploy`.
3. Set `JWT_SECRET` to a 64+ character random string.
4. Set `FRONTEND_URL` to production domain.
5. Configure `SMTP_*` variables for real email sending.
6. Set `EMAIL_MODE=SMTP`.
