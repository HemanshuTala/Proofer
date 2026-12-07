# FounderReach

**Find the founders worth knowing.**

FounderReach is a resume-driven professional networking intelligence product for students and engineers looking to discover and connect with founders of Indian startups. It ranks founders based on documented shared professional background, explains why each connection matters, generates personalised outreach emails, and helps you manage your networking pipeline.

---

## Product Overview

FounderReach adapts the [Mapped](https://mpped.com/) networking workflow for Indian startup founder discovery. Where Mapped helps investment-banking candidates find bankers, FounderReach helps engineers and students find Indian startup founders by shared technical domain, educational background, and career interests.

**Core user journey:**

```
Resume upload → Profile extraction review → Finish your profile
     → Founder rankings → People directory → Founder profile
         → Generate email → Review draft → Test send
             → Outreach pipeline → Follow-ups → Meetings
```

---

## Features

### Onboarding
- Drag-and-drop PDF/DOCX resume upload (max 5 MB)
- Automatic extraction of education, companies, internships, skills, projects, achievements
- Editable extraction review screen — nothing is fabricated
- Multi-step profile completion (education, experience, technical stack, interests, preferences)
- Meaningful ranking progress with status indicators

### People Directory
- 50 Indian startup founders ranked against your profile
- 7-dimension explainable matching engine (industry, skills, experience, education, interests, career goals, location)
- Shared connection explanations with evidence
- Full search and filter (industry, stage, location, role, skill)
- Batch founder selection for email generation
- Save/unsave founders
- Click-through to full founder profile panel

### Email Generation
- Batch email generation for multiple founders
- 4 tone options: Professional, Friendly, Technical, Direct
- Ollama LLM integration with deterministic template fallback (works without any AI API key)
- Every draft shows exactly which facts were used to personalise it
- Editable subject and body

### Drafts Workspace (Two-Panel Layout)
- Left panel: draft list with founder, status, and tone
- Right panel: founder identity, shared connections, editable email, action bar
- Regenerate, copy, save changes, test send actions
- "Why this email is personalised" panel showing grounded facts

### Safe Test Sending
- Test send only to your own authenticated account email
- Strict allowlist — no founder address can receive test messages
- SMTP mode for real delivery when configured
- DEMO mode produces fully realistic simulation with log records
- Simulated events clearly labelled

### Outreach Pipeline
- 10 status groups from "Not contacted" through "Archived"
- Activity timeline with action log
- Notes per record
- Follow-up reminder generation (Day 7, 14, 21 cadence)
- Follow-up dismissal

### Meetings
- Meeting record creation with title, date, founder, status
- Preparation notes, meeting notes, follow-up notes
- Expandable meeting cards

### Startup Database
- 35 researched Indian startups with source URLs
- Expandable rows showing founders, technology, products, careers page
- Search, industry, and stage filtering

---

## Architecture

```
frontend/   React 19 + Vite 8 + TypeScript + Tailwind CSS 4 + Radix UI + Framer Motion
backend/    Node.js + Express 5 + TypeScript + Prisma + BullMQ / Redis + Groq AI
data/       startups.json (35 Indian startups) + founders.json (50 founders)
docs/       METHODOLOGY.md, ARCHITECTURE.md, DATA_SOURCES.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full data flow and API reference.

---

## Tech Stack

**Frontend:**
- React 19, TypeScript, Vite 8, Tailwind CSS 4
- Radix UI (`Dialog`, `Tabs`, `Switch`, `Select`, `Progress`, `Avatar`, `Tooltip`, `Separator`) + `class-variance-authority`
- Framer Motion, Sonner, Lucide React
- TanStack Query, React Hook Form, Zod, React Router DOM 7

**Backend & Infrastructure:**
- Node.js, Express 5, TypeScript
- Prisma ORM 6 — SQLite (local dev) / **PostgreSQL 16** (Docker)
- **Redis 7 + BullMQ** async job queue (with in-memory fallback)
- **Groq API** (`openai/gpt-oss-120b`) primary LLM + Ollama / deterministic fallback
- `bcryptjs`, `jsonwebtoken`, `pdf-parse`, `mammoth`, `nodemailer`, `zod`, `express-rate-limit`
- Docker & Docker Compose (Postgres, Redis, Backend, Nginx Frontend)

---

## Installation

### Prerequisites
- Node.js 20+
- npm 10+

### Setup

```bash
# 1. Clone the repository
git clone <repository-url>
cd founderreach

# 2. Install backend dependencies
cd backend
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env as needed (defaults work for development)

# 4. Create and migrate the database
npx prisma migrate dev --name init

# 5. Seed with startup and founder data
npm run db:seed

# 6. Install frontend dependencies
cd ../frontend
npm install
```

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```env
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=3001
FRONTEND_URL="http://localhost:5173"

# Email mode: DEMO (simulated) or SMTP (real)
EMAIL_MODE="DEMO"
SMTP_HOST=""
SMTP_PORT=587
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM=""

# AI (Groq primary -> Ollama local -> deterministic template fallback)
GROQ_API_KEY=""
GROQ_MODEL="openai/gpt-oss-120b"
OLLAMA_URL="http://localhost:11434"
OLLAMA_MODEL="llama3.2"
REDIS_URL="redis://localhost:6379"
```

---

## Development Commands

```bash
# Backend (from /backend)
npm run dev          # Start with hot reload (tsx watch)
npm run build        # Compile TypeScript
npm start            # Run compiled output
npm run db:seed      # Re-seed the database

# Frontend (from /frontend)
npm run dev          # Start Vite dev server on :5173
npm run build        # Production build
npm run preview      # Preview production build
npm run lint         # Oxlint

# Database (from /backend)
npx prisma studio    # Visual database browser
npx prisma migrate dev --name <name>   # Create migration
npx prisma migrate reset               # Reset database
```

---

## Demo Account

After seeding, a pre-configured demo workspace is available:

- **Email:** `demo@founderreach.in`
- **Password:** `FounderReach2026!`
- **Profile:** Aarav Mehta, IIT Roorkee, CS & Engineering, Backend/Fintech focus
- **Pre-seeded data:** 2 email drafts, 2 outreach records, 1 meeting record, 50 ranked founders

---

## Database

**Default:** SQLite at `backend/prisma/dev.db` — zero configuration needed.

**Production migration to PostgreSQL:**
1. Update `DATABASE_URL` in `.env` to a PostgreSQL connection string.
2. Run `npx prisma migrate deploy`.
3. Run `npm run db:seed` to populate startup/founder data.

---

## Tests

Tests use Vitest (unit) and Playwright (end-to-end).

```bash
# Backend unit tests (from /backend)
npx vitest run

# End-to-end (from project root, requires both servers running)
npx playwright test
```

**Test coverage:**
- Matching engine determinism and score bounds
- Email generation fact grounding
- API authentication and authorisation
- End-to-end user journey (register → upload → profile → rank → people → draft → test send → pipeline)
- Input validation and error handling
- Safe-send allowlist enforcement

---

## Deployment

**Docker Compose (recommended):**
```bash
docker-compose up --build
```

**Manual production:**
```bash
# Backend
cd backend
npm run build
NODE_ENV=production node dist/index.js

# Frontend
cd frontend
npm run build
# Serve dist/ with any static host (Vercel, Netlify, Nginx)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full deployment checklist.

---

## Documentation

| Document | Description |
|---|---|
| [docs/METHODOLOGY.md](docs/METHODOLOGY.md) | Full product methodology, matching formula, email finding, costs |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, API routes, data flow |
| [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) | Per-startup source URLs, email discovery methodology |

---

## Limitations

- No real email delivery to founders (by design — no founder emails are publicly available; assignment prohibits contacting founders).
- Gmail/Outlook OAuth sending not implemented — SMTP when explicitly configured.
- Groq API or local Ollama used for AI email generation; deterministic template fallback works without any AI key.
- Dataset is 35 startups / 50 founders (manually curated for quality over quantity).
- Meeting calendar integration not implemented (manual recording only).

---

## Design

Palette: `#F8FAFC` background · `#FFFFFF` surface · `#111827` primary text · `#6B7280` secondary text · `#0044FF` primary accent · `#E5E7EB` borders

Typography: Inter (system fallback stack)

Design references: [Linear](https://linear.app/), [Attio](https://attio.com/), [Resend](https://resend.com/) — for quality and density, not branding.

---

## License

MIT
