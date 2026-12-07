# FounderReach — Methodology

---

## 1. Approach

FounderReach adapts Mapped's professional networking workflow for Indian startup founder discovery. Where Mapped helps investment-banking candidates find bankers by shared school, sports, and activities, FounderReach helps students and engineers find Indian startup founders by shared technical domain, educational institution, engineering interests, and career goals.

The core user journey follows Mapped exactly:

**Resume upload → Profile extraction review → Profile completion → Founder rankings → People directory → Founder profile view → Email generation → Draft review and editing → Safe test send → Outreach pipeline → Follow-ups → Meetings.**

The key adaptation is in the people database (Indian startups and founders rather than investment bankers), the matching dimensions (technical skills, engineering domain, startup stage, outreach preferences rather than IB-specific signals), and the email personalisation focus (startup culture, engineering teams, career conversations rather than IB coffee chats).

---

## 2. Data sourcing

**Database size:** 35 Indian startups, 50 documented founders.

**Selection criteria:** Startups were selected to cover a range of industries (Fintech, SaaS, Developer tools, AI, Healthtech, Edtech, Enterprise software, Consumer technology, Logistics, Climate technology) and stages (Seed to Public). Priority was given to startups with publicly documented founding teams and verifiable professional backgrounds.

**Research sources:**
- Official company websites and About pages
- Official press releases and announcement posts
- LinkedIn company pages (for context, not data scraping)
- Crunchbase public profiles (stage and founding year)
- TechCrunch, Inc42, and YourStory profiles
- Personal public biographies on company sites

**Startups researched and included:**
Razorpay, Postman, BrowserStack, Freshworks, Zoho, Juspay, Sarvam AI, Meesho, CRED, Groww, Chargebee, Hasura, Fynd (Shopsense AI), Krutrim, Zepto, Leap Finance, Locus, Onsurity, Khatabook, Smallcase, Niyo Solutions, Hyperface, Sprinklr (India HQ), Wingify, Shiprocket, Darwinbox, Mfine, 1mg (acquired, included for founder data), Nykaa (for founder background), Unacademy, Byju's (for founder background), Zerodha, Dukaan, Open Financial Technologies, Zupee.

**Data quality measures:**
- Every startup record has at least one verified source URL in `sourceUrlsJson`.
- Founder education and work history drawn exclusively from public biographies, not inferred.
- Fields where information is unavailable are stored as `null`, not fabricated.
- Verification timestamps mark when data was last reviewed (December 2026 research sweep).

**Source attribution:** See `docs/DATA_SOURCES.md` for per-record source listings.

---

## 3. Email-finding method

**Public email discovery approach:**

1. Official company contact pages scanned for listed founder emails.
2. Official company About/Team pages checked for personal emails.
3. Public founder biographies on startup websites reviewed.
4. Conference and event speaker bios checked.
5. Open-source project profile pages (GitHub, npm) reviewed.

**What was not done:**
- LinkedIn scraping or data extraction (terms of service violation).
- Email pattern guessing from domain formats (e.g., `{first}@company.com`).
- Paid email discovery services or Apollo/Hunter lookups.

**Verification status values:**
- `Publicly listed` — email appeared in an official public source.
- `Pattern inferred` — derived from documented domain pattern (not used in this dataset).
- `Syntax checked` — email format validated.
- `Domain/MX checked` — domain has valid MX records (not used for founders in this dataset).
- `Provider verified` — SMTP EHLO confirmed mailbox existence (not used in MVP).
- `Unknown` — no public email found.

**Result:** In the current 50-founder dataset, **0 founder emails are publicly listed**. All are stored with `status: "Unknown"` and `email: null`. This is accurate for most Indian startup founders at this stage — they do not publicly list individual contact emails.

**Estimated cost per 1,000 founders (manual research):**

| Activity | Hours/founder | Hourly rate | Per-founder cost |
|---|---|---|---|
| Public source research | 0.25 hrs | $15–$25 | $3.75–$6.25 |
| Email discovery attempt | 0.10 hrs | $15–$25 | $1.50–$2.50 |
| Data entry and QA | 0.15 hrs | $15–$25 | $2.25–$3.75 |
| **Total per founder** | **0.50 hrs** | | **~$7.50–$12.50** |
| **Per 1,000 founders** | | | **~$7,500–$12,500** |

If using a paid email discovery API (e.g., Hunter.io at $49/month for 500 searches), the email-discovery component drops to ~$0.10/founder, reducing total cost to approximately $4,000–$7,500 per 1,000 founders.

**Important caveat:** A valid domain/MX record does not confirm that an individual mailbox exists. FounderReach does not label pattern-inferred addresses as verified.

---

## 4. Matching and personalisation

**Ranking formula:**

The `computeFounderMatch` function in `backend/src/services/matchingEngine.ts` scores each (user profile, founder) pair across seven weighted dimensions:

| Dimension | Weight | Description |
|---|---|---|
| Industry and domain alignment | 20% | Compares user's professional interests and answers with startup's industry |
| Technical skill overlap | 20% | Keyword intersection between user's tech stack and startup's documented technology |
| Experience relevance | 20% | Domain keyword matching between user's work history and startup/founder domain |
| Educational connections | 15% | Shared institution, IIT alumni network, BITS/NIT network, or different institution |
| Shared professional interests | 10% | Interest keyword match between user's open-ended answers and founder domain |
| Career goal alignment | 10% | Outreach preference (Founder/CTO) and startup stage match |
| Location preference | 5% | Headquarter city matches user's preferred locations |

**Score calculation:**
- Each dimension produces a raw score between 0 and its weight (e.g., 0–20 for industry alignment).
- Dimension scores are summed for a total out of 100.
- Missing data is handled with a neutral baseline (typically 40–50% of that dimension's weight) rather than a 0 penalty, to avoid unfairly downranking founders whose data is incomplete.

**Data normalisation:**
- Text fields are lowercased and tokenised before comparison.
- Skill lists are split on commas, semicolons, and newlines.
- IIT network detection recognises any `IIT *` variant.
- Domain keyword matching uses a fixed list: `backend, frontend, full-stack, api, payments, ai, ml, distributed, cloud, devops, mobile, data, security, product, robotics`.

**Missing data handling:**
- If the user has not specified professional interests, industry alignment is treated as neutral (0.45 of max), not zero.
- If a founder's education is not documented, the educational dimension defaults to neutral (0.5 of max). The match explanation notes the gap rather than penalising.
- Missing startup technology focus is recorded in `missingInfo` and not penalised.

**Evidence grounding:**
Every match record stores:
- `breakdownJson` — per-dimension score and human-readable reason.
- `strongestConnectionsJson` — top shared signals (e.g., `["IIT alumni network", "Fintech domain", "Go"]`).
- `evidenceJson` — specific (user fact, founder fact) pairs used in the match.
- `missingInfoJson` — explicit list of information gaps.
- `explanation` — a single sentence summarising the strongest shared signals.

**Email personalisation:**
The email generator (`backend/src/services/emailGenerator.ts`) constructs emails from confirmed profile facts only. It never invents connections, shared experiences, or personal familiarity. The `factsUsed` array in every draft lists exactly which facts informed that specific email. When Ollama is unavailable, a deterministic template engine produces emails that are grounded in the same fact list.

**Reproducibility:** Matches are deterministic — the same user profile and founder dataset always produce the same ranked order. Rankings are recalculated on demand when the user updates their profile.

---

## 5. Tools and AI used

**AI-assisted development:**
- Claude (Anthropic) used for code generation, architecture planning, and documentation drafting.
- All generated code reviewed, tested, and modified.

**AI email generation (runtime):**
- Ollama (local LLM inference) with `llama3.2` as the default model.
- When Ollama is unavailable or times out (3.5-second cutoff), the deterministic template engine takes over automatically.
- The template engine requires no AI API key and produces fully functional, fact-grounded emails.

**AI provider abstraction:**
The `generatePersonalizedEmail` function in `emailGenerator.ts` tries Ollama first, then falls back to the template. This abstraction makes it straightforward to add other providers (OpenAI, Anthropic, Gemini) by adding a provider case before the template fallback.

**Other tools:**
- `pdf-parse` for PDF text extraction from resumes.
- `mammoth` for DOCX text extraction.
- `bcryptjs` for secure password hashing.
- `jsonwebtoken` for stateless JWT authentication.
- `nodemailer` for SMTP sending (when configured).
- `Prisma` ORM with SQLite for the development database.
- `zod` for API request validation.
- `express-rate-limit` for basic rate protection.

---

## 6. Tech stack and architecture

**Frontend:**
- React 19 + TypeScript + Vite 8
- Tailwind CSS 4 (utility-first CSS)
- Lucide React (icons)
- TanStack Query (data fetching, caching)
- React Router DOM 7
- Framer Motion (restrained animations)

**Backend:**
- Node.js + Express 5 + TypeScript
- Prisma ORM 6 with SQLite (development), PostgreSQL-compatible schema
- JWT authentication (stateless, 7-day tokens)
- `multer` for multipart file upload
- Rate limiting on all `/api` routes

**Database models:**
`User`, `UserProfile`, `Resume`, `Startup`, `Founder`, `FounderSource`, `FounderEmail`, `Match`, `SavedFounder`, `EmailDraft`, `Outreach`, `OutreachActivity`, `FollowUp`, `Meeting`, `TestEmailLog`

**Data flow:**
1. User uploads resume → `pdf-parse`/`mammoth` extracts text → `parseResumeText` extracts structured fields.
2. User confirms/edits extraction → stored in `UserProfile`.
3. User completes profile → `computeFounderMatch` scores all founders → `Match` records persisted.
4. People page queries `Match` with `Founder` and `Startup` join → ranked list returned.
5. User selects founders → `generatePersonalizedEmail` runs → `EmailDraft` created.
6. User reviews draft → edits saved → test send to own email only via `sendSafeTestEmail`.
7. Outreach pipeline tracks `Outreach` status transitions → `OutreachActivity` audit log.

**Deployment:**
- Backend: Node.js container (`backend/Dockerfile`), listens on `PORT` env var.
- Frontend: Nginx static container (`frontend/Dockerfile`, `frontend/nginx.conf`).
- `docker-compose.yml` orchestrates both services.
- Database: SQLite for development; migrate to PostgreSQL for production by changing `DATABASE_URL`.

---

## 7. Costs

**Development (this assignment):**
- 100% AI-assisted with Claude; estimated 20–30 hours of human review and direction.
- If outsourced at $60/hr: ~$1,200–$1,800.

**Hosting (self-hosted MVP):**
| Resource | Option | Monthly cost |
|---|---|---|
| Backend (Node.js) | Railway starter | $5–$10 |
| Frontend (static) | Vercel free tier | $0 |
| Database (SQLite → Postgres) | Railway Postgres | $5 |
| **Total MVP** | | **~$10–$15/month** |

**AI email generation:**
- Ollama (local): $0 (self-hosted).
- OpenAI GPT-4o-mini fallback: ~$0.001/email × 1,000 emails = $1/month.

**Email research (data building):**
- Current 50 founders: ~37.5 hours × $15/hr = **~$562 manual research cost**.
- Scale to 1,000 founders: **~$7,500–$12,500** (see Section 3).

**Email verification at scale:**
- Domain/MX check only (free, via DNS): $0.
- SMTP EHLO check: $5–$15/1,000 at providers like NeverBounce or ZeroBounce.

---

## 8. Limitations and trade-offs

**What works:**
- Full end-to-end flow: resume upload → extraction → profile → rankings → drafts → test send → pipeline.
- Deterministic, explainable matching with score breakdown visible in the UI.
- 35 researched Indian startups and 50 founders with verified source URLs.
- Email generation with Ollama or deterministic template fallback.
- Safe test-send with strict allowlist — founder emails cannot receive test messages.
- Complete outreach pipeline with activity log, follow-up system, and meeting records.

**What does not work yet:**
- Real email delivery to founders (by design — no founder emails are publicly available in the dataset, and the assignment prohibits it).
- Gmail/Outlook OAuth integration (Mapped's sending mechanism) — currently using SMTP only when explicitly configured.
- Real-time reply detection (would require inbox access per Mapped's optional inbox reading).
- Calendar integration for meeting scheduling links.
- Paid AI models (OpenAI, Anthropic) — only Ollama and template are implemented.

**What is simulated:**
- Demo workspace (Aarav Mehta) is seeded with pre-generated drafts and outreach activity, clearly labelled as demo/simulated data.
- Test sends in `EMAIL_MODE=DEMO` are simulated — they create a `TestEmailLog` record and return a simulated success response without transmitting any email.

**Intentional exclusions:**
- No bulk/mass sending infrastructure.
- No email tracking pixels or open/click tracking (privacy).
- No LinkedIn data scraping.
- No paid email databases.
- No production-grade secrets management (beyond env vars for a demo).

---

## 9. Beyond the product (brownie points)

**Founder intelligence extensions:**
The startup and founder database could be extended with hiring signal data — open roles from careers pages, recent funding announcements, and product launches — to surface founders who are actively building and likely to respond to outreach. This would shift FounderReach from a static directory toward a live opportunity radar.

**Startup hiring signals:**
Careers page monitoring could flag when a startup posts a backend/full-stack/AI role matching the user's skills, surfacing it as a high-priority reach-out opportunity. Combined with the match score, this produces a "relevance × opportunity" ranking that is more actionable than relevance alone.

**AI networking assistant:**
A conversational assistant layer could help users draft custom messages, prepare questions for a specific founder, debrief after a conversation, or decide whether a follow-up is appropriate. This would make FounderReach a persistent networking intelligence tool, not just an outreach generator.

**Relationship management:**
A lightweight CRM layer — tracking not just outreach status but conversation sentiment, topics discussed, follow-through, and referral chains — would let users manage a genuine professional network rather than a list of cold contacts.

**Privacy architecture at scale:**
As the product scales, founder data sourcing requires careful attention to GDPR-equivalent Indian digital personal data protection (DPDP Act 2023) compliance. A consent signal mechanism — where founders can opt out of the directory — and a formal data retention policy would be necessary before launch.

**Scaling the data infrastructure:**
At 10,000+ founders, manual curation becomes infeasible. A pipeline combining public data crawlers (respecting `robots.txt`), structured extraction from press releases, and human review for sensitive fields (email, education) would be needed. The current schema is designed to accommodate this — `verificationStatus`, `lastVerifiedAt`, `FounderSource`, and `FounderEmail` fields are already structured for multi-source provenance tracking.
