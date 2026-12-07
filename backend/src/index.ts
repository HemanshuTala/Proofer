import 'dotenv/config'
import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { prisma } from './lib/prisma'
import { extractTextFromBuffer, parseResumeText } from './services/resumeParser'
import { computeFounderMatch } from './services/matchingEngine'
import { EmailTone, generatePersonalizedEmail } from './services/emailGenerator'
import { sendSafeTestEmail } from './services/emailSender'
import { generateFollowUpsForUser } from './services/followUpService'
import { queryPeopleForUser } from './services/peopleQueryService'
import { env } from './config/env'
import { auth, AuthedRequest, signToken } from './middleware/auth'
import { initRedis, isRedisConnected } from './lib/redis'
import { getQueueMetrics, initEmailQueue } from './queues/emailQueue'
import { jobsRouter } from './routes/jobs'

const app = express()
const port = env.PORT

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }))
app.use(express.json({ limit: '2mb' }))
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600 }))
app.use('/api', jobsRouter)

app.get('/api/health', async (_req, res) => {
  try {
    const [startups, founders, queue] = await Promise.all([
      prisma.startup.count(),
      prisma.founder.count(),
      getQueueMetrics(),
    ])
    res.json({
      ok: true,
      db: 'connected',
      redis: isRedisConnected() ? 'connected' : 'in-memory-fallback',
      queue,
      startups,
      founders,
      emailMode: env.EMAIL_MODE,
      aiProvider: env.GROQ_API_KEY ? 'groq' : env.OLLAMA_URL ? 'ollama' : 'template',
      uptimeSeconds: Math.round(process.uptime()),
    })
  } catch (err: any) {
    res.status(503).json({ ok: false, db: 'error', message: err?.message || 'Health check failed' })
  }
})

// ==================== AUTH ====================
const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
})

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body)
    const email = data.email.toLowerCase().trim()
    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }
    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        password: await bcrypt.hash(data.password, 10),
        onboardingCompleted: false,
        profile: {
          create: {
            fullName: data.name.trim(),
            email,
          },
        },
      },
      include: { profile: true },
    })
    res.status(201).json({
      token: signToken(user.id),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        onboardingCompleted: user.onboardingCompleted,
        profile: user.profile,
      },
    })
  } catch (error) {
    next(error)
  }
})

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const data = z.object({ email: z.string().email(), password: z.string() }).parse(req.body)
    const email = data.email.toLowerCase().trim()
    const user = await prisma.user.findUnique({ where: { email }, include: { profile: true } })
    if (!user || !(await bcrypt.compare(data.password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    res.json({
      token: signToken(user.id),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        onboardingCompleted: user.onboardingCompleted,
        profile: user.profile,
      },
    })
  } catch (error) {
    next(error)
  }
})

app.post('/api/auth/logout', auth, (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/auth/me', auth, async (req: AuthedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { profile: true, resumes: { orderBy: { createdAt: 'desc' }, take: 1 } },
    })
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      onboardingCompleted: user.onboardingCompleted,
      profile: user.profile,
      latestResume: user.resumes[0] || null,
    })
  } catch (error) {
    next(error)
  }
})

// ==================== RESUME & PROFILE ====================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ]
    const ok = allowed.includes(file.mimetype) || /\.(pdf|docx|txt)$/i.test(file.originalname)
    if (ok) cb(null, true)
    else cb(new Error('Only PDF, DOCX, and TXT resumes up to 5 MB are accepted'))
  },
})

app.post('/api/profile/resume', auth, upload.single('resume'), async (req: AuthedRequest, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Resume file is required' })
    let rawText = ''
    try {
      rawText = await extractTextFromBuffer(req.file.buffer, req.file.mimetype)
    } catch {
      rawText = ''
    }
    const extracted = parseResumeText(rawText)

    const resume = await prisma.resume.create({
      data: {
        userId: req.userId!,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        rawText: rawText || 'Could not extract text automatically. Please review and enter details below.',
        extractedJson: JSON.stringify(extracted),
        confirmed: false,
      },
    })

    res.status(201).json({ resume, extracted })
  } catch (error) {
    next(error)
  }
})

app.post('/api/profile/resume/confirm', auth, async (req: AuthedRequest, res, next) => {
  try {
    const body = z
      .object({
        resumeId: z.string().optional(),
        fullName: z.string().optional().nullable(),
        email: z.string().optional().nullable(),
        phone: z.string().optional().nullable(),
        location: z.string().optional().nullable(),
        linkedinUrl: z.string().optional().nullable(),
        githubUrl: z.string().optional().nullable(),
        portfolioUrl: z.string().optional().nullable(),
        university: z.string().optional().nullable(),
        degree: z.string().optional().nullable(),
        graduationYear: z.coerce.number().optional().nullable(),
        companies: z.string().optional().nullable(),
        internships: z.string().optional().nullable(),
        positions: z.string().optional().nullable(),
        languages: z.string().optional().nullable(),
        frameworks: z.string().optional().nullable(),
        backendTech: z.string().optional().nullable(),
        frontendTech: z.string().optional().nullable(),
        databases: z.string().optional().nullable(),
        cloudTech: z.string().optional().nullable(),
        aiTools: z.string().optional().nullable(),
        technicalSkills: z.string().optional().nullable(),
        projectsJson: z.string().optional().nullable(),
        achievements: z.string().optional().nullable(),
        professionalInterests: z.string().optional().nullable(),
      })
      .parse(req.body)

    if (body.resumeId) {
      await prisma.resume.updateMany({
        where: { id: body.resumeId, userId: req.userId! },
        data: { confirmed: true },
      })
    }

    const { resumeId: _ignored, ...profileData } = body
    const profile = await prisma.userProfile.upsert({
      where: { userId: req.userId! },
      update: profileData,
      create: { userId: req.userId!, ...profileData },
    })

    res.json({ profile, confirmed: true })
  } catch (error) {
    next(error)
  }
})

app.get('/api/profile', auth, async (req: AuthedRequest, res) => {
  const profile = await prisma.userProfile.findUnique({ where: { userId: req.userId } })
  const latestResume = await prisma.resume.findFirst({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ profile, latestResume })
})

app.put('/api/profile', auth, async (req: AuthedRequest, res, next) => {
  try {
    const allowedFields = [
      'fullName', 'email', 'phone', 'location', 'linkedinUrl', 'githubUrl', 'portfolioUrl',
      'university', 'degree', 'graduationYear', 'previousEducation', 'academicActivities',
      'companies', 'positions', 'experienceDuration', 'responsibilities', 'achievements', 'internships',
      'languages', 'frameworks', 'backendTech', 'frontendTech', 'databases', 'cloudTech', 'aiTools',
      'technicalSkills', 'projectsJson', 'professionalInterests', 'careerPreferences',
      'startupPreferences', 'outreachPreferences', 'preferredLocations',
      'dreamStartupAnswer', 'engineeringProblemsAnswer', 'networkingGoalAnswer', 'valuePropositionAnswer',
      'resumeText', 'summary',
    ]
    const data: Record<string, any> = {}
    for (const key of allowedFields) {
      if (key in req.body) {
        if (key === 'graduationYear') {
          data[key] = req.body[key] ? Number(req.body[key]) : null
        } else {
          data[key] = req.body[key]
        }
      }
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId: req.userId! },
      update: data,
      create: { userId: req.userId!, ...data },
    })

    if (req.body.completeOnboarding) {
      await prisma.user.update({
        where: { id: req.userId! },
        data: { onboardingCompleted: true },
      })
    }

    res.json(profile)
  } catch (error) {
    next(error)
  }
})

// ==================== MATCHING & RANKING ====================
async function recalculateMatchesForUser(userId: string) {
  const profile = await prisma.userProfile.findUnique({ where: { userId } })
  const founders = await prisma.founder.findMany({ include: { startup: true } })

  const scored = founders
    .map((founder) => ({
      founder,
      result: computeFounderMatch(profile || {}, founder),
    }))
    .sort((a, b) => b.result.score - a.result.score || a.founder.name.localeCompare(b.founder.name))

  const savedMatches = []
  for (let i = 0; i < scored.length; i++) {
    const { founder, result } = scored[i]
    const rank = i + 1
    const match = await prisma.match.upsert({
      where: { userId_founderId: { userId, founderId: founder.id } },
      update: {
        score: result.score,
        rank,
        breakdownJson: JSON.stringify(result.breakdown),
        strongestConnectionsJson: JSON.stringify(result.strongestConnections),
        evidenceJson: JSON.stringify(result.evidence),
        missingInfoJson: JSON.stringify(result.missingInfo),
        explanation: result.explanation,
      },
      create: {
        userId,
        founderId: founder.id,
        score: result.score,
        rank,
        breakdownJson: JSON.stringify(result.breakdown),
        strongestConnectionsJson: JSON.stringify(result.strongestConnections),
        evidenceJson: JSON.stringify(result.evidence),
        missingInfoJson: JSON.stringify(result.missingInfo),
        explanation: result.explanation,
      },
    })
    savedMatches.push(match)
  }
  return savedMatches
}

app.post('/api/matches/generate', auth, async (req: AuthedRequest, res, next) => {
  try {
    const matches = await recalculateMatchesForUser(req.userId!)
    await prisma.user.update({ where: { id: req.userId! }, data: { onboardingCompleted: true } })
    res.json({ generated: matches.length })
  } catch (error) {
    next(error)
  }
})

app.get('/api/matches', auth, async (req: AuthedRequest, res) => {
  const existing = await prisma.match.count({ where: { userId: req.userId! } })
  if (existing === 0) {
    await recalculateMatchesForUser(req.userId!)
  }
  const matches = await prisma.match.findMany({
    where: { userId: req.userId },
    include: { founder: { include: { startup: true, emails: true, sources: true } } },
    orderBy: [{ rank: 'asc' }, { score: 'desc' }],
  })
  res.json(matches)
})

// ==================== PEOPLE DIRECTORY ====================
app.get('/api/people', auth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await queryPeopleForUser(req.userId!, {
      search: req.query.search ? String(req.query.search) : undefined,
      industry: req.query.industry ? String(req.query.industry) : undefined,
      stage: req.query.stage ? String(req.query.stage) : undefined,
      location: req.query.location ? String(req.query.location) : undefined,
      role: req.query.role ? String(req.query.role) : undefined,
      skill: req.query.skill ? String(req.query.skill) : undefined,
      minScore: req.query.minScore ? Number(req.query.minScore) : undefined,
      verifiedOnly: req.query.verifiedOnly === 'true',
      savedOnly: req.query.savedOnly === 'true',
      sortBy: (req.query.sortBy as 'score' | 'name' | 'startup') || 'score',
      sortOrder: (req.query.sortOrder as 'asc' | 'desc') || undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    }, recalculateMatchesForUser)
    res.json(result)
  } catch (error) {
    next(error)
  }
})

app.get('/api/people/:id', auth, async (req: AuthedRequest, res) => {
  const founderId = String(req.params.id)
  const founder = await prisma.founder.findUnique({
    where: { id: founderId },
    include: { startup: true, emails: true, sources: true },
  })
  if (!founder) return res.status(404).json({ message: 'Founder not found' })

  let match = await prisma.match.findUnique({
    where: { userId_founderId: { userId: req.userId!, founderId: founder.id } },
  })
  if (!match) {
    await recalculateMatchesForUser(req.userId!)
    match = await prisma.match.findUnique({
      where: { userId_founderId: { userId: req.userId!, founderId: founder.id } },
    })
  }

  const [saved, outreach, drafts] = await Promise.all([
    prisma.savedFounder.findUnique({ where: { userId_founderId: { userId: req.userId!, founderId: founder.id } } }),
    prisma.outreach.findUnique({
      where: { userId_founderId: { userId: req.userId!, founderId: founder.id } },
      include: { activities: { orderBy: { createdAt: 'desc' } } },
    }),
    prisma.emailDraft.findMany({
      where: { userId: req.userId!, founderId: founder.id },
      orderBy: { updatedAt: 'desc' },
    }),
  ])

  res.json({
    founder,
    match,
    isSaved: Boolean(saved),
    outreach,
    drafts,
  })
})

app.post('/api/people/:id/save', auth, async (req: AuthedRequest, res, next) => {
  try {
    const founderId = String(req.params.id)
    const saved = await prisma.savedFounder.upsert({
      where: { userId_founderId: { userId: req.userId!, founderId } },
      update: {},
      create: { userId: req.userId!, founderId },
    })
    res.status(201).json(saved)
  } catch (error) {
    next(error)
  }
})

app.delete('/api/people/:id/save', auth, async (req: AuthedRequest, res, next) => {
  try {
    await prisma.savedFounder.deleteMany({
      where: { userId: req.userId!, founderId: String(req.params.id) },
    })
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

// ==================== STARTUPS ====================
app.get('/api/startups', async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1))
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 50)))
  const search = String(req.query.search || '').trim().toLowerCase()
  const industry = req.query.industry ? String(req.query.industry) : undefined
  const stage = req.query.stage ? String(req.query.stage) : undefined
  const location = req.query.location ? String(req.query.location).toLowerCase() : undefined

  const all = await prisma.startup.findMany({
    include: { founders: { include: { emails: true, sources: true } } },
    orderBy: { name: 'asc' },
  })

  const filtered = all.filter((s) => {
    if (industry && s.industry !== industry) return false
    if (stage && !(s.stage || '').toLowerCase().includes(stage.toLowerCase())) return false
    if (location && !(s.headquarters || '').toLowerCase().includes(location)) return false
    if (search) {
      const hay = `${s.name} ${s.description} ${s.industry} ${s.headquarters || ''} ${s.technologyFocus || ''}`.toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const items = filtered.slice((page - 1) * pageSize, page * pageSize)
  res.json({ items, total: filtered.length, page, pageSize })
})

app.get('/api/startups/:id', async (req, res) => {
  const startup = await prisma.startup.findUnique({
    where: { id: String(req.params.id) },
    include: { founders: { include: { emails: true, sources: true } } },
  })
  if (!startup) return res.status(404).json({ message: 'Startup not found' })
  res.json(startup)
})

// ==================== DRAFTS & BATCH GENERATION ====================
app.post('/api/drafts/batch', auth, async (req: AuthedRequest, res, next) => {
  try {
    const data = z
      .object({
        founderIds: z.array(z.string()).min(1).max(30),
        tone: z.enum(['Professional', 'Friendly', 'Technical', 'Direct']).optional(),
        additionalContext: z.string().optional(),
      })
      .parse(req.body)

    const profile = await prisma.userProfile.findUnique({ where: { userId: req.userId } })
    const createdDrafts = []

    for (const founderId of data.founderIds) {
      const [founder, match] = await Promise.all([
        prisma.founder.findUnique({ where: { id: founderId }, include: { startup: true } }),
        prisma.match.findUnique({ where: { userId_founderId: { userId: req.userId!, founderId } } }),
      ])
      if (!founder) continue

      const generated = await generatePersonalizedEmail({
        profile: profile || {},
        founder,
        match,
        tone: (data.tone as EmailTone) || 'Professional',
        additionalContext: data.additionalContext,
      })

      const draft = await prisma.emailDraft.create({
        data: {
          userId: req.userId!,
          founderId,
          subject: generated.subject,
          body: generated.body,
          tone: data.tone || 'Professional',
          status: 'Ready for review',
          generationStatus: 'Completed',
          factsUsedJson: JSON.stringify(generated.factsUsed),
          additionalContext: data.additionalContext || null,
        },
        include: { founder: { include: { startup: true, emails: true } } },
      })

      await prisma.outreach.upsert({
        where: { userId_founderId: { userId: req.userId!, founderId } },
        update: { draftId: draft.id, status: 'Draft ready' },
        create: {
          userId: req.userId!,
          founderId,
          draftId: draft.id,
          status: 'Draft ready',
          activities: {
            create: {
              action: 'Draft generated',
              details: `Generated ${data.tone || 'Professional'} draft using ${generated.provider}.`,
            },
          },
        },
      })

      createdDrafts.push(draft)
    }

    res.status(201).json({ drafts: createdDrafts, count: createdDrafts.length })
  } catch (error) {
    next(error)
  }
})

app.post('/api/drafts/generate', auth, async (req: AuthedRequest, res, next) => {
  try {
    const data = z
      .object({
        founderId: z.string(),
        tone: z.enum(['Professional', 'Friendly', 'Technical', 'Direct']).optional(),
        additionalContext: z.string().optional(),
      })
      .parse(req.body)

    const [profile, founder, match] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: req.userId } }),
      prisma.founder.findUnique({ where: { id: data.founderId }, include: { startup: true } }),
      prisma.match.findUnique({ where: { userId_founderId: { userId: req.userId!, founderId: data.founderId } } }),
    ])
    if (!founder) return res.status(404).json({ message: 'Founder not found' })

    const generated = await generatePersonalizedEmail({
      profile: profile || {},
      founder,
      match,
      tone: (data.tone as EmailTone) || 'Professional',
      additionalContext: data.additionalContext,
    })

    const draft = await prisma.emailDraft.create({
      data: {
        userId: req.userId!,
        founderId: founder.id,
        subject: generated.subject,
        body: generated.body,
        tone: data.tone || 'Professional',
        status: 'Ready for review',
        generationStatus: 'Completed',
        factsUsedJson: JSON.stringify(generated.factsUsed),
        additionalContext: data.additionalContext || null,
      },
      include: { founder: { include: { startup: true, emails: true } } },
    })

    await prisma.outreach.upsert({
      where: { userId_founderId: { userId: req.userId!, founderId: founder.id } },
      update: { draftId: draft.id, status: 'Draft ready' },
      create: {
        userId: req.userId!,
        founderId: founder.id,
        draftId: draft.id,
        status: 'Draft ready',
        activities: {
          create: {
            action: 'Draft generated',
            details: `Generated ${data.tone || 'Professional'} draft.`,
          },
        },
      },
    })

    res.status(201).json(draft)
  } catch (error) {
    next(error)
  }
})

app.get('/api/drafts', auth, async (req: AuthedRequest, res) => {
  const drafts = await prisma.emailDraft.findMany({
    where: { userId: req.userId },
    include: { founder: { include: { startup: true, emails: true } } },
    orderBy: { updatedAt: 'desc' },
  })
  const matches = await prisma.match.findMany({ where: { userId: req.userId } })
  const matchMap = new Map(matches.map((m) => [m.founderId, m]))
  res.json(
    drafts.map((d) => ({
      ...d,
      match: matchMap.get(d.founderId) || null,
    }))
  )
})

app.get('/api/drafts/:id', auth, async (req: AuthedRequest, res) => {
  const draft = await prisma.emailDraft.findFirst({
    where: { id: String(req.params.id), userId: req.userId },
    include: { founder: { include: { startup: true, emails: true } } },
  })
  if (!draft) return res.status(404).json({ message: 'Draft not found' })
  res.json(draft)
})

app.put('/api/drafts/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    const existing = await prisma.emailDraft.findFirst({ where: { id: String(req.params.id), userId: req.userId } })
    if (!existing) return res.status(404).json({ message: 'Draft not found' })

    const updated = await prisma.emailDraft.update({
      where: { id: existing.id },
      data: {
        subject: req.body.subject ?? existing.subject,
        body: req.body.body ?? existing.body,
        tone: req.body.tone ?? existing.tone,
        status: req.body.status ?? existing.status,
      },
      include: { founder: { include: { startup: true, emails: true } } },
    })
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

app.post('/api/drafts/:id/regenerate', auth, async (req: AuthedRequest, res, next) => {
  try {
    const existing = await prisma.emailDraft.findFirst({
      where: { id: String(req.params.id), userId: req.userId },
      include: { founder: { include: { startup: true } } },
    })
    if (!existing) return res.status(404).json({ message: 'Draft not found' })

    const [profile, match] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: req.userId } }),
      prisma.match.findUnique({ where: { userId_founderId: { userId: req.userId!, founderId: existing.founderId } } }),
    ])

    const tone = (req.body.tone as EmailTone) || (existing.tone as EmailTone) || 'Professional'
    const additionalContext = req.body.additionalContext ?? existing.additionalContext ?? undefined

    const generated = await generatePersonalizedEmail({
      profile: profile || {},
      founder: existing.founder,
      match,
      tone,
      additionalContext,
    })

    const updated = await prisma.emailDraft.update({
      where: { id: existing.id },
      data: {
        subject: generated.subject,
        body: generated.body,
        tone,
        factsUsedJson: JSON.stringify(generated.factsUsed),
        additionalContext: additionalContext || null,
        status: 'Ready for review',
      },
      include: { founder: { include: { startup: true, emails: true } } },
    })
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

app.delete('/api/drafts/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    const deleted = await prisma.emailDraft.deleteMany({
      where: { id: String(req.params.id), userId: req.userId },
    })
    if (deleted.count === 0) return res.status(404).json({ message: 'Draft not found' })
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

app.post('/api/drafts/:id/test-send', auth, async (req: AuthedRequest, res, next) => {
  try {
    const [user, draft] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.userId } }),
      prisma.emailDraft.findFirst({
        where: { id: String(req.params.id), userId: req.userId },
        include: { founder: { include: { startup: true } } },
      }),
    ])
    if (!user || !draft) return res.status(404).json({ message: 'User or draft not found' })

    const result = await sendSafeTestEmail({
      userId: user.id,
      userEmail: user.email,
      draftId: draft.id,
      requestedRecipient: req.body?.recipientEmail,
      subject: draft.subject,
      body: draft.body,
    })

    await prisma.emailDraft.update({
      where: { id: draft.id },
      data: { status: result.simulated ? 'Test sent (simulated)' : 'Test sent' },
    })

    await prisma.outreach.upsert({
      where: { userId_founderId: { userId: user.id, founderId: draft.founderId } },
      update: {
        status: 'Test sent',
        lastContactedAt: new Date(),
        followUpDate: new Date(Date.now() + 7 * 86400000),
        activities: {
          create: {
            action: result.simulated ? 'Test send (simulated)' : 'Test send (SMTP)',
            details: result.message,
            isSimulated: result.simulated,
          },
        },
      },
      create: {
        userId: user.id,
        founderId: draft.founderId,
        draftId: draft.id,
        status: 'Test sent',
        lastContactedAt: new Date(),
        followUpDate: new Date(Date.now() + 7 * 86400000),
        activities: {
          create: {
            action: result.simulated ? 'Test send (simulated)' : 'Test send (SMTP)',
            details: result.message,
            isSimulated: result.simulated,
          },
        },
      },
    })

    res.json(result)
  } catch (error) {
    next(error)
  }
})

app.get('/api/test-email-logs', auth, async (req: AuthedRequest, res) => {
  const logs = await prisma.testEmailLog.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })
  res.json(logs)
})

// ==================== OUTREACH PIPELINE ====================
app.get('/api/outreach', auth, async (req: AuthedRequest, res) => {
  const rows = await prisma.outreach.findMany({
    where: { userId: req.userId },
    include: {
      founder: { include: { startup: true, emails: true } },
      activities: { orderBy: { createdAt: 'desc' } },
      followUps: { orderBy: { cadenceDay: 'asc' } },
    },
    orderBy: { updatedAt: 'desc' },
  })
  res.json(rows)
})

app.post('/api/outreach', auth, async (req: AuthedRequest, res, next) => {
  try {
    const data = z
      .object({
        founderId: z.string(),
        status: z.string().optional(),
        notes: z.string().optional(),
        followUpDate: z.string().optional().nullable(),
      })
      .parse(req.body)

    const outreach = await prisma.outreach.upsert({
      where: { userId_founderId: { userId: req.userId!, founderId: data.founderId } },
      update: {
        status: data.status || 'Not contacted',
        notes: data.notes,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      },
      create: {
        userId: req.userId!,
        founderId: data.founderId,
        status: data.status || 'Not contacted',
        notes: data.notes,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
        activities: {
          create: {
            action: 'Pipeline record created',
            details: `Initial status: ${data.status || 'Not contacted'}`,
          },
        },
      },
      include: {
        founder: { include: { startup: true } },
        activities: { orderBy: { createdAt: 'desc' } },
      },
    })
    res.status(201).json(outreach)
  } catch (error) {
    next(error)
  }
})

app.put('/api/outreach/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    const existing = await prisma.outreach.findFirst({ where: { id: String(req.params.id), userId: req.userId } })
    if (!existing) return res.status(404).json({ message: 'Outreach record not found' })

    const nextStatus = req.body.status ?? existing.status
    const updated = await prisma.outreach.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        notes: req.body.notes !== undefined ? req.body.notes : existing.notes,
        followUpDate:
          req.body.followUpDate !== undefined
            ? req.body.followUpDate
              ? new Date(req.body.followUpDate)
              : null
            : existing.followUpDate,
      },
      include: {
        founder: { include: { startup: true } },
        activities: { orderBy: { createdAt: 'desc' } },
      },
    })

    if (req.body.status && req.body.status !== existing.status) {
      await prisma.outreachActivity.create({
        data: {
          outreachId: updated.id,
          action: 'Status updated',
          details: `${existing.status} → ${nextStatus}`,
        },
      })
      if (['Replied', 'Completed', 'Archived'].includes(nextStatus)) {
        await prisma.followUp.updateMany({
          where: { outreachId: updated.id, status: 'Pending' },
          data: { status: 'Stopped' },
        })
      }
    }

    if (req.body.notes !== undefined && req.body.notes !== existing.notes && req.body.notes) {
      await prisma.outreachActivity.create({
        data: {
          outreachId: updated.id,
          action: 'Note added',
          details: req.body.notes.slice(0, 140),
        },
      })
    }

    const refreshed = await prisma.outreach.findUnique({
      where: { id: updated.id },
      include: {
        founder: { include: { startup: true } },
        activities: { orderBy: { createdAt: 'desc' } },
      },
    })

    res.json(refreshed)
  } catch (error) {
    next(error)
  }
})

app.get('/api/outreach/analytics', auth, async (req: AuthedRequest, res) => {
  const [matches, saved, drafts, outreach, testLogs, meetings] = await Promise.all([
    prisma.match.count({ where: { userId: req.userId } }),
    prisma.savedFounder.count({ where: { userId: req.userId } }),
    prisma.emailDraft.count({ where: { userId: req.userId } }),
    prisma.outreach.findMany({ where: { userId: req.userId } }),
    prisma.testEmailLog.count({ where: { userId: req.userId } }),
    prisma.meeting.count({ where: { userId: req.userId } }),
  ])
  res.json({
    matchedFounders: matches,
    savedFounders: saved,
    draftEmails: drafts,
    testEmailsSent: testLogs,
    replied: outreach.filter((o) => o.status === 'Replied').length,
    meetings,
  })
})

// ==================== FOLLOW-UPS ====================
app.get('/api/followups', auth, async (req: AuthedRequest, res) => {
  const rows = await prisma.followUp.findMany({
    where: { userId: req.userId },
    include: { founder: { include: { startup: true } }, outreach: true },
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
  })
  res.json(rows)
})

app.post('/api/followups/generate', auth, async (req: AuthedRequest, res, next) => {
  try {
    const created = await generateFollowUpsForUser(req.userId!)
    res.json({ created: created.length, items: created })
  } catch (error) {
    next(error)
  }
})

app.put('/api/followups/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    const existing = await prisma.followUp.findFirst({ where: { id: String(req.params.id), userId: req.userId } })
    if (!existing) return res.status(404).json({ message: 'Follow-up not found' })
    const updated = await prisma.followUp.update({
      where: { id: existing.id },
      data: {
        suggestedSubject: req.body.suggestedSubject ?? existing.suggestedSubject,
        suggestedBody: req.body.suggestedBody ?? existing.suggestedBody,
        status: req.body.status ?? existing.status,
      },
    })
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

// ==================== MEETINGS ====================
app.get('/api/meetings', auth, async (req: AuthedRequest, res) => {
  const meetings = await prisma.meeting.findMany({
    where: { userId: req.userId },
    include: { founder: { include: { startup: true } } },
    orderBy: { scheduledAt: 'asc' },
  })
  res.json(meetings)
})

app.post('/api/meetings', auth, async (req: AuthedRequest, res, next) => {
  try {
    const data = z
      .object({
        founderId: z.string(),
        title: z.string().min(2),
        scheduledAt: z.string(),
        status: z.string().optional(),
        preparationNotes: z.string().optional(),
        meetingNotes: z.string().optional(),
        followUpNotes: z.string().optional(),
      })
      .parse(req.body)

    const meeting = await prisma.meeting.create({
      data: {
        userId: req.userId!,
        founderId: data.founderId,
        title: data.title,
        scheduledAt: new Date(data.scheduledAt),
        status: data.status || 'Scheduled',
        preparationNotes: data.preparationNotes || '',
        meetingNotes: data.meetingNotes || '',
        followUpNotes: data.followUpNotes || '',
      },
      include: { founder: { include: { startup: true } } },
    })

    await prisma.outreach.upsert({
      where: { userId_founderId: { userId: req.userId!, founderId: data.founderId } },
      update: {
        status: 'Meeting scheduled',
        activities: {
          create: {
            action: 'Meeting scheduled',
            details: `${data.title} (${new Date(data.scheduledAt).toLocaleDateString()})`,
          },
        },
      },
      create: {
        userId: req.userId!,
        founderId: data.founderId,
        status: 'Meeting scheduled',
        activities: {
          create: {
            action: 'Meeting scheduled',
            details: `${data.title} (${new Date(data.scheduledAt).toLocaleDateString()})`,
          },
        },
      },
    })

    res.status(201).json(meeting)
  } catch (error) {
    next(error)
  }
})

app.put('/api/meetings/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    const existing = await prisma.meeting.findFirst({ where: { id: String(req.params.id), userId: req.userId } })
    if (!existing) return res.status(404).json({ message: 'Meeting not found' })
    const updated = await prisma.meeting.update({
      where: { id: existing.id },
      data: {
        title: req.body.title ?? existing.title,
        scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : existing.scheduledAt,
        status: req.body.status ?? existing.status,
        preparationNotes: req.body.preparationNotes ?? existing.preparationNotes,
        meetingNotes: req.body.meetingNotes ?? existing.meetingNotes,
        followUpNotes: req.body.followUpNotes ?? existing.followUpNotes,
      },
      include: { founder: { include: { startup: true } } },
    })
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

app.delete('/api/meetings/:id', auth, async (req: AuthedRequest, res, next) => {
  try {
    await prisma.meeting.deleteMany({ where: { id: String(req.params.id), userId: req.userId } })
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

// ==================== ACCOUNT STATUS ====================
app.get('/api/account/status', auth, async (req: AuthedRequest, res) => {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434'
  let ollamaAvailable = false
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 800)
    const r = await fetch(`${ollamaUrl}/api/tags`, { signal: controller.signal })
    clearTimeout(timer)
    ollamaAvailable = r.ok
  } catch {
    ollamaAvailable = false
  }
  res.json({
    emailMode: process.env.EMAIL_MODE === 'SMTP' && process.env.SMTP_HOST ? 'SMTP' : 'DEMO',
    smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
    ollamaUrl,
    ollamaModel: process.env.OLLAMA_MODEL || 'llama3.2',
    ollamaAvailable,
  })
})

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.status || (err instanceof z.ZodError ? 400 : 500)
  const message =
    err instanceof z.ZodError
      ? err.issues.map((issue) => issue.message).join(', ')
      : err.message || 'Unexpected server error'
  if (status === 500) console.error(err)
  res.status(status).json({ message })
})

async function startServer() {
  await initRedis()
  initEmailQueue()
  app.listen(port, () => console.log(`FounderReach API listening on http://localhost:${port}`))
}

startServer().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
