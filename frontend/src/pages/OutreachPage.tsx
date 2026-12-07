import { useEffect, useState } from 'react'
import {
  ChevronDown, ChevronRight, Loader2, AlertCircle,
  Bell, RefreshCw, Building2, Users
} from 'lucide-react'
import { apiFetch } from '../lib/api'
import { FollowUpItem, OutreachRecord, User } from '../types'
import { Button, EmptyState } from '../components/ui'

const STATUSES = [
  'Not contacted', 'Draft ready', 'Ready for review', 'Test sent',
  'Contacted (manual)', 'Replied', 'Follow-up needed', 'Meeting scheduled',
  'Completed', 'Archived',
]

const STATUS_COLORS: Record<string, string> = {
  'Not contacted':      'bg-[#F5F5F4] text-[#6B7280] border-[#E7E5E4]',
  'Draft ready':        'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  'Ready for review':   'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  'Test sent':          'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
  'Contacted (manual)': 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
  'Replied':            'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  'Follow-up needed':   'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  'Meeting scheduled':  'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  'Completed':          'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  'Archived':           'bg-[#F5F5F4] text-[#9CA3AF] border-[#E7E5E4]',
}

export function OutreachPage({ user: _user, onNavigate }: { user: User; onNavigate?: (tab: string) => void }) {
  const [outreach, setOutreach] = useState<OutreachRecord[]>([])
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [generatingFU, setGeneratingFU] = useState(false)
  const [showFollowUps, setShowFollowUps] = useState(false)

  async function loadAll() {
    setLoading(true)
    setError('')
    try {
      const [oRes, fRes] = await Promise.all([
        apiFetch<OutreachRecord[]>('/api/outreach'),
        apiFetch<FollowUpItem[]>('/api/followups'),
      ])
      setOutreach(oRes || [])
      setFollowUps(fRes || [])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  async function updateStatus(record: OutreachRecord, status: string) {
    setSavingId(record.id)
    setError('')
    try {
      const updated = await apiFetch<OutreachRecord>(`/api/outreach/${record.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setOutreach(prev => prev.map(o => o.id === record.id ? updated : o))
    } catch (e: any) {
      setError(e.message || 'Could not update outreach status')
    } finally {
      setSavingId(null)
    }
  }

  async function saveNotes(record: OutreachRecord) {
    setSavingId(record.id)
    setError('')
    try {
      const updated = await apiFetch<OutreachRecord>(`/api/outreach/${record.id}`, {
        method: 'PUT',
        body: JSON.stringify({ notes: notes[record.id] ?? '' }),
      })
      setOutreach(prev => prev.map(o => o.id === record.id ? updated : o))
    } catch (e: any) {
      setError(e.message || 'Could not save your notes')
    } finally {
      setSavingId(null)
    }
  }

  async function generateFollowUps() {
    setGeneratingFU(true)
    setError('')
    try {
      await apiFetch('/api/followups/generate', { method: 'POST' })
      await loadAll()
      setShowFollowUps(true)
    } catch (e: any) {
      setError(e.message || 'Could not generate follow-up suggestions')
    } finally {
      setGeneratingFU(false)
    }
  }

  async function dismissFollowUp(id: string) {
    setError('')
    try {
      await apiFetch(`/api/followups/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Dismissed' }),
      })
      setFollowUps(prev => prev.filter(f => f.id !== id))
    } catch (e: any) {
      setError(e.message || 'Could not dismiss this follow-up')
    }
  }

  const pending = followUps.filter(f => f.status === 'Pending')

  return (
    <div className="p-7 max-w-5xl space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#202521] tracking-[-0.032em]">Outreach</h1>
          <p className="text-[13px] text-[#687069] mt-1">
            Track each relationship from first message to conversation.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {pending.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setShowFollowUps(!showFollowUps)}>
              <Bell size={12} className="text-[#D97706]" />
              {pending.length} follow-up{pending.length > 1 ? 's' : ''}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={generateFollowUps} disabled={generatingFU}>
            {generatingFU ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            Generate follow-ups
          </Button>
        </div>
      </div>

      {/* Follow-up panel */}
      {showFollowUps && pending.length > 0 && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4 fade-in">
          <div className="flex items-center gap-1.5 mb-3">
            <Bell size={13} className="text-[#D97706]" />
            <h3 className="text-xs font-semibold text-[#D97706]">Follow-up suggestions</h3>
          </div>
          <div className="space-y-2">
            {pending.slice(0, 5).map(fu => (
              <div key={fu.id} className="bg-white border border-[#E7E5E4] rounded-md p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#1C1C1A]">
                      Day {fu.cadenceDay} → {fu.founder?.name}
                    </div>
                    <div className="text-[10px] text-[#9CA3AF] mt-0.5">
                      Due {new Date(fu.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {fu.founder?.startup?.name && ` · ${fu.founder.startup.name}`}
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-1.5 leading-relaxed line-clamp-2">
                      {fu.suggestedBody?.slice(0, 140)}…
                    </p>
                  </div>
                  <button
                    onClick={() => dismissFollowUp(fu.id)}
                    className="text-[10px] text-[#9CA3AF] hover:text-[#DC2626] shrink-0 px-2 py-1 rounded border border-[#E7E5E4] bg-white transition-colors"
                  >Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs text-[#DC2626]">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* Records */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-16" />)}
        </div>
      ) : outreach.length === 0 ? (
        <EmptyState
          icon={<Users size={17} />}
          title="No outreach yet"
          description="Generate emails from People to start your pipeline."
          action={onNavigate && <Button size="sm" onClick={() => onNavigate('people')}>Go to People</Button>}
        />
      ) : (
        <div className="bg-white border border-[#E7E5E4] rounded-lg overflow-hidden">
          {outreach.map(record => {
            const isExpanded = expanded === record.id
            return (
              <div key={record.id} className="border-b border-[#E7E5E4]/60 last:border-0">

                {/* Row */}
                <div className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-[#FAFAF9] transition-colors">
                  <div className="w-8 h-8 rounded-full bg-[#F5F5F4] border border-[#E7E5E4] text-[#1C1C1A] flex items-center justify-center text-xs font-semibold shrink-0">
                    {record.founder?.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#1C1C1A] truncate">{record.founder?.name}</div>
                    <div className="text-[11px] text-[#9CA3AF] truncate flex items-center gap-1">
                      <Building2 size={10} /> {record.founder?.startup?.name}
                    </div>
                  </div>
                  <select
                    className={`text-[11px] border rounded-md px-2 py-1 font-medium focus:outline-none focus:border-[#059669] ${STATUS_COLORS[record.status] || 'text-[#6B7280] bg-[#F5F5F4] border-[#E7E5E4]'}`}
                    value={record.status}
                    onChange={e => updateStatus(record, e.target.value)}
                    disabled={savingId === record.id}
                  >
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                  {record.followUpDate && (
                    <span className="text-[10px] text-[#9CA3AF] hidden md:inline shrink-0">
                      {new Date(record.followUpDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                  <button
                    onClick={() => { setExpanded(isExpanded ? null : record.id); if (!notes[record.id]) setNotes(p => ({ ...p, [record.id]: record.notes || '' })) }}
                    className="p-1 rounded text-[#9CA3AF] hover:text-[#1C1C1A] hover:bg-[#F5F5F4] shrink-0"
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-4 pb-4 fade-in" style={{ background: '#FAFAF9' }}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">

                      {/* Notes editor */}
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Notes</div>
                        <textarea
                          className="w-full bg-white border border-[#E7E5E4] rounded-md px-3 py-2 text-xs text-[#1C1C1A] resize-none focus:outline-none focus:border-[#059669]"
                          rows={3}
                          value={notes[record.id] ?? record.notes ?? ''}
                          onChange={e => setNotes(p => ({ ...p, [record.id]: e.target.value }))}
                          placeholder="Conversation notes, reminders…"
                        />
                        <Button size="xs" className="mt-1.5" onClick={() => saveNotes(record)} disabled={savingId === record.id}>
                          {savingId === record.id ? <Loader2 size={10} className="animate-spin" /> : null}
                          Save
                        </Button>
                      </div>

                      {/* Activity timeline */}
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Activity</div>
                        <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                          {record.activities?.length === 0 ? (
                            <p className="text-xs text-[#9CA3AF]">No activity yet.</p>
                          ) : record.activities?.map(act => (
                            <div key={act.id} className="flex items-start gap-2">
                              <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${act.isSimulated ? 'bg-[#BFDBFE]' : 'bg-[#059669]'}`} />
                              <div>
                                <div className="text-[11px] font-medium text-[#1C1C1A]">{act.action}</div>
                                {act.details && <div className="text-[10px] text-[#9CA3AF]">{act.details}</div>}
                                <div className="text-[9px] text-[#9CA3AF]">
                                  {new Date(act.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                  {act.isSimulated && ' · simulated'}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
