import { useEffect, useState } from 'react'
import {
  X, ExternalLink, BookmarkCheck, Bookmark, Sparkles, MapPin, Building2,
  Briefcase, GraduationCap, Zap, ShieldCheck, Mail, ChevronRight, Loader2,
  AlertCircle, Link2, Globe
} from 'lucide-react'
import { apiFetch } from '../lib/api'
import { Founder, FounderEmail, MatchItem } from '../types'
import { Button, VerificationBadge, Badge } from './ui'

type FounderDetail = {
  founder: Founder
  match?: MatchItem | null
  isSaved: boolean
  drafts: any[]
}

export function FounderProfilePanel({
  founderId,
  onClose,
  onNavigateToDrafts,
  onSaveToggle,
}: {
  founderId: string
  onClose: () => void
  onNavigateToDrafts?: () => void
  onSaveToggle?: (saved: boolean) => void
}) {
  const [data, setData] = useState<FounderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    apiFetch<FounderDetail>(`/api/people/${founderId}`)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [founderId])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  async function handleSave() {
    if (!data) return
    setSaving(true)
    setError('')
    try {
      if (data.isSaved) {
        await apiFetch(`/api/people/${founderId}/save`, { method: 'DELETE' })
        setData({ ...data, isSaved: false })
        onSaveToggle?.(false)
      } else {
        await apiFetch(`/api/people/${founderId}/save`, { method: 'POST' })
        setData({ ...data, isSaved: true })
        onSaveToggle?.(true)
      }
    } catch (e: any) {
      setError(e.message || 'Could not update saved founders')
    } finally {
      setSaving(false)
    }
  }

  async function handleGenerateEmail() {
    if (!data) return
    setGenerating(true)
    try {
      await apiFetch('/api/drafts/generate', {
        method: 'POST',
        body: JSON.stringify({ founderId, tone: 'Professional' }),
      })
      onNavigateToDrafts?.()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  const founder = data?.founder
  const match = data?.match
  const connections: string[] = (() => {
    try { return match?.strongestConnectionsJson ? JSON.parse(match.strongestConnectionsJson) : [] } catch { return [] }
  })()
  const breakdown = (() => {
    try { return match?.breakdownJson ? JSON.parse(match.breakdownJson) : null } catch { return null }
  })()
  const evidence: any[] = (() => {
    try { return match?.evidenceJson ? JSON.parse(match.evidenceJson) : [] } catch { return [] }
  })()
  const primaryEmail: FounderEmail | undefined = founder?.emails?.find(e => e.email)

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/30" onClick={onClose} aria-label="Close founder profile" />

      <section className="relative z-10 w-full max-w-lg bg-white border-l border-[#E7E5E4] flex flex-col shadow-2xl slide-in-right overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="founder-profile-title">

        {/* Header */}
        <div className="flex items-center justify-between px-5 h-12 border-b border-[#E7E5E4] shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]" id="founder-profile-title">Founder profile</span>
          <button type="button" onClick={onClose} aria-label="Close founder profile" className="p-1 rounded text-[#9CA3AF] hover:text-[#1C1C1A] hover:bg-[#F5F5F4]">
            <X size={15} />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="skeleton w-14 h-14 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </div>
            <div className="skeleton h-24 mb-4" />
            <div className="skeleton h-24 mb-4" />
            <div className="skeleton h-24" />
          </div>
        ) : error ? (
          <div className="p-5">
            <div className="flex items-center gap-2 text-xs text-[#DC2626]">
              <AlertCircle size={14} /> {error}
            </div>
          </div>
        ) : founder ? (
          <div className="flex-1 overflow-y-auto">

            {/* ── Identity ─────────────────────────── */}
            <div className="px-5 py-5 border-b border-[#E7E5E4]">
              <div className="flex items-start gap-3.5">
                <div className="w-14 h-14 rounded-full bg-[#F5F5F4] border border-[#E7E5E4] text-[#1C1C1A] flex items-center justify-center text-lg font-semibold shrink-0">
                  {founder.name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-semibold text-[#1C1C1A] tracking-tight truncate">{founder.name}</h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">{founder.designation}</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF]">
                      <Building2 size={11} /> {founder.startup.name}
                    </span>
                    {founder.startup.headquarters && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF]">
                        <MapPin size={11} /> {founder.startup.headquarters}
                      </span>
                    )}
                  </div>
                </div>
                {match && (
                  <div className="shrink-0 text-right">
                    <div className={`text-xl font-bold tabular-nums ${match.score >= 70 ? 'text-[#059669]' : match.score >= 50 ? 'text-[#D97706]' : 'text-[#6B7280]'}`}>
                      {match.score}%
                    </div>
                    <div className="text-[9px] uppercase tracking-wider text-[#9CA3AF] mt-0.5">match</div>
                  </div>
                )}
              </div>

              {/* Links */}
              <div className="flex items-center gap-1.5 mt-3.5 flex-wrap">
                {founder.linkedinUrl && (
                  <a href={founder.linkedinUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#059669] border border-[#E7E5E4] rounded px-2 py-1 transition-colors">
                    <Link2 size={10} /> LinkedIn
                  </a>
                )}
                {founder.startup.website && (
                  <a href={founder.startup.website} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#059669] border border-[#E7E5E4] rounded px-2 py-1 transition-colors">
                    <Globe size={10} /> Website
                  </a>
                )}
                <VerificationBadge status={founder.verificationStatus} />
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <Button onClick={handleGenerateEmail} disabled={generating} className="flex-1" size="sm">
                  {generating ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                  {generating ? 'Writing…' : 'Generate email'}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleSave} disabled={saving}>
                  {data?.isSaved ? <BookmarkCheck size={13} className="text-[#059669]" /> : <Bookmark size={13} />}
                  {data?.isSaved ? 'Saved' : 'Save'}
                </Button>
              </div>
            </div>

            {/* ── YOUR COMMON GROUND ──────────────── */}
            <div className="px-5 py-5 border-b border-[#E7E5E4]" style={{ background: 'linear-gradient(to bottom, #ECFDF5, white)' }}>
              <div className="flex items-center gap-1.5 mb-3">
                <Zap size={13} className="text-[#059669]" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#059669]">Your Common Ground</h3>
              </div>

              {match?.explanation && (
                <p className="text-xs text-[#374151] leading-relaxed mb-4">{match.explanation}</p>
              )}

              {connections.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {connections.map(c => (
                    <span key={c} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#A7F3D0] text-[#059669] text-[11px] font-medium">
                      <Zap size={10} /> {c}
                    </span>
                  ))}
                </div>
              )}

              {/* Evidence cards */}
              {evidence.length > 0 && (
                <div className="space-y-2">
                  {evidence.map((ev, i) => (
                    <div key={i} className="bg-white border border-[#E7E5E4] rounded-lg p-2.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1.5">{ev.category}</div>
                      <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-start text-[11px]">
                        <div>
                          <div className="text-[#9CA3AF] text-[9px] mb-0.5">YOU</div>
                          <div className="text-[#374151] leading-snug">{ev.userFact}</div>
                        </div>
                        <div className="w-px h-full bg-[#E7E5E4] flex items-center justify-center pt-4">
                          <ChevronRight size={11} className="text-[#059669]" />
                        </div>
                        <div>
                          <div className="text-[#9CA3AF] text-[9px] mb-0.5">THEM</div>
                          <div className="text-[#374151] leading-snug">{ev.founderFact}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {connections.length === 0 && evidence.length === 0 && (
                <p className="text-xs text-[#9CA3AF] italic">No common ground detected with your current profile.</p>
              )}
            </div>

            {/* ── Match breakdown ─────────────────── */}
            {breakdown && (
              <div className="px-5 py-5 border-b border-[#E7E5E4]">
                <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3.5">Why this score</h3>
                <div className="space-y-3">
                  {Object.entries(breakdown).map(([key, val]: [string, any]) => {
                    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())
                    const pct = Math.round((val.score / val.weight) * 100)
                    return (
                      <div key={key}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-[#374151] font-medium">{label}</span>
                          <span className="text-[10px] text-[#9CA3AF] tabular-nums">{val.score}/{val.weight}</span>
                        </div>
                        <div className="h-1 bg-[#F5F5F4] rounded-full overflow-hidden">
                          <div className={`h-full rounded-full score-bar ${pct >= 70 ? 'bg-[#059669]' : pct >= 40 ? 'bg-[#D97706]' : 'bg-[#D6D3D1]'}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[10px] text-[#9CA3AF] mt-1 leading-snug">{val.reason}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ── Background ──────────────────────── */}
            <div className="px-5 py-5 border-b border-[#E7E5E4]">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3.5">Background</h3>
              {founder.biography && (
                <p className="text-xs text-[#374151] leading-relaxed mb-3.5">{founder.biography}</p>
              )}
              <div className="space-y-2.5">
                {founder.previousExperience && (
                  <div className="flex items-start gap-2.5">
                    <Briefcase size={13} className="text-[#D6D3D1] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[10px] text-[#9CA3AF] font-medium uppercase tracking-wide">Previous</div>
                      <div className="text-xs text-[#1C1C1A]">{founder.previousExperience}</div>
                    </div>
                  </div>
                )}
                {founder.education && (
                  <div className="flex items-start gap-2.5">
                    <GraduationCap size={13} className="text-[#D6D3D1] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[10px] text-[#9CA3AF] font-medium uppercase tracking-wide">Education</div>
                      <div className="text-xs text-[#1C1C1A]">{founder.education}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Company ─────────────────────────── */}
            <div className="px-5 py-5 border-b border-[#E7E5E4]">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3.5">{founder.startup.name}</h3>
              <p className="text-xs text-[#374151] leading-relaxed">{founder.startup.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {founder.startup.industry && <Badge tone="neutral">{founder.startup.industry}</Badge>}
                {founder.startup.stage && <Badge tone="blue">{founder.startup.stage}</Badge>}
                {founder.startup.foundedYear && <Badge tone="neutral">Founded {founder.startup.foundedYear}</Badge>}
              </div>
              {founder.startup.technologyFocus && (
                <p className="text-[11px] text-[#9CA3AF] mt-3 leading-relaxed">
                  <span className="font-medium text-[#6B7280]">Tech: </span>{founder.startup.technologyFocus}
                </p>
              )}
            </div>

            {/* ── Contact + sources ───────────────── */}
            <div className="px-5 py-5">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3.5">Contact</h3>
              {primaryEmail ? (
                <div className="flex items-center gap-2">
                  <Mail size={13} className="text-[#D6D3D1]" />
                  <span className="text-xs text-[#1C1C1A]">{primaryEmail.email}</span>
                  <VerificationBadge status={primaryEmail.status} />
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <Mail size={13} className="text-[#D6D3D1] mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6B7280]">No public email</p>
                    <p className="text-[10px] text-[#9CA3AF] mt-0.5">
                      {founder.emails?.[0]?.discoveryMethod || 'Unknown'} · {founder.emails?.[0]?.status || 'Unknown'}
                    </p>
                  </div>
                </div>
              )}

              {founder.sources && founder.sources.length > 0 && (
                <div className="mt-4">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-2">Sources</div>
                  <div className="space-y-1">
                    {founder.sources.map(s => (
                      <a key={s.id} href={s.url} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-[11px] text-[#6B7280] hover:text-[#059669] transition-colors">
                        <ShieldCheck size={10} className="text-[#059669] shrink-0" />
                        {s.label}
                        <ExternalLink size={9} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}
