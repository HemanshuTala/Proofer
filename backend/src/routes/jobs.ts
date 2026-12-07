import { Router } from 'express'
import { z } from 'zod'
import { auth, AuthedRequest } from '../middleware/auth'
import { enqueueBatchDraftJob, getJobStatus, getQueueMetrics } from '../queues/emailQueue'
import { EmailTone } from '../services/emailGenerator'

export const jobsRouter = Router()

jobsRouter.post('/jobs/drafts-batch', auth, async (req: AuthedRequest, res, next) => {
  try {
    const data = z
      .object({
        founderIds: z.array(z.string()).min(1).max(30),
        tone: z.enum(['Professional', 'Friendly', 'Technical', 'Direct']).optional(),
        additionalContext: z.string().optional(),
      })
      .parse(req.body)

    const queued = await enqueueBatchDraftJob({
      userId: req.userId!,
      founderIds: data.founderIds,
      tone: (data.tone as EmailTone) || 'Professional',
      additionalContext: data.additionalContext,
    })

    res.status(202).json(queued)
  } catch (error) {
    next(error)
  }
})

jobsRouter.get('/jobs/:jobId', auth, (req: AuthedRequest, res) => {
  const job = getJobStatus(String(req.params.jobId), req.userId!)
  if (!job) return res.status(404).json({ message: 'Job not found' })
  res.json(job)
})

jobsRouter.get('/queues/status', auth, async (_req, res, next) => {
  try {
    const metrics = await getQueueMetrics()
    res.json(metrics)
  } catch (error) {
    next(error)
  }
})
