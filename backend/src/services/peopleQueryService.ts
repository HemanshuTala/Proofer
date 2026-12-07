import { prisma } from '../lib/prisma'

export type PeopleQueryParams = {
  search?: string
  industry?: string
  stage?: string
  location?: string
  role?: string
  skill?: string
  minScore?: number
  verifiedOnly?: boolean
  savedOnly?: boolean
  sortBy?: 'score' | 'name' | 'startup'
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}

export async function queryPeopleForUser(
  userId: string,
  params: PeopleQueryParams,
  ensureMatches?: (uid: string) => Promise<unknown>
) {
  const existing = await prisma.match.count({ where: { userId } })
  if (existing === 0 && ensureMatches) {
    await ensureMatches(userId)
  }

  const [matches, savedRows, outreachRows, drafts] = await Promise.all([
    prisma.match.findMany({
      where: { userId },
      include: {
        founder: {
          include: {
            startup: true,
            emails: true,
            sources: true,
          },
        },
      },
      orderBy: [{ rank: 'asc' }, { score: 'desc' }],
    }),
    prisma.savedFounder.findMany({ where: { userId } }),
    prisma.outreach.findMany({ where: { userId } }),
    prisma.emailDraft.findMany({ where: { userId } }),
  ])

  const savedSet = new Set(savedRows.map((s) => s.founderId))
  const outreachMap = new Map(outreachRows.map((o) => [o.founderId, o]))
  const draftMap = new Map(drafts.map((d) => [d.founderId, d]))

  // Build facets from full dataset
  const industryCounts = new Map<string, number>()
  const stageCounts = new Map<string, number>()
  const locationCounts = new Map<string, number>()

  for (const m of matches) {
    const s = m.founder.startup
    if (s.industry) industryCounts.set(s.industry, (industryCounts.get(s.industry) || 0) + 1)
    if (s.stage) stageCounts.set(s.stage, (stageCounts.get(s.stage) || 0) + 1)
    if (s.headquarters) locationCounts.set(s.headquarters, (locationCounts.get(s.headquarters) || 0) + 1)
  }

  const search = (params.search || '').trim().toLowerCase()
  const industry = (params.industry || '').trim()
  const stage = (params.stage || '').trim().toLowerCase()
  const location = (params.location || '').trim().toLowerCase()
  const role = (params.role || '').trim().toLowerCase()
  const skill = (params.skill || '').trim().toLowerCase()
  const minScore = Number.isFinite(params.minScore) ? Number(params.minScore) : 0

  const filtered = matches.filter((m) => {
    const f = m.founder
    const s = f.startup
    if (params.savedOnly && !savedSet.has(f.id)) return false
    if (minScore > 0 && m.score < minScore) return false
    if (params.verifiedOnly) {
      const hasVerifiedEmail = (f.emails || []).some(
        (e) => e.email && ['Verified', 'Publicly listed', 'Provider verified'].includes(e.status || '')
      )
      if (!hasVerifiedEmail && !['Verified', 'Publicly listed'].includes(f.verificationStatus)) {
        return false
      }
    }
    if (industry && s.industry !== industry) return false
    if (stage && !(s.stage || '').toLowerCase().includes(stage)) return false
    if (location && !(s.headquarters || '').toLowerCase().includes(location)) return false
    if (role && !(f.designation || '').toLowerCase().includes(role)) return false
    if (skill) {
      const hay = `${m.strongestConnectionsJson} ${s.technologyFocus || ''} ${f.background || ''}`.toLowerCase()
      if (!hay.includes(skill)) return false
    }
    if (search) {
      const hay = `${f.name} ${f.designation || ''} ${s.name} ${s.industry} ${s.headquarters || ''} ${s.description || ''} ${m.strongestConnectionsJson}`.toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const sortBy = params.sortBy || 'score'
  const sortOrder = params.sortOrder || (sortBy === 'score' ? 'desc' : 'asc')
  const dir = sortOrder === 'asc' ? 1 : -1

  filtered.sort((a, b) => {
    if (sortBy === 'score') return (a.score - b.score) * dir
    const aVal = sortBy === 'name' ? a.founder.name : a.founder.startup.name
    const bVal = sortBy === 'name' ? b.founder.name : b.founder.startup.name
    return aVal.localeCompare(bVal) * dir
  })

  const page = Math.max(1, Number(params.page || 1))
  const limit = params.limit ? Math.min(100, Math.max(1, Number(params.limit))) : filtered.length || 50
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit))
  const paged = params.limit ? filtered.slice((page - 1) * limit, page * limit) : filtered

  return {
    total: matches.length,
    filteredTotal: filtered.length,
    page,
    limit,
    totalPages,
    facets: {
      industries: Array.from(industryCounts.entries()).map(([name, count]) => ({ name, count })),
      stages: Array.from(stageCounts.entries()).map(([name, count]) => ({ name, count })),
      locations: Array.from(locationCounts.entries()).map(([name, count]) => ({ name, count })),
    },
    items: paged.map((m) => ({
      ...m,
      isSaved: savedSet.has(m.founderId),
      outreachStatus: outreachMap.get(m.founderId)?.status || 'Not contacted',
      hasDraft: draftMap.has(m.founderId),
      draftId: draftMap.get(m.founderId)?.id || null,
    })),
  }
}
