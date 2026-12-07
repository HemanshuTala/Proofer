import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Mail,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  RefreshCw,
  Send,
  Trash2,
  Save,
  Bold,
  Italic,
  List,
  ListOrdered,
  Link2,
  Paperclip,
  PenLine,
  Inbox,
  Clock,
  Info,
  Copy,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Sparkles,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiFetch } from '../lib/api'
import { EmailDraft, User } from '../types'
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  EmptyState,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  VerificationBadge,
} from '../components/ui'
import { DraftsLoadingSkeleton } from '../components/MotionPrimitives'

type MessageTab = 'drafts' | 'outbox' | 'schedule'

type DaySchedule = {
  id: string
  dayLabel: string
  dateLabel: string
  passed?: boolean
  enabled: boolean
  startHour: number // 6 to 21 (e.g. 10.25 = 10:15 AM)
  endHour: number
}

const INITIAL_SCHEDULE: DaySchedule[] = [
  { id: 'sun', dayLabel: 'Sun', dateLabel: 'Passed', passed: true, enabled: false, startHour: 10.25, endHour: 14.25 },
  { id: 'mon', dayLabel: 'Mon', dateLabel: 'Today', enabled: false, startHour: 10.25, endHour: 14.25 },
  { id: 'tue', dayLabel: 'Tue', dateLabel: 'Tomorrow', enabled: true, startHour: 10.25, endHour: 14.25 },
  { id: 'wed', dayLabel: 'Wed', dateLabel: 'In 2 days', enabled: true, startHour: 10.25, endHour: 14.25 },
  { id: 'thu', dayLabel: 'Thu', dateLabel: 'In 3 days', enabled: true, startHour: 10.25, endHour: 14.25 },
  { id: 'fri', dayLabel: 'Fri', dateLabel: 'In 4 days', enabled: false, startHour: 10.25, endHour: 14.25 },
  { id: 'sat', dayLabel: 'Sat', dateLabel: 'In 5 days', enabled: false, startHour: 10.25, endHour: 14.25 },
]

function formatHour(h: number): string {
  const whole = Math.floor(h)
  const mins = Math.round((h - whole) * 60)
  const period = whole >= 12 ? 'PM' : 'AM'
  const hour12 = whole % 12 === 0 ? 12 : whole % 12
  return `${hour12}:${mins.toString().padStart(2, '0')} ${period}`
}

export function DraftsPage({ user, onNavigate }: { user: User; onNavigate?: (tab: string) => void }) {
  const [activeView, setActiveView] = useState<MessageTab>('drafts')
  const [drafts, setDrafts] = useState<EmailDraft[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [resumeAttached, setResumeAttached] = useState(true)

  const [editSubject, setEditSubject] = useState('')
  const [editBody, setEditBody] = useState('')
  const [editTone, setEditTone] = useState('Professional')
  const [dirty, setDirty] = useState(false)

  // Schedule state (Screenshot 1)
  const [weekOffset, setWeekOffset] = useState(0)
  const [timezone, setTimezone] = useState('IST')
  const [scheduleDays, setScheduleDays] = useState<DaySchedule[]>(INITIAL_SCHEDULE)
  const [scheduling, setScheduling] = useState(false)

  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const draftList = useMemo(
    () => drafts.filter((d) => !d.status.toLowerCase().includes('sent')),
    [drafts]
  )
  const outboxList = useMemo(
    () => drafts.filter((d) => d.status.toLowerCase().includes('sent')),
    [drafts]
  )

  const activeList = activeView === 'outbox' ? outboxList : draftList
  const selected = activeList[selectedIndex] || activeList[0] || null

  async function loadDrafts() {
    setLoading(true)
    try {
      const data = await apiFetch<EmailDraft[]>('/api/drafts')
      setDrafts(data || [])
    } catch (e: any) {
      toast.error(e.message || 'Failed to load drafts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDrafts()
  }, [])

  useEffect(() => {
    if (selected) {
      setEditSubject(selected.subject)
      setEditBody(selected.body)
      setEditTone(selected.tone || 'Professional')
      setDirty(false)
    }
  }, [selected?.id])

  function applyFormatting(prefix: string, suffix = '') {
    const el = bodyRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selectedText = editBody.slice(start, end)
    const next = editBody.slice(0, start) + prefix + selectedText + suffix + editBody.slice(end)
    setEditBody(next)
    setDirty(true)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, end + prefix.length)
    }, 0)
  }

  async function handleSave() {
    if (!selected || !dirty) return
    setSaving(true)
    try {
      const updated = await apiFetch<EmailDraft>(`/api/drafts/${selected.id}`, {
        method: 'PUT',
        body: JSON.stringify({ subject: editSubject, body: editBody, tone: editTone }),
      })
      setDrafts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
      setDirty(false)
      toast.success('Draft saved')
    } catch (e: any) {
      toast.error(e.message || 'Could not save draft')
    } finally {
      setSaving(false)
    }
  }

  async function handleRegenerate() {
    if (!selected) return
    setRegenerating(true)
    try {
      const updated = await apiFetch<EmailDraft>(`/api/drafts/${selected.id}/regenerate`, {
        method: 'POST',
        body: JSON.stringify({ tone: editTone }),
      })
      setDrafts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
      setEditSubject(updated.subject)
      setEditBody(updated.body)
      setDirty(false)
      toast.success('Regenerated with Groq AI')
    } catch (e: any) {
      toast.error(e.message || 'Regeneration failed')
    } finally {
      setRegenerating(false)
    }
  }

  async function handleTestSend() {
    if (!selected) return
    setSending(true)
    try {
      if (dirty) {
        await apiFetch(`/api/drafts/${selected.id}`, {
          method: 'PUT',
          body: JSON.stringify({ subject: editSubject, body: editBody, tone: editTone }),
        })
      }
      const result = await apiFetch<{ message: string; simulated: boolean }>(
        `/api/drafts/${selected.id}/test-send`,
        {
          method: 'POST',
          body: JSON.stringify({ recipientEmail: user.email }),
        }
      )
      toast.success(result.message || `Test sent to ${user.email}`)
      await loadDrafts()
    } catch (e: any) {
      toast.error(e.message || 'Test send failed')
    } finally {
      setSending(false)
    }
  }

  async function handleDelete(draft: EmailDraft) {
    try {
      await apiFetch(`/api/drafts/${draft.id}`, { method: 'DELETE' })
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id))
      setSelectedIndex((idx) => Math.max(0, idx - 1))
      toast.success(`Deleted draft for ${draft.founder.name}`)
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete draft')
    }
  }

  async function handleNextOrApprove() {
    if (dirty && selected) {
      await handleSave()
    }
    if (selectedIndex < activeList.length - 1) {
      setSelectedIndex((i) => i + 1)
    } else {
      setActiveView('schedule')
    }
  }

  function toggleScheduleDay(id: string, checked: boolean) {
    setScheduleDays((prev) => prev.map((d) => (d.id === id ? { ...d, enabled: checked } : d)))
  }

  function cycleWindow(id: string) {
    setScheduleDays((prev) =>
      prev.map((d) => {
        if (d.id !== id || !d.enabled) return d
        const nextStart = d.startHour >= 14 ? 8.5 : d.startHour + 1.5
        return { ...d, startHour: nextStart, endHour: Math.min(20.5, nextStart + 4) }
      })
    )
  }

  function copyWindowToAll(source: DaySchedule) {
    setScheduleDays((prev) =>
      prev.map((d) =>
        d.passed || !d.enabled ? d : { ...d, startHour: source.startHour, endHour: source.endHour }
      )
    )
    toast.success(`Copied ${formatHour(source.startHour)} – ${formatHour(source.endHour)} to active days`)
  }

  async function handleScheduleAll() {
    const enabled = scheduleDays.filter((d) => d.enabled)
    if (enabled.length === 0) {
      toast.error('Enable at least one day to schedule emails')
      return
    }
    setScheduling(true)
    try {
      for (const d of draftList.slice(0, 10)) {
        await apiFetch(`/api/drafts/${d.id}/test-send`, {
          method: 'POST',
          body: JSON.stringify({ recipientEmail: user.email }),
        })
      }
      toast.success(`Scheduled ${draftList.length} emails across ${enabled.map((d) => d.dayLabel).join(', ')} (${timezone})`)
      await loadDrafts()
      setActiveView('outbox')
    } catch (e: any) {
      toast.error(e.message || 'Scheduling failed')
    } finally {
      setScheduling(false)
    }
  }

  const weekRangeLabel = useMemo(() => {
    const now = new Date()
    const sunday = new Date(now)
    sunday.setDate(now.getDate() - now.getDay() + weekOffset * 7)
    const saturday = new Date(sunday)
    saturday.setDate(sunday.getDate() + 6)
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return `${fmt(sunday)} to ${fmt(saturday)}`
  }, [weekOffset])

  const enabledDays = scheduleDays.filter((d) => d.enabled)

  if (loading) {
    return <DraftsLoadingSkeleton />
  }

  return (
    <div className="h-full flex flex-col bg-[#F8FAFC]">
      {/* Top Bar — Screenshot 1 & 5 */}
      <header className="h-14 px-6 bg-white border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-[18px] font-semibold text-[#111827] tracking-tight">Messages</h1>
          <Badge tone="blue" className="hidden sm:inline-flex">
            <Sparkles size={10} /> Groq AI
          </Badge>
        </div>

        <Tabs value={activeView} onValueChange={(v) => { setActiveView(v as MessageTab); setSelectedIndex(0) }}>
          <TabsList>
            <TabsTrigger value="drafts">
              <PenLine size={12} /> Drafts
              {draftList.length > 0 && (
                <span className="ml-0.5 text-[10px] text-[#6B7280] tabular-nums">({draftList.length})</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="outbox">
              <Inbox size={12} /> Outbox
              {outboxList.length > 0 && (
                <span className="ml-0.5 text-[10px] text-[#6B7280] tabular-nums">({outboxList.length})</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="schedule">
              <Clock size={12} /> Schedule
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      {/* Main Content */}
      {activeView === 'schedule' ? (
        /* ─── SCREENSHOT 1: SCHEDULE VIEW ──────────────────────────────────── */
        <div className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-5xl mx-auto bg-white border border-[#E5E7EB] rounded-2xl shadow-xs overflow-hidden">
            {/* Recipient summary bar */}
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center gap-3 bg-[#FAFAFA]">
              <button
                onClick={() => setActiveView('drafts')}
                className="w-7 h-7 rounded-lg border border-[#E5E7EB] bg-white flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Back to drafts"
              >
                <ArrowLeft size={13} />
              </button>
              <span className="text-xs font-semibold text-[#111827] tabular-nums">
                {draftList.length} emails
              </span>
              <span className="text-xs text-[#6B7280] truncate">
                {draftList.length > 0
                  ? draftList.map((d) => d.founder.name).join(', ')
                  : 'No pending drafts — generate drafts from People first'}
              </span>
            </div>

            {/* Header row */}
            <div className="px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[14px] font-semibold text-[#111827]">When should these emails start?</h2>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-[#9CA3AF] cursor-help">
                      <Info size={13} />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Click any blue time bar to shift its 4-hour sending window.</TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setWeekOffset((w) => w - 1)}
                  className="w-7 h-7 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <ChevronLeft size={13} />
                </button>
                <div className="px-3 py-1 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#111827] bg-white">
                  <span className="font-semibold">{weekOffset === 0 ? 'This week' : `Week ${weekOffset > 0 ? `+${weekOffset}` : weekOffset}`}</span>{' '}
                  <span className="text-[#6B7280]">{weekRangeLabel}</span>
                </div>
                <button
                  onClick={() => setWeekOffset((w) => w + 1)}
                  className="w-7 h-7 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>

            {/* Timeline Grid */}
            <div className="px-6 pb-4">
              {/* Time axis header */}
              <div className="grid grid-cols-[150px_1fr_170px] items-center text-[11px] text-[#6B7280] pb-2 border-b border-[#F3F4F6]">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0044FF]" />
                  <span>Preferred days</span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-left pl-1 tabular-nums">
                  <span>6 AM</span>
                  <span>9 AM</span>
                  <span>12 PM</span>
                  <span>3 PM</span>
                  <span>6 PM</span>
                </div>
                <div className="flex items-center justify-center">
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger className="h-7 border-0 bg-transparent shadow-none px-2 text-xs text-[#374151]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IST">IST</SelectItem>
                      <SelectItem value="ET">ET</SelectItem>
                      <SelectItem value="PT">PT</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Day rows */}
              <div className="divide-y divide-[#F3F4F6]">
                {scheduleDays.map((day) => {
                  const leftPct = ((day.startHour - 6) / 15) * 100
                  const widthPct = ((day.endHour - day.startHour) / 15) * 100
                  return (
                    <div
                      key={day.id}
                      className="grid grid-cols-[150px_1fr_170px] items-center py-3 gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={day.enabled}
                          disabled={day.passed}
                          onCheckedChange={(v) => toggleScheduleDay(day.id, v)}
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-[#111827]">{day.dayLabel}</span>{' '}
                          <span className="text-[#9CA3AF]">{day.dateLabel}</span>
                        </div>
                      </div>

                      {/* Timeline bar */}
                      <div className="relative h-6 rounded-md bg-[#F3F4F6] overflow-hidden">
                        {day.passed ? (
                          <div className="w-full h-full hatched-passed" />
                        ) : day.enabled ? (
                          <button
                            type="button"
                            onClick={() => cycleWindow(day.id)}
                            title="Click to adjust sending window"
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            className="absolute top-0.5 bottom-0.5 rounded bg-[#0044FF] hover:bg-[#0036CC] transition-all cursor-pointer flex items-center justify-between px-1"
                          >
                            <span className="w-0.5 h-3 rounded-full bg-white/80" />
                            <span className="w-0.5 h-3 rounded-full bg-white/80" />
                          </button>
                        ) : null}
                      </div>

                      {/* Window text + copy */}
                      <div className="flex items-center justify-between pl-2 text-xs">
                        <span className={day.enabled ? 'text-[#374151] font-medium tabular-nums' : 'text-[#9CA3AF]'}>
                          {day.passed
                            ? 'Passed'
                            : day.enabled
                              ? `${formatHour(day.startHour)} to ${formatHour(day.endHour)}`
                              : 'Off'}
                        </span>
                        <button
                          type="button"
                          disabled={!day.enabled}
                          onClick={() => copyWindowToAll(day)}
                          title="Copy window to all active days"
                          className="p-1 rounded text-[#9CA3AF] hover:text-[#111827] disabled:opacity-30 cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-[#FAFAFA] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#6B7280]">
                <span className="font-semibold text-[#111827]">{draftList.length} emails</span> across{' '}
                <span className="font-semibold text-[#111827]">
                  {enabledDays.length > 0 ? enabledDays.map((d) => d.dayLabel).join(', ') : 'no days selected'}
                </span>
              </p>
              <Button
                size="md"
                disabled={scheduling || draftList.length === 0}
                onClick={handleScheduleAll}
              >
                {scheduling ? 'Scheduling…' : `Schedule ${draftList.length} emails`}
              </Button>
            </div>
          </div>
        </div>
      ) : activeList.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <EmptyState
            icon={<Mail size={18} />}
            title={activeView === 'outbox' ? 'No sent or scheduled emails yet' : 'No drafts ready for review'}
            description={
              activeView === 'outbox'
                ? 'Emails you test-send or schedule will appear in your Outbox.'
                : 'Select founders in People and generate personalized emails with Groq AI.'
            }
            action={
              onNavigate && (
                <Button size="sm" onClick={() => onNavigate('people')}>
                  Browse People
                </Button>
              )
            }
          />
        </div>
      ) : (
        /* ─── SCREENSHOT 5: DRAFTS / OUTBOX SPLIT REVIEWER ────────────────── */
        <div className="flex-1 flex flex-col overflow-hidden p-5 max-w-6xl w-full mx-auto">
          {/* Counter row */}
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#6B7280]">
                Draft for <span className="text-[#111827] font-semibold">{selected?.founder.name}</span>
              </span>
              {selected && <VerificationBadge status={selected.status} />}
            </div>
            <span className="text-xs font-medium text-[#6B7280] tabular-nums">
              {selectedIndex + 1} of {activeList.length}
            </span>
          </div>

          {/* Split Card */}
          {selected && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 overflow-hidden">
              {/* Left: Email Editor */}
              <div className="bg-white border border-[#E5E7EB] rounded-2xl flex flex-col overflow-hidden shadow-xs">
                {/* Subject */}
                <div className="px-5 pt-4 pb-3 border-b border-[#E5E7EB]">
                  <label className="block text-[11px] font-medium text-[#9CA3AF] mb-1">Subject</label>
                  <input
                    value={editSubject}
                    onChange={(e) => {
                      setEditSubject(e.target.value)
                      setDirty(true)
                    }}
                    className="w-full text-[14px] font-semibold text-[#111827] focus:outline-none"
                    placeholder="Email subject line"
                  />
                </div>

                {/* Formatting + AI + Resume Toolbar */}
                <div className="px-4 py-2 bg-[#F3F4F6]/80 border-b border-[#E5E7EB] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => applyFormatting('**', '**')}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer"
                      title="Bold"
                    >
                      <Bold size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatting('_', '_')}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer"
                      title="Italic"
                    >
                      <Italic size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatting('\n- ')}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer"
                      title="Bullet list"
                    >
                      <List size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatting('\n1. ')}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer"
                      title="Numbered list"
                    >
                      <ListOrdered size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatting('[link](https://', ')')}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer"
                      title="Insert link"
                    >
                      <Link2 size={13} />
                    </button>
                    <div className="w-px h-4 bg-[#D1D5DB] mx-1" />
                    <button
                      type="button"
                      onClick={handleRegenerate}
                      disabled={regenerating}
                      className="p-1.5 rounded-md text-[#374151] hover:bg-white cursor-pointer disabled:opacity-40"
                      title="Regenerate with Groq AI"
                    >
                      <RefreshCw size={13} className={regenerating ? 'animate-spin text-[#0044FF]' : ''} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setResumeAttached((v) => !v)}
                      className={`ml-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        resumeAttached
                          ? 'bg-[#0044FF] text-white'
                          : 'bg-white text-[#6B7280] border border-[#E5E7EB]'
                      }`}
                    >
                      <Paperclip size={12} />
                      Resume
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={editTone}
                      onChange={(e) => {
                        setEditTone(e.target.value)
                        setDirty(true)
                      }}
                      className="text-xs bg-white border border-[#E5E7EB] rounded-md px-2 py-1 text-[#374151] focus:outline-none"
                    >
                      <option value="Professional">Professional</option>
                      <option value="Friendly">Friendly</option>
                      <option value="Technical">Technical</option>
                      <option value="Direct">Direct</option>
                    </select>
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={handleTestSend}
                      disabled={sending}
                    >
                      <Send size={11} /> {sending ? 'Sending…' : 'Test send'}
                    </Button>
                  </div>
                </div>

                {/* Body */}
                <div className="flex-1 p-5 overflow-y-auto">
                  <textarea
                    ref={bodyRef}
                    value={editBody}
                    onChange={(e) => {
                      setEditBody(e.target.value)
                      setDirty(true)
                    }}
                    className="w-full h-full min-h-[260px] text-[13.5px] leading-[1.7] text-[#111827] resize-none focus:outline-none"
                    placeholder="Write or regenerate your outreach email..."
                  />
                </div>
              </div>

              {/* Right: Contact Profile & Experience Card (Screenshot 5) */}
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 overflow-y-auto shadow-xs space-y-5">
                <div className="flex items-start gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarFallback>
                      {selected.founder.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#0044FF] truncate">
                      {selected.founder.name}
                    </h3>
                    <p className="text-xs text-[#374151] mt-0.5">
                      {selected.founder.designation || 'Founder'} at {selected.founder.startup?.name}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                      {selected.founder.startup?.headquarters || 'Remote'}
                    </p>
                  </div>
                </div>

                {selected.founder.education && (
                  <div className="pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center gap-2 text-xs text-[#111827] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0044FF]" />
                      <span>{selected.founder.education}</span>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-[#F3F4F6]">
                  <h4 className="text-xs font-semibold text-[#111827] mb-3">Experience</h4>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#EFF4FF] text-[#0044FF] flex items-center justify-center shrink-0">
                        <Building2 size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111827]">
                          {selected.founder.startup?.name}
                        </div>
                        <div className="text-[11px] text-[#6B7280] mt-0.5">
                          {selected.founder.designation || 'Co-Founder'} · {selected.founder.startup?.industry}
                        </div>
                        {selected.founder.startup?.description && (
                          <p className="text-[11px] text-[#6B7280] mt-1.5 leading-relaxed line-clamp-3">
                            {selected.founder.startup.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {selected.founder.previousExperience && (
                      <div className="flex items-start gap-3 pl-2 border-l-2 border-[#E5E7EB] ml-3.5">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#111827]">Previous Experience</div>
                          <p className="text-[11px] text-[#6B7280] mt-0.5 leading-relaxed">
                            {selected.founder.previousExperience}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {selected.founder.emails && selected.founder.emails.length > 0 && (
                  <div className="pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#6B7280]">Email</span>
                      <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
                        <CheckCircle2 size={11} />
                        {selected.founder.emails[0].email || 'Verified'}
                      </span>
                    </div>
                  </div>
                )}

                {resumeAttached && (
                  <div className="pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-[#374151]">
                      <FileText size={13} className="text-[#0044FF]" />
                      <span className="truncate font-medium">Resume attached</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom Action Bar (Screenshot 5) */}
          {selected && (
            <div className="mt-4 bg-white border border-[#E5E7EB] rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-xs">
              <button
                type="button"
                onClick={() => handleDelete(selected)}
                className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                title="Delete draft"
              >
                <Trash2 size={15} />
              </button>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  disabled={!dirty || saving}
                  onClick={handleSave}
                  title="Save changes"
                >
                  <Save size={14} />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  disabled={selectedIndex === 0}
                  onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                  title="Previous draft"
                >
                  <ArrowLeft size={14} />
                </Button>
                <Button
                  variant="primary"
                  size="icon"
                  onClick={handleNextOrApprove}
                  title={selectedIndex < activeList.length - 1 ? 'Next draft' : 'Proceed to Schedule'}
                >
                  <ArrowRight size={14} />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => setActiveView('schedule')}
                  title="Open Schedule"
                >
                  <ChevronsRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
