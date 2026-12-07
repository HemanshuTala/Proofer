import { useEffect, useRef, useState } from 'react'
import {
  Search, Building2, MapPin, ExternalLink, Users,
  ChevronDown, ChevronRight, AlertCircle
} from 'lucide-react'
import { apiFetch } from '../lib/api'
import { Startup } from '../types'
import { Badge, Button, EmptyState, VerificationBadge } from '../components/ui'

const INDUSTRIES = ['Fintech', 'SaaS', 'Developer tools', 'AI & Analytics', 'Healthtech', 'Edtech', 'Enterprise software', 'Consumer technology', 'Logistics', 'Climate technology', 'HR tech']
export function DiscoverPage({ onNavigate: _onNavigate }: { onNavigate: (tab: string) => void }) {
  const [startups, setStartups] = useState<Startup[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requestId = useRef(0)

  async function load(overrides: { search?: string; industry?: string } = {}) {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        search: overrides.search ?? search,
        industry: overrides.industry ?? industry,
        pageSize: '100',
      })
      const data = await apiFetch<{ items: Startup[]; total: number }>(`/api/startups?${qs}`)
      if (currentRequest !== requestId.current) return
      setStartups(data.items || [])
      setTotal(data.total || 0)
    } catch (e: any) {
      if (currentRequest === requestId.current) setError(e.message || 'Could not load startups')
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => () => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
  }, [])

  return (
    <div className="p-7 max-w-5xl space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-[22px] font-semibold text-[#202521] tracking-[-0.032em]">Discover</h1>
        <p className="text-[13px] text-[#687069] mt-1">
          {total > 0 ? (
            <>{total} Indian startups with publicly documented founders and source attribution</>
          ) : 'Loading startups…'}
        </p>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            className="w-full h-8 pl-9 pr-3 text-sm bg-white border border-[#E7E5E4] rounded-md focus:outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/15 text-[#1C1C1A] placeholder:text-[#9CA3AF]"
            placeholder="Search startups, industries…"
            value={search}
            onChange={e => {
              const value = e.target.value
              setSearch(value)
              if (searchTimer.current) clearTimeout(searchTimer.current)
              searchTimer.current = setTimeout(() => load({ search: value }), 350)
            }}
            onKeyDown={e => e.key === 'Enter' && load()}
          />
        </div>
        <select
          className="text-xs h-8 border border-[#E7E5E4] rounded-md px-2.5 bg-white text-[#1C1C1A] focus:outline-none focus:border-[#059669]"
          value={industry} onChange={e => {
            const value = e.target.value
            setIndustry(value)
            load({ industry: value })
          }}
        >
          <option value="">All industries</option>
          {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
        </select>
        <Button variant="secondary" size="sm" onClick={() => load()}>Search</Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-[#DC2626]">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* Startup list */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-20" />)}
        </div>
      ) : startups.length === 0 ? (
        <EmptyState
          icon={<Building2 size={17} />}
          title="No startups found"
          description="Try a different search or industry."
        />
      ) : (
        <div className="space-y-2">
          {startups.map(startup => {
            const isExpanded = expanded === startup.id
            return (
              <div key={startup.id} className="bg-white border border-[#E7E5E4] rounded-lg overflow-hidden transition-colors hover:border-[#D6D3D1]">

                {/* Row */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${startup.name}`}
                  className="flex items-center gap-3.5 px-4 py-3.5 cursor-pointer"
                  onClick={() => setExpanded(isExpanded ? null : startup.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setExpanded(isExpanded ? null : startup.id)
                    }
                  }}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#F5F5F4] text-[#1C1C1A] flex items-center justify-center text-sm font-bold shrink-0 border border-[#E7E5E4]">
                    {startup.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#1C1C1A]">{startup.name}</span>
                      {startup.stage && <Badge tone="blue">{startup.stage}</Badge>}
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5 truncate">{startup.description}</p>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-[#9CA3AF]">
                      <span>{startup.industry}</span>
                      {startup.headquarters && (
                        <span className="inline-flex items-center gap-1"><MapPin size={10} /> {startup.headquarters}</span>
                      )}
                      {startup.foundedYear && <span>est. {startup.foundedYear}</span>}
                      {startup.founders && (
                        <span className="inline-flex items-center gap-1"><Users size={10} /> {startup.founders.length} founders</span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-[#9CA3AF]">
                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </div>
                </div>

                {/* Expanded */}
                {isExpanded && (
                  <div className="border-t border-[#E7E5E4] px-4 py-4 fade-in" style={{ background: '#FAFAF9' }}>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                      {/* Tech */}
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Technology</div>
                        <p className="text-[11px] text-[#374151] leading-relaxed">{startup.technologyFocus || 'Not documented'}</p>
                        {startup.productInfo && (
                          <div className="mt-2">
                            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1">Products</div>
                            <p className="text-[11px] text-[#6B7280] leading-relaxed">{startup.productInfo}</p>
                          </div>
                        )}
                      </div>

                      {/* Founders */}
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Founders</div>
                        {startup.founders && startup.founders.length > 0 ? (
                          <div className="space-y-2">
                            {startup.founders.map((f: any) => (
                              <div key={f.id} className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-white border border-[#E7E5E4] text-[#1C1C1A] flex items-center justify-center text-[9px] font-semibold">
                                  {f.name?.[0]}
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[11px] text-[#1C1C1A] font-medium">{f.name}</span>
                                  <span className="text-[10px] text-[#9CA3AF] ml-1">{f.designation}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#9CA3AF]">Not documented</p>
                        )}
                      </div>

                      {/* Links */}
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Links</div>
                        <div className="space-y-1.5">
                          {startup.website && (
                            <a href={startup.website} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-[11px] text-[#6B7280] hover:text-[#059669]">
                              <ExternalLink size={10} /> Website
                            </a>
                          )}
                          {startup.careersPage && (
                            <a href={startup.careersPage} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-[11px] text-[#6B7280] hover:text-[#059669]">
                              <ExternalLink size={10} /> Careers
                            </a>
                          )}
                          {startup.linkedinUrl && (
                            <a href={startup.linkedinUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-[11px] text-[#6B7280] hover:text-[#059669]">
                              <ExternalLink size={10} /> LinkedIn
                            </a>
                          )}
                          <div className="flex items-center gap-1.5">
                            <VerificationBadge status={startup.verificationStatus} />
                          </div>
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
