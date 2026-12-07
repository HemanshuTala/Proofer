function extractJsonObject(text: string): { subject?: string; body?: string } {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (match) {
      try {
        return JSON.parse(match[0])
      } catch {
        return {}
      }
    }
    return {}
  }
}

export type EmailTone = 'Professional' | 'Friendly' | 'Technical' | 'Direct'

export type GeneratedEmail = {
  subject: string
  body: string
  factsUsed: string[]
  provider: 'groq' | 'ollama' | 'deterministic-template'
}

function parseProjects(projectsJson?: string | null): Array<{ name: string; description?: string; technologies?: string }> {
  if (!projectsJson) return []
  try {
    const parsed = JSON.parse(projectsJson)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function generatePersonalizedEmail(params: {
  profile: any
  founder: any
  match?: any
  tone?: EmailTone
  additionalContext?: string
}): Promise<GeneratedEmail> {
  const { profile, founder, match, tone = 'Professional', additionalContext } = params
  const startup = founder.startup
  const senderName = profile?.fullName || 'Candidate'
  const firstName = founder.name.split(' ')[0]

  const projects = parseProjects(profile?.projectsJson)
  const topProject = projects[0]
  const skills = [profile?.languages, profile?.frameworks, profile?.technicalSkills]
    .filter(Boolean)
    .join(', ')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5)

  const strongestConnections: string[] = (() => {
    try {
      return match?.strongestConnectionsJson ? JSON.parse(match.strongestConnectionsJson) : []
    } catch {
      return []
    }
  })()

  const factsUsed: string[] = []
  if (profile?.university) factsUsed.push(`Education: ${profile.university}${profile.degree ? ` (${profile.degree})` : ''}`)
  if (skills.length) factsUsed.push(`Technical skills: ${skills.join(', ')}`)
  if (topProject) factsUsed.push(`Project: ${topProject.name}`)
  if (strongestConnections.length) factsUsed.push(`Matched signals: ${strongestConnections.join(', ')}`)
  factsUsed.push(`Startup context: ${startup.name} (${startup.industry}, ${startup.headquarters || 'India'})`)
  if (founder.education && profile?.university && founder.education.toLowerCase().includes(profile.university.toLowerCase())) {
    factsUsed.push(`Shared alma mater: ${profile.university}`)
  }
  if (additionalContext?.trim()) {
    factsUsed.push(`User context: ${additionalContext.trim()}`)
  }

  const systemPrompt = `You are an expert career outreach copywriter. Write a concise, human-sounding cold outreach email (${tone} tone) from ${senderName} to ${founder.name} (${founder.designation || 'Founder'} at ${startup.name}).

CRITICAL RULES:
1. ONLY use the verified facts provided below. Never invent any connection, shared background, or claim they know each other.
2. Keep it crisp, natural, and under 145 words. No generic AI fluff, no exaggerated flattery, no begging for a job.
3. Use plain ASCII punctuation and real newlines with blank lines between paragraphs.
4. Return valid JSON only: {"subject":"...","body":"..."}`

  const userPrompt = `Verified facts:
${factsUsed.map((f) => `- ${f}`).join('\n')}
${profile?.resumeText ? `\nCandidate background summary:\n${profile.resumeText.slice(0, 700)}` : ''}
${startup.description ? `\nStartup summary:\n${startup.description.slice(0, 400)}` : ''}`

  // 1. Try Groq API if GROQ_API_KEY is configured
  const groqApiKey = process.env.GROQ_API_KEY?.trim()
  const groqModel = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b'
  if (groqApiKey) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 12000)
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqApiKey}`,
        },
        body: JSON.stringify({
          model: groqModel,
          temperature: 0.45,
          max_tokens: 1500,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const data: any = await res.json()
        const raw = data?.choices?.[0]?.message?.content || '{}'
        const parsed = extractJsonObject(raw)
        if (parsed.subject && parsed.body) {
          return {
            subject: String(parsed.subject).trim(),
            body: String(parsed.body).trim(),
            factsUsed,
            provider: 'groq',
          }
        }
      } else {
        const errText = await res.text().catch(() => '')
        console.warn(`Groq API returned ${res.status}: ${errText.slice(0, 200)}`)
      }
    } catch (err: any) {
      console.warn('Groq generation failed, falling back:', err?.message || err)
    }
  }

  // 2. Try Ollama if configured & reachable
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434'
  const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2'
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    const prompt = `${systemPrompt}\n\n${userPrompt}`

    const res = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: ollamaModel, prompt, stream: false, format: 'json' }),
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (res.ok) {
      const data: any = await res.json()
      const parsed = JSON.parse(data.response || '{}')
      if (parsed.subject && parsed.body) {
        return { subject: parsed.subject, body: parsed.body, factsUsed, provider: 'ollama' }
      }
    }
  } catch {
    // Fall back deterministically when Ollama is unavailable
  }

  // Deterministic, fact-grounded template fallback
  const sharedSchool =
    founder.education &&
    profile?.university &&
    founder.education.toLowerCase().includes(profile.university.toLowerCase())
      ? profile.university
      : null

  const eduIntro = profile?.university
    ? `${profile.degree ? `${profile.degree} student` : 'student'} at ${profile.university}`
    : 'an engineer'

  const connectionLine = sharedSchool
    ? `As a fellow ${sharedSchool} alum/student following ${startup.name}'s work in ${startup.industry}, I’ve been paying close attention to how your team approaches ${startup.productInfo || startup.description.slice(0, 90)}.`
    : strongestConnections.length > 0
      ? `My background in ${strongestConnections.slice(0, 2).join(' and ')} drew me directly to what you’re building at ${startup.name} in ${startup.industry}.`
      : `I’ve been following ${startup.name}’s work in ${startup.industry}—especially ${startup.productInfo || startup.description.slice(0, 80)}.`

  const projectLine = topProject
    ? `Recently, I built ${topProject.name}${topProject.technologies ? ` using ${topProject.technologies}` : ''}${topProject.description ? ` (${topProject.description.slice(0, 100)})` : ''}.`
    : skills.length > 0
      ? `I work primarily with ${skills.join(', ')} and enjoy solving backend and product engineering problems.`
      : `I’m focused on building reliable software systems and learning from engineering-led teams.`

  const contextLine = additionalContext?.trim() ? `\n\n${additionalContext.trim()}` : ''

  let subject = `${startup.name} + ${strongestConnections[0] || startup.industry} — quick note from ${senderName}`
  let opening = `Hi ${firstName},\n\nI’m ${senderName}, ${eduIntro} based in ${profile?.location || 'India'}.`
  let cta = `If you have 10 minutes over the next couple of weeks, I’d be grateful for a brief chat to learn how your engineering team thinks about scaling ${startup.name}, or any advice for someone hoping to contribute to a team like yours.`

  if (tone === 'Friendly') {
    subject = `Quick hello from ${profile?.university || 'an engineer'} — admiring ${startup.name}`
    cta = `Would love to grab a quick 10-minute virtual coffee if your schedule allows—either way, rooting for what you and the ${startup.name} team are building!`
  } else if (tone === 'Technical') {
    subject = `${topProject ? topProject.name : skills.slice(0, 2).join(' / ')} — question on ${startup.name}’s engineering`
    cta = `I’m exploring ${profile?.careerPreferences || 'software engineering'} roles and would love to hear one quick perspective on the hardest technical trade-off your team is tackling right now.`
  } else if (tone === 'Direct') {
    subject = `${senderName} (${profile?.university || 'SWE'}) — ${startup.name}`
    opening = `Hi ${firstName},\n\nI’m ${senderName}, ${eduIntro}.`
    cta = `Open to a brief 10-minute intro call next week?`
  }

  const body = `${opening}\n\n${connectionLine}\n\n${projectLine}${contextLine}\n\n${cta}\n\nBest,\n${senderName}${profile?.githubUrl ? `\n${profile.githubUrl}` : ''}${profile?.linkedinUrl ? ` | ${profile.linkedinUrl}` : ''}`

  return {
    subject,
    body,
    factsUsed,
    provider: 'deterministic-template',
  }
}
