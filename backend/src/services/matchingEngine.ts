export type MatchBreakdown = {
  industryAlignment: { score: number; weight: number; reason: string }
  technicalOverlap: { score: number; weight: number; reason: string }
  experienceRelevance: { score: number; weight: number; reason: string }
  educationalConnection: { score: number; weight: number; reason: string }
  sharedInterests: { score: number; weight: number; reason: string }
  careerGoalAlignment: { score: number; weight: number; reason: string }
  locationPreference: { score: number; weight: number; reason: string }
}

export type MatchResult = {
  score: number
  breakdown: MatchBreakdown
  strongestConnections: string[]
  evidence: Array<{ category: string; userFact: string; founderFact: string }>
  missingInfo: string[]
  explanation: string
}

function tokenize(text?: string | null): string[] {
  if (!text) return []
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
}

function extractTerms(text?: string | null): string[] {
  if (!text) return []
  return text
    .split(/[,;\n|]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
}

export function computeFounderMatch(profile: any, founder: any): MatchResult {
  const startup = founder.startup
  const strongestConnections: string[] = []
  const evidence: Array<{ category: string; userFact: string; founderFact: string }> = []
  const missingInfo: string[] = []

  const userInterestsText = [
    profile?.professionalInterests,
    profile?.dreamStartupAnswer,
    profile?.engineeringProblemsAnswer,
    profile?.summary,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  const userSkillsList = Array.from(
    new Set([
      ...extractTerms(profile?.technicalSkills),
      ...extractTerms(profile?.languages),
      ...extractTerms(profile?.frameworks),
      ...extractTerms(profile?.backendTech),
      ...extractTerms(profile?.frontendTech),
      ...extractTerms(profile?.databases),
      ...extractTerms(profile?.cloudTech),
      ...extractTerms(profile?.aiTools),
    ])
  )

  const startupTechText = `${startup.technologyFocus || ''} ${startup.productInfo || ''} ${startup.description || ''}`.toLowerCase()
  const founderBgText = `${founder.background || ''} ${founder.previousExperience || ''} ${founder.biography || ''}`.toLowerCase()

  // 1. Industry and domain alignment (20%)
  let industryRatio = 0.45 // neutral baseline when user hasn't specified
  let industryReason = 'No specific industry preference recorded yet (neutral baseline).'
  if (profile?.professionalInterests || profile?.dreamStartupAnswer) {
    const industryLower = startup.industry.toLowerCase()
    const industryTokens = tokenize(startup.industry)
    const directHit = userInterestsText.includes(industryLower)
    const tokenHit = industryTokens.some((t) => userInterestsText.includes(t))
    if (directHit || tokenHit) {
      industryRatio = 1.0
      industryReason = `Aligns with your interest in ${startup.industry}.`
      strongestConnections.push(`${startup.industry} domain`)
      evidence.push({
        category: 'Industry',
        userFact: profile.professionalInterests || profile.dreamStartupAnswer,
        founderFact: `${startup.name} operates in ${startup.industry}`,
      })
    } else {
      industryRatio = 0.25
      industryReason = `${startup.name} is in ${startup.industry}, outside your primary listed industries.`
    }
  } else {
    missingInfo.push('User professional industry interests not specified')
  }

  // 2. Technical skill overlap (20%)
  let techRatio = 0.4
  let techReason = 'Limited technical stack information available for direct comparison.'
  if (userSkillsList.length > 0 && startup.technologyFocus) {
    const matchedSkills = userSkillsList.filter((skill) => {
      const s = skill.toLowerCase()
      return startupTechText.includes(s) || founderBgText.includes(s)
    })
    if (matchedSkills.length > 0) {
      techRatio = Math.min(1.0, 0.35 + matchedSkills.length * 0.16)
      const topSkills = matchedSkills.slice(0, 4)
      techReason = `Shared technical overlap in ${topSkills.join(', ')}.`
      strongestConnections.push(...topSkills.slice(0, 2))
      evidence.push({
        category: 'Technical Stack',
        userFact: topSkills.join(', '),
        founderFact: `${startup.name} tech focus: ${startup.technologyFocus}`,
      })
    } else {
      techRatio = 0.25
      techReason = 'No direct keyword overlap with documented startup stack.'
    }
  } else {
    if (!userSkillsList.length) missingInfo.push('User technical skills not specified')
    if (!startup.technologyFocus) missingInfo.push(`${startup.name} technology stack not documented`)
  }

  // 3. Experience relevance (20%)
  let expRatio = 0.45
  let expReason = 'Experience relevance evaluated at neutral baseline.'
  const userExpText = [
    profile?.companies,
    profile?.positions,
    profile?.responsibilities,
    profile?.internships,
    profile?.projectsJson,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (userExpText.length > 10) {
    const domainKeywords = ['backend', 'frontend', 'full-stack', 'api', 'payments', 'ai', 'ml', 'distributed', 'cloud', 'devops', 'mobile', 'data', 'security', 'product', 'robotics']
    const combinedTarget = `${startupTechText} ${founderBgText}`
    const sharedDomains = domainKeywords.filter((kw) => userExpText.includes(kw) && combinedTarget.includes(kw))
    if (sharedDomains.length > 0) {
      expRatio = Math.min(1.0, 0.45 + sharedDomains.length * 0.18)
      expReason = `Relevant experience in ${sharedDomains.slice(0, 3).join(', ')}.`
      strongestConnections.push(`${sharedDomains[0]} engineering`)
      evidence.push({
        category: 'Experience',
        userFact: profile?.positions || profile?.internships || 'Documented project/internship work',
        founderFact: `${founder.name}: ${founder.background || startup.description}`,
      })
    } else {
      expRatio = 0.4
      expReason = 'General software/project experience present without direct domain keyword overlap.'
    }
  } else {
    missingInfo.push('User experience and projects not yet detailed')
  }

  // 4. Educational connections (15%)
  let eduRatio = 0.5 // neutral when either side is unknown (never penalize missing founder education)
  let eduReason = 'Educational background comparison neutral.'
  if (!founder.education) {
    missingInfo.push(`${founder.name}'s education is not publicly documented`)
    eduReason = `${founder.name}'s education is unknown; treated neutrally without penalty.`
  } else if (!profile?.university) {
    missingInfo.push('User university not specified')
  } else {
    const uUni = profile.university.toLowerCase()
    const fEdu = founder.education.toLowerCase()
    if (fEdu.includes(uUni) || uUni.includes(fEdu.split('(')[0].trim())) {
      eduRatio = 1.0
      eduReason = `Shared alma mater: ${profile.university}.`
      strongestConnections.push(`Alumni: ${profile.university}`)
      evidence.push({
        category: 'Education',
        userFact: `${profile.university}${profile.degree ? ` (${profile.degree})` : ''}`,
        founderFact: founder.education,
      })
    } else if (uUni.includes('iit') && fEdu.includes('iit')) {
      eduRatio = 0.8
      eduReason = `Shared IIT engineering network (${profile.university} / ${founder.education}).`
      strongestConnections.push('IIT alumni network')
      evidence.push({
        category: 'Education',
        userFact: profile.university,
        founderFact: founder.education,
      })
    } else if ((uUni.includes('bits') && fEdu.includes('bits')) || (uUni.includes('nit') && fEdu.includes('nit'))) {
      eduRatio = 0.78
      eduReason = `Shared Indian engineering institute network.`
      strongestConnections.push('Engineering alumni network')
    } else {
      eduRatio = 0.35
      eduReason = `Different institutions (${profile.university} vs ${founder.education}).`
    }
  }

  // 5. Shared professional interests (10%)
  let interestRatio = 0.5
  let interestReason = 'Professional interest alignment at neutral baseline.'
  if (profile?.engineeringProblemsAnswer || profile?.professionalInterests) {
    const problemTokens = tokenize(`${profile.engineeringProblemsAnswer || ''} ${profile.professionalInterests || ''}`)
    const hits = problemTokens.filter((t) => t.length >= 4 && `${startupTechText} ${founderBgText}`.includes(t))
    if (hits.length > 0) {
      interestRatio = Math.min(1.0, 0.5 + hits.length * 0.12)
      interestReason = `Shared focus around ${Array.from(new Set(hits)).slice(0, 3).join(', ')}.`
    } else {
      interestRatio = 0.35
      interestReason = 'General startup interest alignment.'
    }
  }

  // 6. Career goal & outreach target alignment (10%)
  let careerRatio = 0.5
  let careerReason = 'Target role/stage alignment at neutral baseline.'
  const outreachPrefs = (profile?.outreachPreferences || '').toLowerCase()
  const designation = (founder.designation || '').toLowerCase()
  const stagePrefs = (profile?.startupPreferences || '').toLowerCase()
  const startupStage = (startup.stage || '').toLowerCase()

  let careerHits = 0
  if (outreachPrefs) {
    if (
      (outreachPrefs.includes('founder') && designation.includes('founder')) ||
      (outreachPrefs.includes('cto') && designation.includes('cto'))
    ) {
      careerHits += 1
    }
  }
  if (stagePrefs && startupStage) {
    if (
      (stagePrefs.includes('early') && (startupStage.includes('seed') || startupStage.includes('series a'))) ||
      (stagePrefs.includes('series a') && startupStage.includes('series a')) ||
      (stagePrefs.includes('series b') && (startupStage.includes('series b') || startupStage.includes('series c') || startupStage.includes('growth'))) ||
      (stagePrefs.includes('established') && (startupStage.includes('unicorn') || startupStage.includes('public') || startupStage.includes('late') || startupStage.includes('bootstrapped')))
    ) {
      careerHits += 1
    }
  }
  if (careerHits === 2) {
    careerRatio = 1.0
    careerReason = `Matches your target contact (${founder.designation}) and startup stage (${startup.stage}).`
  } else if (careerHits === 1) {
    careerRatio = 0.75
    careerReason = `Matches your preferred outreach role or stage (${founder.designation}).`
  } else if (outreachPrefs || stagePrefs) {
    careerRatio = 0.4
    careerReason = `${founder.designation || 'Founder'} at ${startup.stage || 'Private'} company.`
  }

  // 7. Location preferences (5%)
  let locRatio = 0.5
  let locReason = 'Location preference neutral.'
  const prefLocs = `${profile?.preferredLocations || ''} ${profile?.location || ''}`.toLowerCase()
  if (prefLocs.trim() && startup.headquarters) {
    const hq = startup.headquarters.toLowerCase()
    if (prefLocs.includes(hq) || prefLocs.includes('remote')) {
      locRatio = 1.0
      locReason = `Located in ${startup.headquarters}, matching your location preferences.`
      strongestConnections.push(startup.headquarters)
    } else {
      locRatio = 0.3
      locReason = `Headquartered in ${startup.headquarters}.`
    }
  }

  const breakdown: MatchBreakdown = {
    industryAlignment: { score: Math.round(industryRatio * 20), weight: 20, reason: industryReason },
    technicalOverlap: { score: Math.round(techRatio * 20), weight: 20, reason: techReason },
    experienceRelevance: { score: Math.round(expRatio * 20), weight: 20, reason: expReason },
    educationalConnection: { score: Math.round(eduRatio * 15), weight: 15, reason: eduReason },
    sharedInterests: { score: Math.round(interestRatio * 10), weight: 10, reason: interestReason },
    careerGoalAlignment: { score: Math.round(careerRatio * 10), weight: 10, reason: careerReason },
    locationPreference: { score: Math.round(locRatio * 5), weight: 5, reason: locReason },
  }

  const totalScore = Math.min(
    100,
    Math.max(
      1,
      breakdown.industryAlignment.score +
        breakdown.technicalOverlap.score +
        breakdown.experienceRelevance.score +
        breakdown.educationalConnection.score +
        breakdown.sharedInterests.score +
        breakdown.careerGoalAlignment.score +
        breakdown.locationPreference.score
    )
  )

  const uniqueConnections = Array.from(new Set(strongestConnections))
  const mainReasons = uniqueConnections.length > 0 ? uniqueConnections.slice(0, 3).join(', ') : startup.industry

  const explanation =
    uniqueConnections.length > 0
      ? `Strong match because your background in ${mainReasons} aligns with ${founder.name}'s publicly documented work at ${startup.name} (${startup.industry}).`
      : `Exploratory match with ${founder.name} at ${startup.name} (${startup.industry}) based on your current profile and startup preferences.`

  return {
    score: totalScore,
    breakdown,
    strongestConnections: uniqueConnections.length > 0 ? uniqueConnections : [startup.industry],
    evidence,
    missingInfo,
    explanation,
  }
}
