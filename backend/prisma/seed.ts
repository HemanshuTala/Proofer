import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'

const prisma = new PrismaClient()

type StartupSeed = {
  name: string
  website?: string
  description: string
  industry: string
  headquarters?: string
  foundedYear?: number
  stage?: string
  companySize?: string
  careersPage?: string
  linkedinUrl?: string
  productInfo?: string
  technologyFocus?: string
  sourceUrls?: Array<{ label: string; url: string }>
  verificationStatus?: string
  lastVerifiedAt?: string
}

type FounderSeed = {
  startupName: string
  name: string
  designation?: string
  background?: string
  previousExperience?: string | null
  education?: string | null
  linkedinUrl?: string
  biography?: string
  sourceUrls?: Array<{ label: string; url: string; sourceType: string }>
  email?: {
    email: string | null
    status: string
    discoveryMethod?: string
    verificationMethod?: string
    confidence?: string
    sourceUrl?: string
  }
  verificationStatus?: string
}

async function main() {
  const dataDir = path.resolve(__dirname, '../data')
  const startups: StartupSeed[] = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'startups.json'), 'utf8')
  )
  const founders: FounderSeed[] = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'founders.json'), 'utf8')
  )

  const startupMap = new Map<string, string>()

  for (const s of startups) {
    const record = await prisma.startup.upsert({
      where: { name: s.name },
      update: {
        website: s.website,
        description: s.description,
        industry: s.industry,
        headquarters: s.headquarters,
        foundedYear: s.foundedYear,
        stage: s.stage,
        companySize: s.companySize,
        careersPage: s.careersPage,
        linkedinUrl: s.linkedinUrl,
        productInfo: s.productInfo,
        technologyFocus: s.technologyFocus,
        sourceUrlsJson: JSON.stringify(s.sourceUrls || []),
        verificationStatus: s.verificationStatus || 'Verified',
        lastVerifiedAt: s.lastVerifiedAt ? new Date(s.lastVerifiedAt) : new Date(),
      },
      create: {
        name: s.name,
        website: s.website,
        description: s.description,
        industry: s.industry,
        headquarters: s.headquarters,
        foundedYear: s.foundedYear,
        stage: s.stage,
        companySize: s.companySize,
        careersPage: s.careersPage,
        linkedinUrl: s.linkedinUrl,
        productInfo: s.productInfo,
        technologyFocus: s.technologyFocus,
        sourceUrlsJson: JSON.stringify(s.sourceUrls || []),
        verificationStatus: s.verificationStatus || 'Verified',
        lastVerifiedAt: s.lastVerifiedAt ? new Date(s.lastVerifiedAt) : new Date(),
      },
    })
    startupMap.set(s.name, record.id)
  }

  let founderCount = 0
  for (const f of founders) {
    const startupId = startupMap.get(f.startupName)
    if (!startupId) continue

    const founder = await prisma.founder.upsert({
      where: {
        startupId_name: {
          startupId,
          name: f.name,
        },
      },
      update: {
        designation: f.designation,
        background: f.background,
        previousExperience: f.previousExperience ?? null,
        education: f.education ?? null,
        linkedinUrl: f.linkedinUrl,
        biography: f.biography,
        sourceUrlsJson: JSON.stringify(f.sourceUrls || []),
        verificationStatus: f.verificationStatus || 'Verified',
        lastVerifiedAt: new Date(),
      },
      create: {
        startupId,
        name: f.name,
        designation: f.designation,
        background: f.background,
        previousExperience: f.previousExperience ?? null,
        education: f.education ?? null,
        linkedinUrl: f.linkedinUrl,
        biography: f.biography,
        sourceUrlsJson: JSON.stringify(f.sourceUrls || []),
        verificationStatus: f.verificationStatus || 'Verified',
        lastVerifiedAt: new Date(),
      },
    })
    founderCount++

    // Replace sources cleanly for idempotency
    await prisma.founderSource.deleteMany({ where: { founderId: founder.id } })
    if (f.sourceUrls && f.sourceUrls.length > 0) {
      await prisma.founderSource.createMany({
        data: f.sourceUrls.map((src) => ({
          founderId: founder.id,
          label: src.label,
          url: src.url,
          sourceType: src.sourceType,
        })),
      })
    }

    await prisma.founderEmail.deleteMany({ where: { founderId: founder.id } })
    if (f.email) {
      await prisma.founderEmail.create({
        data: {
          founderId: founder.id,
          email: f.email.email,
          status: f.email.status,
          discoveryMethod: f.email.discoveryMethod || 'Manual public check',
          verificationMethod: f.email.verificationMethod || 'None',
          confidence: f.email.confidence || 'Low',
          sourceUrl: f.email.sourceUrl || null,
          verifiedAt: null,
        },
      })
    }
  }

  // Seed Demo User (clearly labeled demo workspace)
  const demoEmail = 'demo@founderreach.in'
  const demoPasswordHash = await bcrypt.hash('FounderReach2026!', 10)
  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: 'Aarav Mehta',
      email: demoEmail,
      password: demoPasswordHash,
      onboardingCompleted: true,
    },
  })

  await prisma.userProfile.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      fullName: 'Aarav Mehta',
      email: demoEmail,
      location: 'Bengaluru',
      linkedinUrl: 'https://linkedin.com/in/aarav-mehta-demo',
      githubUrl: 'https://github.com/aarav-mehta-demo',
      university: 'IIT Roorkee',
      degree: 'B.Tech in Computer Science & Engineering',
      graduationYear: 2026,
      previousEducation: 'Delhi Public School, R.K. Puram',
      academicActivities: 'Software Development Club, Open Source Contributor',
      companies: 'Early-stage Fintech Intern',
      positions: 'Backend Engineering Intern',
      experienceDuration: '6 months',
      responsibilities: 'Built REST APIs, optimized PostgreSQL queries, and implemented Redis rate limiting.',
      achievements: 'Reduced checkout API p95 latency by 34% in staging benchmarks.',
      internships: 'Backend Engineering Intern (Summer 2025)',
      languages: 'TypeScript, Python, Go, SQL',
      frameworks: 'React, Node.js, Express, FastAPI',
      backendTech: 'Node.js, Go, REST APIs, GraphQL, Microservices',
      frontendTech: 'React, TypeScript, Tailwind CSS',
      databases: 'PostgreSQL, Redis, SQLite',
      cloudTech: 'AWS, Docker, Kubernetes',
      aiTools: 'PyTorch, Ollama, LLM Evaluation',
      technicalSkills: 'TypeScript, Python, Go, React, Node.js, PostgreSQL, Redis, AWS, Docker, GraphQL, APIs',
      projectsJson: JSON.stringify([
        {
          name: 'UPI Ledger Simulator',
          description: 'Idempotent payment ledger and webhook retry engine built with Go and PostgreSQL.',
          technologies: 'Go, PostgreSQL, Redis, Docker',
          scale: 'Simulated 1,200 req/s in local load tests',
          achievements: 'Zero double-spend anomalies under concurrent stress tests',
        },
        {
          name: 'API Spec Diff CLI',
          description: 'Open-source CLI that detects breaking changes in OpenAPI schemas during CI.',
          technologies: 'TypeScript, Node.js, OpenAPI',
          scale: '140+ GitHub stars',
          achievements: 'Used by 3 student developer teams',
        },
      ]),
      professionalInterests: 'Fintech, Developer tools, AI, SaaS',
      careerPreferences: 'Backend, Full-stack development, AI engineering',
      startupPreferences: 'Early-stage startups, Seed-stage, Series A, Series B+',
      outreachPreferences: 'Founders, Co-founders, CTOs',
      preferredLocations: 'Bengaluru, Mumbai, Remote',
      dreamStartupAnswer: 'Developer-first infrastructure or fintech startups solving high-reliability systems problems.',
      engineeringProblemsAnswer: 'Low-latency distributed systems, developer tooling, and reliable AI agent workflows.',
      networkingGoalAnswer: 'Learn from engineering-led Indian founders and explore founding-engineer or SWE opportunities.',
      valuePropositionAnswer: 'Strong systems fundamentals in Go/TypeScript, hands-on API design experience, and shipping speed.',
      summary: 'Final-year CS student at IIT Roorkee focused on backend systems, developer tools, and fintech APIs.',
    },
  })

  // Seed sample outreach, draft, follow-up, and meeting for the demo user
  const harshil = await prisma.founder.findFirst({
    where: { name: 'Harshil Mathur' },
    include: { startup: true },
  })
  const abhinav = await prisma.founder.findFirst({
    where: { name: 'Abhinav Asthana' },
    include: { startup: true },
  })
  const tanmai = await prisma.founder.findFirst({
    where: { name: 'Tanmai Gopal' },
    include: { startup: true },
  })

  if (harshil && abhinav && tanmai) {
    const existingDrafts = await prisma.emailDraft.count({ where: { userId: demoUser.id } })
    if (existingDrafts === 0) {
      await prisma.emailDraft.create({
        data: {
          userId: demoUser.id,
          founderId: harshil.id,
          subject: 'IIT Roorkee CS senior — built an idempotent UPI ledger, admiring Razorpay’s API craft',
          body: `Hi Harshil,\n\nI’m Aarav, a final-year CS student at IIT Roorkee. Watching Razorpay evolve from a developer-first payment gateway into full-stack financial infrastructure has been a huge inspiration for how I think about backend reliability.\n\nOver the past year, I interned on backend payment APIs and built an open-source idempotent UPI ledger simulator in Go and PostgreSQL (handling 1,200 req/s in local benchmarks).\n\nI’d love to learn how Razorpay’s early engineering team approached reliability as transaction volume scaled—or if there’s a 10-minute window for a quick coffee chat / advice.\n\nBest regards,\nAarav Mehta\nIIT Roorkee '26 | github.com/aarav-mehta-demo`,
          tone: 'Professional',
          status: 'Ready for review',
          generationStatus: 'Completed',
          factsUsedJson: JSON.stringify([
            'Shared alma mater: IIT Roorkee',
            'Domain alignment: Fintech & Distributed payments',
            'User project: UPI Ledger Simulator (Go, PostgreSQL)',
          ]),
        },
      })

      await prisma.emailDraft.create({
        data: {
          userId: demoUser.id,
          founderId: abhinav.id,
          subject: 'Built an OpenAPI breaking-change CLI — question on Postman’s early developer adoption',
          body: `Hi Abhinav,\n\nI’m Aarav, a CS senior at IIT Roorkee building developer tools in TypeScript and Node.js. I recently built an OpenAPI spec-diff CLI for CI pipelines, which made me appreciate how Postman turned everyday API friction into a global developer platform.\n\nI’m exploring full-time backend and developer-tooling roles and would value any brief perspective on what you look for in early-career engineers.\n\nThanks for your time,\nAarav Mehta`,
          tone: 'Technical',
          status: 'Draft',
          generationStatus: 'Completed',
          factsUsedJson: JSON.stringify([
            'Technical overlap: TypeScript, Node.js, OpenAPI, Developer tools',
            'User project: API Spec Diff CLI',
          ]),
        },
      })
    }

    const existingOutreach = await prisma.outreach.count({ where: { userId: demoUser.id } })
    if (existingOutreach === 0) {
      const o1 = await prisma.outreach.create({
        data: {
          userId: demoUser.id,
          founderId: harshil.id,
          status: 'Ready for review',
          notes: 'Example demo record: shared IIT Roorkee + Fintech systems background.',
          followUpDate: new Date(Date.now() + 7 * 86400000),
        },
      })
      await prisma.outreachActivity.create({
        data: {
          outreachId: o1.id,
          action: 'Draft prepared',
          details: 'Example demo draft generated for review.',
          isSimulated: true,
        },
      })

      const o2 = await prisma.outreach.create({
        data: {
          userId: demoUser.id,
          founderId: tanmai.id,
          status: 'Meeting scheduled',
          notes: 'Example demo record: GraphQL & PostgreSQL systems discussion.',
          lastContactedAt: new Date(Date.now() - 4 * 86400000),
        },
      })
      await prisma.outreachActivity.create({
        data: {
          outreachId: o2.id,
          action: 'Meeting logged',
          details: 'Example demo informational chat scheduled.',
          isSimulated: true,
        },
      })

      await prisma.meeting.create({
        data: {
          userId: demoUser.id,
          founderId: tanmai.id,
          title: 'Example Demo: Intro chat on GraphQL federation & backend engineering',
          scheduledAt: new Date(Date.now() + 3 * 86400000),
          status: 'Scheduled',
          preparationNotes: 'Review Hasura DDN architecture and prepare 2 questions on query compilation.',
          meetingNotes: '',
          followUpNotes: '',
        },
      })
    }
  }

  console.log(`Seeded ${startups.length} Indian startups, ${founderCount} founders, and demo workspace.`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
