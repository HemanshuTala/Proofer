import { useEffect, useRef, useState } from 'react'
import {
  Search, SlidersHorizontal, Bookmark, BookmarkCheck, Sparkles,
  MapPin, X, RefreshCw, Building2, Zap, AlertCircle, Users
} from 'lucide-react'
import { apiFetch } from '../lib/api'
import { MatchItem, User } from '../types'
import { FounderProfilePanel } from '../components/FounderProfilePanel'
import { BatchGenerateModal } from '../components/BatchGenerateModal'

const INDUSTRIES = ['Fintech', 'SaaS', 'Developer tools', 'AI & Analytics', 'Healthtech', 'Edtech', 'Enterprise software', 'Consumer technology', 'Logistics', 'Climate technology']
const STAGES = ['Seed', 'Series A', 'Series B', 'Unicorn', 'Public', 'Bootstrapped']
const LOCATIONS = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Chennai', 'Hyderabad', 'Pune']

function scorePill(score: number) {
  if (score >= 70) return { background: '#ECFDF5', color: '#059669' }
  if (score >= 50) return { background: '#FFFBEB', color: '#D97706' }
  return { background: '#F5F5F4', color: '#6B7280' }
}

export function PeoplePage({ user: _user, onNavigate }: { user: User; onNavigate: (tab: string) => void }) {
  const [matches, setMatches] = useState<MatchItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [stage, setStage] = useState('')
  const [location, setLocation] = useState('')
  const [minScore, setMinScore] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [savedOnly, setSavedOnly] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<MatchItem | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [batchSelected, setBatchSelected] = useState<Set<string>>(new Set())
  const [batchModalOpen, setBatchModalOpen] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'startup'>('score')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requestId = useRef(0)

  async function load(overrides: Record<string, string> = {}) {
    const currentRequest = ++requestId.current
    setLoading(true); setError('')
    try {
      const qs = new URLSearchParams({
        search: overrides.search ?? search,
        industry: overrides.industry ?? industry,
        stage: overrides.stage ?? stage,
        location: overrides.location ?? location,
        minScore: overrides.minScore ?? minScore,
        verifiedOnly: String(overrides.verifiedOnly ?? verifiedOnly),
        savedOnly: String(overrides.savedOnly ?? savedOnly),
      })
      const data = await apiFetch<{ total: number; filteredTotal: number; items: MatchItem[] }>(`/api/people?${qs}`)
      if (currentRequest !== requestId.current) return
      setMatches(data.items || [])
      setTotal(data.filteredTotal ?? data.total ?? 0)
      setPage(1)
      setBatchSelected(new Set())
    } catch (e: any) {
      if (currentRequest === requestId.current) setError(e.message || 'Could not load founder matches')
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => () => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
  }, [])

  async function handleRefresh() {
    setRefreshing(true)
    setError('')
    try { await apiFetch('/api/matches/generate', { method: 'POST' }); await load() }
    catch (e: any) { setError(e.message || 'Could not refresh founder rankings') }
    finally { setRefreshing(false) }
  }

  async function toggleSave(match: MatchItem, e: React.MouseEvent) {
    e.stopPropagation()
    setSavingId(match.founderId)
    setError('')
    try {
      if (match.isSaved) await apiFetch(`/api/people/${match.founderId}/save`, { method: 'DELETE' })
      else await apiFetch(`/api/people/${match.founderId}/save`, { method: 'POST' })
      setMatches(prev => prev.map(m => m.founderId === match.founderId ? { ...m, isSaved: !m.isSaved } : m))
    } catch (error: any) {
      setError(error.message || 'Could not update saved founders')
    } finally { setSavingId(null) }
  }

  const activeFilters = [industry, stage, location, minScore ? `${minScore}%+` : '', verifiedOnly ? 'Verified' : '', savedOnly ? 'Saved' : ''].filter(Boolean)
  const pageSize = 10
  const sortedMatches = [...matches].sort((a, b) => {
    const direction = sortDirection === 'asc' ? 1 : -1
    if (sortBy === 'score') return (a.score - b.score) * direction
    const aValue = sortBy === 'name' ? a.founder.name : a.founder.startup.name
    const bValue = sortBy === 'name' ? b.founder.name : b.founder.startup.name
    return aValue.localeCompare(bValue) * direction
  })
  const pageCount = Math.max(1, Math.ceil(sortedMatches.length / pageSize))
  const visibleMatches = sortedMatches.slice((page - 1) * pageSize, page * pageSize)

  function changeSort(nextSort: 'score' | 'name' | 'startup') {
    if (sortBy === nextSort) setSortDirection(current => current === 'asc' ? 'desc' : 'asc')
    else {
      setSortBy(nextSort)
      setSortDirection(nextSort === 'score' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const S = {
    page:  { display: 'flex', flexDirection: 'column' as const, height: '100%' },
    header: { background: 'white', borderBottom: '1px solid #E5E8E4', padding: '22px 28px 18px', flexShrink: 0 },
    h1:    { fontSize: 22, fontWeight: 650, color: '#202521', letterSpacing: '-0.032em', margin: 0 },
    sub:   { fontSize: 13, color: '#687069', marginTop: 4 },
    row:   { display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, flexWrap: 'wrap' as const },
    searchWrap: { position: 'relative' as const, flex: '1 1 240px', maxWidth: 400 },
    searchIcon: { position: 'absolute' as const, left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' as const },
    search: { width: '100%', height: 38, paddingLeft: 36, paddingRight: 12, fontSize: 13, background: '#F7F8F6', border: '1px solid #E5E8E4', borderRadius: 8, color: '#202521', outline: 'none' },
    btnSm:  { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 12, fontWeight: 500, borderRadius: 6, border: '1px solid #E7E5E4', background: 'white', color: '#1C1C1A', cursor: 'pointer', whiteSpace: 'nowrap' as const },
    btnPrimary: { background: '#0044FF', color: 'white', border: '1px solid transparent' },
    table: { flex: 1, overflowY: 'auto' as const },
    th:    { padding: '10px 12px', fontSize: 10, fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.08em', color: '#9CA3AF', background: 'white', borderBottom: '1px solid #E7E5E4', position: 'sticky' as const, top: 0, zIndex: 2 },
    td:    { padding: '11px 12px', fontSize: 13, verticalAlign: 'middle' as const, borderBottom: '1px solid rgba(231,229,228,0.6)' },
  }

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h1 style={S.h1}>People</h1>
            <p style={S.sub}>
              {loading ? 'Ranking founders against your profile…' : <><strong style={{ color: '#1C1C1A' }}>{total}</strong> founders ranked for you</>}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {batchSelected.size > 0 && (
            <button onClick={() => setBatchModalOpen(true)}
                style={{ ...S.btnSm, ...S.btnPrimary }}>
                <Sparkles size={12} /> Generate {batchSelected.size} email{batchSelected.size > 1 ? 's' : ''}
              </button>
            )}
            <button onClick={handleRefresh} disabled={refreshing} style={S.btnSm}>
              <RefreshCw size={12} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
              {refreshing ? 'Recalculating…' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Search + filters */}
        <div style={S.row}>
          <div style={S.searchWrap}>
            <span style={S.searchIcon}><Search size={13} /></span>
            <input
              style={S.search}
              placeholder="Search founders, companies, industries…"
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                if (searchTimer.current) clearTimeout(searchTimer.current)
                searchTimer.current = setTimeout(() => load({ search: e.target.value }), 380)
              }}
            />
          </div>
          <button onClick={() => setFiltersOpen(!filtersOpen)}
            style={{ ...S.btnSm, ...(filtersOpen || activeFilters.length > 0 ? { background: '#EFF4FF', borderColor: '#0044FF', color: '#0044FF' } : {}) }}>
            <SlidersHorizontal size={12} />
            Filters
            {activeFilters.length > 0 && <span style={{ background: '#0044FF', color: 'white', borderRadius: 4, padding: '1px 5px', fontSize: 10, fontWeight: 700 }}>{activeFilters.length}</span>}
          </button>
          <button onClick={() => { setVerifiedOnly(!verifiedOnly); load({ verifiedOnly: String(!verifiedOnly) }) }}
            style={{ ...S.btnSm, ...(verifiedOnly ? { background: '#EFF4FF', borderColor: '#0044FF', color: '#0044FF' } : {}) }}>
            Verified Email
          </button>
          <button onClick={() => { setSavedOnly(!savedOnly); load({ savedOnly: String(!savedOnly) }) }}
            style={{ ...S.btnSm, ...(savedOnly ? { background: '#EFF4FF', borderColor: '#0044FF', color: '#0044FF' } : {}) }}>
            {savedOnly ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
            Saved
          </button>
        </div>

        {/* Expanded filters */}
        {filtersOpen && (
          <div className="people-filter-grid fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8, marginTop: 12, paddingTop: 12, borderTop: '1px solid #E5E7EB' }}>
            {[
              { label: 'Industry', val: industry, opts: INDUSTRIES, set: (v: string) => { setIndustry(v); load({ industry: v }) } },
              { label: 'Stage', val: stage, opts: STAGES, set: (v: string) => { setStage(v); load({ stage: v }) } },
              { label: 'Location', val: location, opts: LOCATIONS, set: (v: string) => { setLocation(v); load({ location: v }) } },
            ].map(f => (
              <select key={f.label}
                style={{ height: 32, fontSize: 12, border: '1px solid #E5E7EB', borderRadius: 6, padding: '0 8px', background: 'white', color: '#111827', outline: 'none' }}
                value={f.val} onChange={e => f.set(e.target.value)}>
                <option value="">All {f.label.toLowerCase()}s</option>
                {f.opts.map(o => <option key={o}>{o}</option>)}
              </select>
            ))}
            <select
              style={{ height: 32, fontSize: 12, border: '1px solid #E5E7EB', borderRadius: 6, padding: '0 8px', background: 'white', color: '#111827', outline: 'none' }}
              value={minScore}
              onChange={e => { setMinScore(e.target.value); load({ minScore: e.target.value }) }}
            >
              <option value="">Any match score</option>
              <option value="50">50%+ match</option>
              <option value="60">60%+ match</option>
              <option value="70">70%+ match</option>
            </select>
            {activeFilters.length > 0 && (
              <button onClick={() => { setIndustry(''); setStage(''); setLocation(''); setMinScore(''); setVerifiedOnly(false); setSavedOnly(false); load({ industry: '', stage: '', location: '', minScore: '', verifiedOnly: 'false', savedOnly: 'false' }) }}
                style={{ ...S.btnSm, color: '#6B7280', fontSize: 11 }}>
                <X size={11} /> Clear
              </button>
            )}
          </div>
        )}

        {/* Batch selection bar */}
        {batchSelected.size > 0 && (
          <div style={{ marginTop: 10, background: '#EFF4FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} className="fade-in">
            <span style={{ fontSize: 12, fontWeight: 500, color: '#0044FF' }}>{batchSelected.size} selected</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setBatchSelected(new Set())} style={{ fontSize: 11, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer' }}>Clear</button>
              <button onClick={() => setBatchModalOpen(true)} style={{ ...S.btnSm, ...S.btnPrimary, fontSize: 11 }}>
                <Sparkles size={11} /> Generate emails
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table area */}
      <div style={S.table}>
        {error && (
          <div style={{ margin: 20, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#DC2626' }}>
            <AlertCircle size={14} /> {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[...Array(10)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 48, opacity: 1 - i * 0.08 }} />
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Users size={18} /></div>
            <p style={{ fontSize: 14, fontWeight: 600, color: '#1C1C1A' }}>No founders match</p>
            <p style={{ fontSize: 12, color: '#6B7280', marginTop: 4, maxWidth: 280 }}>Adjust your filters or refresh rankings.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ ...S.th, width: 44 }}>
                  <input type="checkbox" style={{ width: 13, height: 13, accentColor: '#059669' }}
                    checked={batchSelected.size === matches.length && matches.length > 0}
                    onChange={e => setBatchSelected(e.target.checked ? new Set(matches.map(m => m.founderId)) : new Set())} />
                </th>
                <th style={{ ...S.th, width: 48 }}>#</th>
                <th style={S.th}>
                  <button type="button" className="table-sort" onClick={() => changeSort('name')}>Founder {sortBy === 'name' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}</button>
                </th>
                <th style={{ ...S.th }}>
                  <button type="button" className="table-sort" onClick={() => changeSort('startup')}>Startup {sortBy === 'startup' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}</button>
                </th>
                <th style={{ ...S.th }}>Industry</th>
                <th style={{ ...S.th }}>Location</th>
                <th style={S.th}>Common ground</th>
                <th style={{ ...S.th, textAlign: 'right' }}>
                  <button type="button" className="table-sort" onClick={() => changeSort('score')}>Match {sortBy === 'score' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}</button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleMatches.map((match, idx) => {
                const f = match.founder
                const s = f.startup
                const conns: string[] = (() => { try { return JSON.parse(match.strongestConnectionsJson) } catch { return [] } })()
                const isSel = batchSelected.has(match.founderId)
                const pill = scorePill(match.score)
                return (
                  <tr key={match.id}
                    tabIndex={0}
                    aria-label={`View ${f.name}, ${s.name}, ${match.score}% match`}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedMatch(match)
                        setPanelOpen(true)
                      }
                    }}
                    onClick={() => { setSelectedMatch(match); setPanelOpen(true) }}
                    style={{ cursor: 'pointer', background: isSel ? 'rgba(236,253,245,0.3)' : 'white', transition: 'background 0.1s' }}
                    onMouseEnter={e => { if (!isSel) (e.currentTarget as HTMLTableRowElement).style.background = '#FAFAF9' }}
                    onMouseLeave={e => { if (!isSel) (e.currentTarget as HTMLTableRowElement).style.background = isSel ? 'rgba(236,253,245,0.3)' : 'white' }}
                  >
                    <td style={{ ...S.td, width: 44 }} onClick={e => e.stopPropagation()}>
                      <input type="checkbox" style={{ width: 13, height: 13, accentColor: '#059669' }}
                        checked={isSel}
                        onChange={() => setBatchSelected(prev => { const n = new Set(prev); if (n.has(match.founderId)) n.delete(match.founderId); else n.add(match.founderId); return n })} />
                    </td>
                    <td style={{ ...S.td, width: 48 }}>
                      <span style={{ fontSize: 12, color: '#9CA3AF', fontVariantNumeric: 'tabular-nums' }}>{(page - 1) * pageSize + idx + 1}</span>
                    </td>
                    <td style={S.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F5F4', border: '1px solid #E7E5E4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#1C1C1A', flexShrink: 0 }}>
                          {f.name?.[0]?.toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 500, color: '#1C1C1A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
                          <div style={{ fontSize: 11, color: '#9CA3AF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160 }}>{f.designation}</div>
                        </div>
                      </div>
                    </td>
                    <td style={S.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Building2 size={11} style={{ color: '#D6D3D1', flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: '#374151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 120 }}>{s.name}</span>
                      </div>
                    </td>
                    <td style={S.td}>
                      <span style={{ fontSize: 11, color: '#6B7280' }}>{s.industry}</span>
                    </td>
                    <td style={S.td}>
                      {s.headquarters && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6B7280' }}>
                          <MapPin size={10} style={{ color: '#D6D3D1' }} />{s.headquarters}
                        </span>
                      )}
                    </td>
                    <td style={S.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Zap size={11} style={{ color: '#059669', flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: '#374151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160 }}>
                          {conns[0] || s.industry}
                        </span>
                        {conns.length > 1 && <span style={{ fontSize: 10, color: '#9CA3AF', flexShrink: 0 }}>+{conns.length - 1}</span>}
                      </div>
                    </td>
                    <td style={{ ...S.td, textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, fontVariantNumeric: 'tabular-nums', padding: '2px 7px', borderRadius: 20, ...pill }}>
                          {match.score}%
                        </span>
                        <button onClick={e => toggleSave(match, e)}
                          disabled={savingId === match.founderId}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 3, color: match.isSaved ? '#059669' : '#D6D3D1', borderRadius: 4 }}
                          title={match.isSaved ? 'Unsave' : 'Save'}>
                          {match.isSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {!loading && matches.length > 0 && (
          <div className="people-pagination">
            <span>Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}</span>
            <div className="flex items-center gap-2">
              <button type="button" className="pagination-button" onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>
              <span className="pagination-count">Page {page} of {pageCount}</span>
              <button type="button" className="pagination-button" onClick={() => setPage(current => Math.min(pageCount, current + 1))} disabled={page === pageCount}>Next</button>
            </div>
          </div>
        )}
      </div>

      {panelOpen && selectedMatch && (
        <FounderProfilePanel
          founderId={selectedMatch.founderId}
          onClose={() => setPanelOpen(false)}
          onNavigateToDrafts={() => { setPanelOpen(false); onNavigate('drafts') }}
          onSaveToggle={saved => setMatches(prev => prev.map(m => m.founderId === selectedMatch.founderId ? { ...m, isSaved: saved } : m))}
        />
      )}
      {batchModalOpen && (
        <BatchGenerateModal
          founderIds={Array.from(batchSelected)}
          founders={matches.filter(m => batchSelected.has(m.founderId)).map(m => m.founder)}
          onClose={() => setBatchModalOpen(false)}
          onComplete={() => { setBatchModalOpen(false); setBatchSelected(new Set()); onNavigate('drafts') }}
        />
      )}
    </div>
  )
}
