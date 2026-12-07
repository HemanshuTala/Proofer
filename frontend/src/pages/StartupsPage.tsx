import { useEffect, useState } from 'react'
import { Search, ExternalLink, Building2, MapPin, Loader2, ChevronDown, ChevronRight, Users, AlertCircle } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { Startup } from '../types'
import { Badge, Button, EmptyState, VerificationBadge } from '../components/ui'

const INDUSTRIES = ['Fintech', 'SaaS', 'Developer tools', 'AI & Analytics', 'Healthtech', 'Edtech', 'Enterprise software', 'Consumer technology', 'Logistics', 'Climate technology', 'HR tech']
const STAGES = ['Seed', 'Series A', 'Series B', 'Unicorn', 'Public', 'Bootstrapped', 'Private']

export function StartupsPage() {
  const [startups, setStartups] = useState<Startup[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [stage, setStage] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({ search, industry, stage, pageSize: '100' })
      const data = await apiFetch<{ items: Startup[]; total: number }>(`/api/startups?${qs}`)
      setStartups(data.items || [])
      setTotal(data.total || 0)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="p-6 max-w-5xl space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-[#202521]">Startup database</h1>
          <p className="text-xs text-[#737A75] mt-0.5">
            {total} publicly sourced Indian startups · all records include source URLs
          </p>
        </div>
      </div>

      {/* Search & filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA39E]" />
          <input
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-[#E8EBE8] rounded-md focus:outline-none focus:border-[#16845B] focus:ring-1 focus:ring-[#16845B]/20 text-[#202521] placeholder:text-[#9CA39E]"
            placeholder="Search by name, industry, description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
        </div>
        <select
          className="text-xs border border-[#E8EBE8] rounded-md px-2.5 py-2 bg-white text-[#202521] focus:outline-none focus:border-[#16845B]"
          value={industry}
          onChange={(e) => { setIndustry(e.target.value) }}
        >
          <option value="">All industries</option>
          {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select
          className="text-xs border border-[#E8EBE8] rounded-md px-2.5 py-2 bg-white text-[#202521] focus:outline-none focus:border-[#16845B]"
          value={stage}
          onChange={(e) => { setStage(e.target.value) }}
        >
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <Button variant="secondary" size="sm" onClick={load}>Search</Button>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#FEF3F2] border border-[#FECDCA] flex items-center gap-2 text-xs text-[#B42318]">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#E8EBE8] rounded-lg p-8 flex items-center justify-center">
          <Loader2 size={20} className="animate-spin text-[#16845B]" />
        </div>
      ) : startups.length === 0 ? (
        <EmptyState
          icon={<Building2 size={18} />}
          title="No startups found"
          description="Try adjusting your filters."
        />
      ) : (
        <div className="bg-white border border-[#E8EBE8] rounded-lg overflow-hidden">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E8EBE8] bg-[#F8F9F7]">
                <th className="text-left px-4 py-3 text-xs font-medium text-[#737A75]">Startup</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#737A75] hidden md:table-cell">Industry</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#737A75] hidden md:table-cell">Location</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#737A75] hidden lg:table-cell">Stage</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#737A75] hidden lg:table-cell">Founders</th>
                <th className="px-4 py-3 text-xs font-medium text-[#737A75]">Source</th>
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody>
              {startups.map((startup) => {
                const isExpanded = expanded === startup.id
                return (
                  <>
                    <tr
                      key={startup.id}
                      className="border-b border-[#E8EBE8] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
                      onClick={() => setExpanded(isExpanded ? null : startup.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-md bg-[#EBF5F0] text-[#16845B] flex items-center justify-center text-sm font-bold shrink-0">
                            {startup.name[0]}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-[#202521]">{startup.name}</div>
                            {startup.foundedYear && (
                              <div className="text-[11px] text-[#9CA39E]">est. {startup.foundedYear}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-xs text-[#737A75]">{startup.industry}</span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {startup.headquarters && (
                          <div className="flex items-center gap-1 text-xs text-[#737A75]">
                            <MapPin size={11} />
                            {startup.headquarters}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        {startup.stage && <Badge tone="blue">{startup.stage}</Badge>}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex items-center gap-1 text-xs text-[#737A75]">
                          <Users size={11} />
                          {startup.founders?.length || 0} documented
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {startup.website && (
                            <a
                              href={startup.website}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[11px] text-[#737A75] hover:text-[#16845B] flex items-center gap-0.5"
                            >
                              <ExternalLink size={11} /> Site
                            </a>
                          )}
                          <VerificationBadge status={startup.verificationStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isExpanded ? <ChevronDown size={14} className="text-[#737A75]" /> : <ChevronRight size={14} className="text-[#737A75]" />}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr key={`${startup.id}-exp`} className="border-b border-[#E8EBE8] bg-[#F8F9F7]">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="md:col-span-2">
                              <div className="font-medium text-[#737A75] mb-1">Description</div>
                              <p className="text-[#202521] leading-relaxed">{startup.description}</p>
                              {startup.technologyFocus && (
                                <div className="mt-2">
                                  <span className="font-medium text-[#737A75]">Technology: </span>
                                  <span className="text-[#9CA39E]">{startup.technologyFocus}</span>
                                </div>
                              )}
                              {startup.productInfo && (
                                <div className="mt-1">
                                  <span className="font-medium text-[#737A75]">Products: </span>
                                  <span className="text-[#9CA39E]">{startup.productInfo}</span>
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-[#737A75] mb-1">Founders</div>
                              {startup.founders && startup.founders.length > 0 ? (
                                <div className="space-y-1.5">
                                  {startup.founders.map((f: any) => (
                                    <div key={f.id} className="flex items-center gap-2">
                                      <div className="w-5 h-5 rounded-full bg-[#EBF5F0] text-[#16845B] flex items-center justify-center text-[10px] font-semibold">
                                        {f.name?.[0]}
                                      </div>
                                      <div>
                                        <span className="text-[#202521] font-medium">{f.name}</span>
                                        <span className="text-[#9CA39E] ml-1">{f.designation}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[#9CA39E]">No founders documented</span>
                              )}

                              <div className="mt-3 space-y-1">
                                {startup.careersPage && (
                                  <a href={startup.careersPage} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#737A75] hover:text-[#16845B]">
                                    <ExternalLink size={11} /> Careers page
                                  </a>
                                )}
                                {startup.linkedinUrl && (
                                  <a href={startup.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#737A75] hover:text-[#16845B]">
                                    <ExternalLink size={11} /> LinkedIn
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
