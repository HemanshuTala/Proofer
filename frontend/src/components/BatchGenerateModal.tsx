import { useEffect, useRef, useState } from 'react'
import { Sparkles, Check, X, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { apiFetch } from '../lib/api'
import { Founder } from '../types'
import { Avatar, AvatarFallback, Button, Dialog, DialogContent, Progress, inputClass } from './ui'
import { GeneratingGridPulse, PageFade } from './MotionPrimitives'

type Tone = 'Professional' | 'Friendly' | 'Technical' | 'Direct'
const TONES: Tone[] = ['Professional', 'Friendly', 'Technical', 'Direct']

export function BatchGenerateModal({
  founderIds,
  founders,
  onClose,
  onComplete,
}: {
  founderIds: string[]
  founders: Founder[]
  onClose: () => void
  onComplete: () => void
}) {
  const [tone, setTone] = useState<Tone>('Professional')
  const [context, setContext] = useState('')
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState(12)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const cancelledRef = useRef(false)

  useEffect(() => {
    if (!generating || done) return
    const timer = setInterval(() => {
      setProgress((p) => (p < 90 ? Math.min(92, p + Math.max(2, (92 - p) * 0.14)) : p))
    }, 350)
    return () => clearInterval(timer)
  }, [generating, done])

  async function handleGenerate() {
    cancelledRef.current = false
    setGenerating(true)
    setProgress(8)
    setError('')
    try {
      const queued = await apiFetch<{ jobId: string; status: string; queueBackend: string }>(
        '/api/jobs/drafts-batch',
        {
          method: 'POST',
          body: JSON.stringify({
            founderIds,
            tone,
            additionalContext: context.trim() || undefined,
          }),
        }
      )

      // Poll job progress from BullMQ / queue backend
      while (!cancelledRef.current) {
        await new Promise((r) => setTimeout(r, 450))
        if (cancelledRef.current) return
        const job = await apiFetch<{
          status: 'queued' | 'processing' | 'completed' | 'failed'
          progress: number
          completed: number
          total: number
          error?: string
        }>(`/api/jobs/${queued.jobId}`)

        setProgress(Math.max(10, job.progress || 10))
        if (job.status === 'completed') {
          setProgress(100)
          setDone(true)
          toast.success(
            `Generated ${job.completed} personalized ${job.completed === 1 ? 'email' : 'emails'} via ${queued.queueBackend} queue`
          )
          setTimeout(() => onComplete(), 800)
          return
        }
        if (job.status === 'failed') {
          throw new Error(job.error || 'Queued generation failed')
        }
      }
    } catch (e: any) {
      if (cancelledRef.current) return
      setError(e.message || 'Generation failed')
      setGenerating(false)
    }
  }

  function handleCancelGeneration() {
    cancelledRef.current = true
    setGenerating(false)
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !generating && onClose()}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        {generating || done ? (
          /* Screenshot 2: Clean centered "Your emails are generating" card */
          <PageFade className="p-8">
            <h2 className="text-[18px] font-semibold text-[#111827] tracking-tight">
              {done ? 'Your emails are ready' : 'Your emails are generating'}
            </h2>
            <p className="text-[13px] text-[#6B7280] mt-1.5">
              {done
                ? 'All drafts have been personalized and saved for your review.'
                : "This can take some time. We'll notify you when they're ready for review."}
            </p>

            <div className="mt-7 mb-6">
              <div className="flex items-center justify-end gap-2 mb-2.5 text-xs font-medium text-[#374151]">
                {done ? (
                  <>
                    <Check size={14} className="text-[#0044FF]" />
                    <span>Ready</span>
                  </>
                ) : (
                  <>
                    <GeneratingGridPulse />
                    <span>Generating..</span>
                  </>
                )}
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="secondary" size="sm" onClick={onClose} className="bg-[#F3F4F6] border-0 hover:bg-[#E5E7EB]">
                Back to People
              </Button>
              {!done && (
                <Button variant="secondary" size="sm" onClick={handleCancelGeneration} className="bg-[#F3F4F6] border-0 hover:bg-[#E5E7EB]">
                  Cancel generation
                </Button>
              )}
            </div>
          </PageFade>
        ) : (
          <>
            <div className="flex items-start justify-between px-5 py-4 border-b border-[#E5E7EB]">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#EFF4FF] text-[#0044FF] flex items-center justify-center">
                    <Sparkles size={13} />
                  </div>
                  <h2 className="text-sm font-semibold text-[#111827]">Generate emails</h2>
                </div>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {founderIds.length} {founderIds.length === 1 ? 'recipient' : 'recipients'} selected · Powered by Groq AI
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close email generation"
                className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6]"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Recipients preview */}
              <div className="max-h-28 overflow-y-auto space-y-2 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                {founders.slice(0, 6).map((f) => (
                  <div key={f.id} className="flex items-center gap-2.5 text-xs">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[9px]">{f.name?.[0] || 'F'}</AvatarFallback>
                    </Avatar>
                    <span className="text-[#111827] font-medium">{f.name}</span>
                    <span className="text-[#9CA3AF] truncate">· {f.startup?.name}</span>
                  </div>
                ))}
                {founders.length > 6 && (
                  <p className="text-[11px] text-[#6B7280] pl-7">+{founders.length - 6} more recipients</p>
                )}
              </div>

              {/* Tone */}
              <div>
                <label className="block text-[11px] font-medium text-[#374151] mb-1.5">Tone</label>
                <div className="flex gap-1.5 flex-wrap">
                  {TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        tone === t
                          ? 'bg-[#EFF4FF] border-[#0044FF] text-[#0044FF] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Context */}
              <div>
                <label className="block text-[11px] font-medium text-[#374151] mb-1.5">
                  Additional context <span className="text-[#9CA3AF] font-normal">(optional)</span>
                </label>
                <textarea
                  className={inputClass}
                  rows={3}
                  placeholder="e.g. Looking for a summer internship in backend engineering…"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                  <AlertCircle size={13} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
                <Button variant="secondary" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleGenerate}>
                  <Sparkles size={13} />
                  Generate {founderIds.length} {founderIds.length === 1 ? 'email' : 'emails'}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
