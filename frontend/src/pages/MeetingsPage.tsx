import { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  Plus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Edit2,
  Trash2,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiFetch } from '../lib/api'
import { MeetingItem, User } from '../types'
import {
  Badge,
  Button,
  EmptyState,
  Modal,
  Tabs,
  TabsList,
  TabsTrigger,
  inputClass,
} from '../components/ui'
import { CalendarLoadingSkeleton } from '../components/MotionPrimitives'

const MEETING_STATUSES = ['Scheduled', 'Confirmed', 'Completed', 'Cancelled', 'No-show']

export function MeetingsPage({
  user: _user,
  onNavigate: _onNavigate,
}: {
  user: User
  onNavigate?: (tab: string) => void
}) {
  const [meetings, setMeetings] = useState<MeetingItem[]>([])
  const [founders, setFounders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'month' | 'week' | 'list'>('month')
  const [monthOffset, setMonthOffset] = useState(0)
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [showFilters, setShowFilters] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<MeetingItem | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    founderId: '',
    title: '',
    scheduledAt: '',
    status: 'Confirmed',
    preparationNotes: '',
    meetingNotes: '',
    followUpNotes: '',
  })

  async function load() {
    setLoading(true)
    try {
      const [m, matches] = await Promise.all([
        apiFetch<MeetingItem[]>('/api/meetings'),
        apiFetch<any[]>('/api/matches'),
      ])
      setMeetings(m || [])
      setFounders(
        (matches || []).map((mm: any) => ({
          id: mm.founderId,
          name: mm.founder.name,
          startup: mm.founder.startup?.name,
        }))
      )
    } catch (e: any) {
      toast.error(e.message || 'Failed to load meetings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openCreate(defaultDate?: Date) {
    setEditing(null)
    const d = defaultDate || new Date()
    const isoLocal = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    setForm({
      founderId: founders[0]?.id || '',
      title: '',
      scheduledAt: isoLocal,
      status: 'Confirmed',
      preparationNotes: '',
      meetingNotes: '',
      followUpNotes: '',
    })
    setShowForm(true)
  }

  function openEdit(m: MeetingItem) {
    setEditing(m)
    setForm({
      founderId: m.founderId,
      title: m.title,
      scheduledAt: m.scheduledAt?.slice(0, 16) || '',
      status: m.status,
      preparationNotes: m.preparationNotes || '',
      meetingNotes: m.meetingNotes || '',
      followUpNotes: m.followUpNotes || '',
    })
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const updated = await apiFetch<MeetingItem>(`/api/meetings/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        })
        setMeetings((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
        toast.success('Meeting updated')
      } else {
        const created = await apiFetch<MeetingItem>('/api/meetings', {
          method: 'POST',
          body: JSON.stringify(form),
        })
        setMeetings((prev) => [created, ...prev])
        toast.success('Meeting scheduled')
      }
      setShowForm(false)
    } catch (e: any) {
      toast.error(e.message || 'Could not save meeting')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/api/meetings/${id}`, { method: 'DELETE' })
      setMeetings((prev) => prev.filter((m) => m.id !== id))
      setShowForm(false)
      toast.success('Meeting deleted')
    } catch (e: any) {
      toast.error(e.message || 'Could not delete meeting')
    }
  }

  const filteredMeetings = useMemo(() => {
    if (statusFilter === 'All') return meetings
    return meetings.filter((m) => m.status === statusFilter)
  }, [meetings, statusFilter])

  const currentMonthDate = useMemo(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
  }, [monthOffset])

  const calendarDays = useMemo(() => {
    const year = currentMonthDate.getFullYear()
    const month = currentMonthDate.getMonth()
    const firstDayOfWeek = new Date(year, month, 1).getDay()
    const start = new Date(year, month, 1 - firstDayOfWeek)
    const cells: Date[] = []
    for (let i = 0; i < 35; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      cells.push(d)
    }
    return cells
  }, [currentMonthDate])

  const todayStr = new Date().toDateString()

  function meetingsForDay(d: Date) {
    return filteredMeetings.filter((m) => new Date(m.scheduledAt).toDateString() === d.toDateString())
  }

  const monthLabel = currentMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="h-full flex flex-col bg-[#F8FAFC]">
      {/* Top Bar — Screenshot 4 */}
      <header className="h-14 px-6 bg-white border-b border-[#E5E7EB] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-[18px] font-semibold text-[#111827] tracking-tight">Meetings</h1>
          <span className="text-xs text-[#6B7280] hidden sm:inline">{monthLabel}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Tabs value={view} onValueChange={(v) => setView(v as any)}>
            <TabsList>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="list">List</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            variant={showFilters ? 'soft' : 'secondary'}
            size="sm"
            onClick={() => setShowFilters((s) => !s)}
          >
            <SlidersHorizontal size={12} /> Filters
          </Button>

          <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white">
            <button
              onClick={() => setMonthOffset((m) => m - 1)}
              className="p-1.5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              onClick={() => setMonthOffset(0)}
              className="px-2.5 py-1 text-xs font-medium text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={() => setMonthOffset((m) => m + 1)}
              className="p-1.5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight size={13} />
            </button>
          </div>

          <Button size="icon" onClick={() => openCreate()} title="Schedule meeting">
            <Plus size={15} />
          </Button>
        </div>
      </header>

      {showFilters && (
        <div className="px-6 py-2.5 bg-white border-b border-[#E5E7EB] flex items-center gap-2 flex-wrap">
          <span className="text-xs text-[#6B7280] mr-1">Status:</span>
          {['All', ...MEETING_STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                statusFilter === s
                  ? 'bg-[#EFF4FF] border-[#0044FF] text-[#0044FF] font-medium'
                  : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Main Calendar / List Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {loading ? (
          <CalendarLoadingSkeleton />
        ) : view === 'month' || view === 'week' ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-[#E5E7EB] bg-[#F9FAFB]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="px-3 py-2 text-[11px] font-medium text-[#6B7280]">
                  {d}
                </div>
              ))}
            </div>

            {/* Grid cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-[#E5E7EB]">
              {(view === 'week' ? calendarDays.slice(0, 7) : calendarDays).map((day) => {
                const inMonth = day.getMonth() === currentMonthDate.getMonth()
                const isToday = day.toDateString() === todayStr
                const dayMeetings = meetingsForDay(day)

                return (
                  <div
                    key={day.toISOString()}
                    onDoubleClick={() => openCreate(day)}
                    className={`min-h-[112px] p-2 transition-colors ${
                      inMonth ? 'bg-white' : 'bg-[#F9FAFB]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          isToday
                            ? 'text-[#0044FF] font-semibold underline underline-offset-4'
                            : inMonth
                              ? 'text-[#374151]'
                              : 'text-[#9CA3AF]'
                        }`}
                      >
                        {day.getDate()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {dayMeetings.map((m) => {
                        const isCompletedOrPast =
                          m.status === 'Completed' ||
                          m.status === 'Cancelled' ||
                          new Date(m.scheduledAt).getTime() < Date.now()
                        const timeStr = new Date(m.scheduledAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openEdit(m)}
                            className={`w-full text-left px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                              isCompletedOrPast
                                ? 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                                : 'bg-[#EFF4FF] text-[#0044FF] border-l-2 border-[#0044FF] hover:bg-[#DBEAFE]'
                            }`}
                          >
                            <div className="text-[10px] opacity-80 tabular-nums">{timeStr}</div>
                            <div className="font-medium truncate">{m.founder?.name || m.title}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : filteredMeetings.length === 0 ? (
          <EmptyState
            icon={<Calendar size={18} />}
            title="No meetings scheduled"
            description="Schedule a call with a founder to keep preparation notes and follow-ups organized."
            action={
              <Button size="sm" onClick={() => openCreate()}>
                <Plus size={13} /> Schedule meeting
              </Button>
            }
          />
        ) : (
          <div className="max-w-4xl mx-auto space-y-2.5">
            {filteredMeetings.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex items-center justify-between gap-4 hover:border-[#D1D5DB] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#111827] truncate">{m.title}</span>
                    <Badge tone={m.status === 'Completed' ? 'neutral' : 'blue'}>{m.status}</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#6B7280] mt-1">
                    <span>{m.founder?.name} · {m.founder?.startup?.name}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock size={11} />
                      {new Date(m.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="secondary" size="xs" onClick={() => openEdit(m)}>
                    <Edit2 size={11} /> Edit
                  </Button>
                  <Button variant="ghost" size="xs" onClick={() => handleDelete(m.id)}>
                    <Trash2 size={12} className="text-[#DC2626]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Legend — Screenshot 4 */}
        <div className="mt-4 flex flex-wrap items-center gap-4 px-1 text-[11px] text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#EFF4FF] border border-[#0044FF]" /> Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FEF2F2] border border-[#FECACA]" /> Cancelled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F3F4F6] border border-[#D1D5DB]" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-[#9CA3AF]" /> No-show
          </span>
        </div>
      </div>

      {/* Create / Edit Meeting Modal */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit meeting' : 'Schedule meeting'}
        subtitle="Track founder calls, prep notes, and follow-ups"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#374151] mb-1">Founder</label>
            <select
              required
              value={form.founderId}
              onChange={(e) => setForm({ ...form, founderId: e.target.value })}
              className={inputClass}
            >
              <option value="">Select a founder…</option>
              {founders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.startup})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#374151] mb-1">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Intro coffee chat"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#374151] mb-1">Date & time</label>
              <input
                type="datetime-local"
                required
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#374151] mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClass}
              >
                {MEETING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#374151] mb-1">Preparation notes</label>
            <textarea
              rows={2}
              value={form.preparationNotes}
              onChange={(e) => setForm({ ...form, preparationNotes: e.target.value })}
              className={inputClass}
              placeholder="Questions to ask, product details..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#374151] mb-1">Meeting notes</label>
            <textarea
              rows={2}
              value={form.meetingNotes}
              onChange={(e) => setForm({ ...form, meetingNotes: e.target.value })}
              className={inputClass}
              placeholder="Key takeaways..."
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
            {editing ? (
              <Button type="button" variant="danger" size="sm" onClick={() => handleDelete(editing.id)}>
                <Trash2 size={12} /> Delete
              </Button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Schedule'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
