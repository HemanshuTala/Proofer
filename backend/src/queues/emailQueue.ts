import { Job, Queue, Worker } from 'bullmq'
import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma'
import { getRedisClient, isRedisConnected } from '../lib/redis'
import { EmailTone, generatePersonalizedEmail } from '../services/emailGenerator'

export type BatchDraftJobPayload = {
  userId: string
  founderIds: string[]
  tone: EmailTone
  additionalContext?: string
}

export type JobRecord = {
  id: string
  type: 'email-batch-generation'
  userId: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  progress: number
  total: number
  completed: number
  draftIds: string[]
  provider?: string
  error?: string
  createdAt: string
  updatedAt: string
}

const jobStore = new Map<string, JobRecord>()
let bullQueue: Queue<BatchDraftJobPayload> | null = null
let bullWorker: Worker<BatchDraftJobPayload> | null = null

async function processBatchDraftJob(
  jobId: string,
  payload: BatchDraftJobPayload,
  onProgress?: (pct: number) => Promise<void>
) {
  const existing = jobStore.get(jobId)
  if (existing) {
    existing.status = 'processing'
    existing.updatedAt = new Date().toISOString()
  }

  const profile = await prisma.userProfile.findUnique({ where: { userId: payload.userId } })
  const total = payload.founderIds.length
  const draftIds: string[] = []
  let lastProvider = 'groq'

  for (let i = 0; i < total; i++) {
    const founderId = payload.founderIds[i]
    const [founder, match] = await Promise.all([
      prisma.founder.findUnique({ where: { id: founderId }, include: { startup: true } }),
      prisma.match.findUnique({ where: { userId_founderId: { userId: payload.userId, founderId } } }),
    ])
    if (!founder) continue

    const generated = await generatePersonalizedEmail({
      profile: profile || {},
      founder,
      match,
      tone: payload.tone || 'Professional',
      additionalContext: payload.additionalContext,
    })
    lastProvider = generated.provider

    const draft = await prisma.emailDraft.create({
      data: {
        userId: payload.userId,
        founderId,
        subject: generated.subject,
        body: generated.body,
        tone: payload.tone || 'Professional',
        status: 'Ready for review',
        generationStatus: 'Completed',
        factsUsedJson: JSON.stringify(generated.factsUsed),
        additionalContext: payload.additionalContext || null,
      },
    })

    await prisma.outreach.upsert({
      where: { userId_founderId: { userId: payload.userId, founderId } },
      update: { draftId: draft.id, status: 'Draft ready' },
      create: {
        userId: payload.userId,
        founderId,
        draftId: draft.id,
        status: 'Draft ready',
        activities: {
          create: {
            action: 'Draft generated',
            details: `Queued ${payload.tone} draft generated via ${generated.provider}.`,
          },
        },
      },
    })

    draftIds.push(draft.id)
    const pct = Math.round(((i + 1) / Math.max(1, total)) * 100)
    if (existing) {
      existing.completed = i + 1
      existing.progress = pct
      existing.draftIds = draftIds
      existing.provider = lastProvider
      existing.updatedAt = new Date().toISOString()
    }
    if (onProgress) await onProgress(pct)
  }

  if (existing) {
    existing.status = 'completed'
    existing.progress = 100
    existing.updatedAt = new Date().toISOString()
  }

  return { draftIds, count: draftIds.length, provider: lastProvider }
}

export function initEmailQueue() {
  const redis = getRedisClient()
  if (!redis) return

  bullQueue = new Queue<BatchDraftJobPayload>('email-batch-generation', {
    connection: redis as any,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 50 },
    },
  })

  bullWorker = new Worker<BatchDraftJobPayload>(
    'email-batch-generation',
    async (job: Job<BatchDraftJobPayload>) => {
      return processBatchDraftJob(String(job.id), job.data, (pct) => job.updateProgress(pct))
    },
    { connection: redis as any, concurrency: 3 }
  )

  bullWorker.on('failed', (job, err) => {
    if (!job) return
    const rec = jobStore.get(String(job.id))
    if (rec) {
      rec.status = 'failed'
      rec.error = err.message
      rec.updatedAt = new Date().toISOString()
    }
  })

  console.log('BullMQ email-batch-generation worker initialized')
}

export async function enqueueBatchDraftJob(payload: BatchDraftJobPayload) {
  const id = randomUUID()
  const now = new Date().toISOString()
  const record: JobRecord = {
    id,
    type: 'email-batch-generation',
    userId: payload.userId,
    status: 'queued',
    progress: 0,
    total: payload.founderIds.length,
    completed: 0,
    draftIds: [],
    createdAt: now,
    updatedAt: now,
  }
  jobStore.set(id, record)

  if (bullQueue && isRedisConnected()) {
    await bullQueue.add('generate-batch', payload, { jobId: id })
    return { jobId: id, status: 'queued' as const, queueBackend: 'bullmq' as const }
  }

  // In-process async queue fallback when Redis is not running locally
  setImmediate(async () => {
    try {
      await processBatchDraftJob(id, payload)
    } catch (err: any) {
      const rec = jobStore.get(id)
      if (rec) {
        rec.status = 'failed'
        rec.error = err?.message || 'Batch job failed'
        rec.updatedAt = new Date().toISOString()
      }
    }
  })

  return { jobId: id, status: 'queued' as const, queueBackend: 'in-memory' as const }
}

export function getJobStatus(jobId: string, userId: string): JobRecord | null {
  const rec = jobStore.get(jobId)
  if (!rec || rec.userId !== userId) return null
  return rec
}

export async function getQueueMetrics() {
  const all = Array.from(jobStore.values())
  if (bullQueue && isRedisConnected()) {
    const counts = await bullQueue.getJobCounts('waiting', 'active', 'completed', 'failed')
    return {
      backend: 'bullmq',
      redisConnected: true,
      ...counts,
    }
  }
  return {
    backend: 'in-memory',
    redisConnected: false,
    waiting: all.filter((j) => j.status === 'queued').length,
    active: all.filter((j) => j.status === 'processing').length,
    completed: all.filter((j) => j.status === 'completed').length,
    failed: all.filter((j) => j.status === 'failed').length,
  }
}
