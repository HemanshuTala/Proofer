import mammoth from 'mammoth'

export type ExtractedResume = {
  fullName: string | null
  email: string | null
  phone: string | null
  location: string | null
  linkedinUrl: string | null
  githubUrl: string | null
  portfolioUrl: string | null
  university: string | null
  degree: string | null
  graduationYear: number | null
  companies: string[]
  internships: string[]
  jobTitles: string[]
  languages: string[]
  frameworks: string[]
  backendTech: string[]
  frontendTech: string[]
  databases: string[]
  cloudTech: string[]
  aiTools: string[]
  skills: string[]
  projects: Array<{ name: string; description: string; technologies: string }>
  achievements: string[]
  interests: string[]
  rawText: string
}

const TECH_CATALOG = {
  languages: ['TypeScript', 'JavaScript', 'Python', 'Go', 'Java', 'C++', 'C', 'Rust', 'SQL', 'Haskell', 'Ruby', 'PHP', 'Kotlin', 'Swift'],
  frameworks: ['React', 'Next.js', 'Node.js', 'Express', 'FastAPI', 'Django', 'Spring Boot', 'Vue', 'Angular', 'Flutter', 'React Native', 'Tailwind CSS'],
  backendTech: ['Node.js', 'Express', 'FastAPI', 'Django', 'GraphQL', 'REST APIs', 'Microservices', 'gRPC', 'Kafka', 'WebSockets'],
  frontendTech: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Vue', 'Angular', 'HTML', 'CSS'],
  databases: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'DynamoDB', 'ClickHouse', 'Elasticsearch'],
  cloudTech: ['AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux'],
  aiTools: ['PyTorch', 'TensorFlow', 'LangChain', 'Ollama', 'OpenAI', 'Hugging Face', 'RAG', 'LLM', 'Machine Learning', 'NLP'],
}

const INDIAN_UNIVERSITIES = [
  'IIT Bombay', 'IIT Delhi', 'IIT Madras', 'IIT Kanpur', 'IIT Kharagpur', 'IIT Roorkee', 'IIT Guwahati',
  'IIT Hyderabad', 'IIT BHU', 'BITS Pilani', 'NIT Surathkal', 'NIT Trichy', 'NIT Warangal', 'IIIT Hyderabad',
  'IIIT Bangalore', 'IIIT Delhi', 'DTU', 'NSUT', 'VIT', 'SRM', 'Manipal', 'Delhi University', 'Anna University',
  'Jadavpur University', 'COEP', 'RVCE', 'BMSCE', 'PES University', 'IIM', 'ISB', 'Stanford',
]

const INTEREST_KEYWORDS = [
  'Fintech', 'SaaS', 'Developer tools', 'AI', 'Machine Learning', 'Healthtech', 'Edtech',
  'Consumer technology', 'Logistics', 'Climate technology', 'Enterprise software', 'Open source',
]

function matchKeywords(text: string, list: string[]): string[] {
  const lower = text.toLowerCase()
  return list.filter((item) => {
    const escaped = item.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    return regex.test(lower)
  })
}

export async function extractTextFromBuffer(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const res = await mammoth.extractRawText({ buffer })
    return res.value || ''
  }
  if (mimeType === 'text/plain') {
    return buffer.toString('utf8')
  }
  // PDF parsing via pdf-parse v2 or v1 fallback
  const pdfModule: any = await import('pdf-parse')
  if (pdfModule.PDFParse) {
    const parser = new pdfModule.PDFParse({ data: buffer })
    const result = await parser.getText()
    return result?.text || ''
  }
  if (typeof pdfModule.default === 'function') {
    const result = await pdfModule.default(buffer)
    return result?.text || ''
  }
  throw new Error('Unsupported PDF parser')
}

export function parseResumeText(rawText: string): ExtractedResume {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
  const phoneMatch = rawText.match(/(?:\+91[\s-]?)?[6-9]\d{9}/)
  const linkedinMatch = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)
  const githubMatch = rawText.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i)

  const firstLine = lines[0] && lines[0].length < 60 && !lines[0].includes('@') ? lines[0] : null

  const university = INDIAN_UNIVERSITIES.find((u) => rawText.toLowerCase().includes(u.toLowerCase())) || null
  const degreeMatch = rawText.match(/\b(B\.?Tech|B\.?E\.?|M\.?Tech|M\.?S\.?|B\.?Sc|M\.?Sc|BCA|MCA|MBA|PhD)[^\n,;]*/i)
  const gradYearMatch = rawText.match(/\b(202[0-9]|2030)\b/)

  const locationMatch = rawText.match(/\b(Bengaluru|Bangalore|Mumbai|Delhi|Gurugram|Noida|Hyderabad|Chennai|Pune|Kolkata|Ahmedabad)\b/i)

  const languages = matchKeywords(rawText, TECH_CATALOG.languages)
  const frameworks = matchKeywords(rawText, TECH_CATALOG.frameworks)
  const backendTech = matchKeywords(rawText, TECH_CATALOG.backendTech)
  const frontendTech = matchKeywords(rawText, TECH_CATALOG.frontendTech)
  const databases = matchKeywords(rawText, TECH_CATALOG.databases)
  const cloudTech = matchKeywords(rawText, TECH_CATALOG.cloudTech)
  const aiTools = matchKeywords(rawText, TECH_CATALOG.aiTools)

  const skills = Array.from(new Set([...languages, ...frameworks, ...backendTech, ...frontendTech, ...databases, ...cloudTech, ...aiTools]))

  const internships = lines.filter((l) => /\bintern\b|\binternship\b/i.test(l)).slice(0, 4)
  const jobTitles = Array.from(
    new Set(
      lines
        .filter((l) => /(software engineer|backend|frontend|full[- ]?stack|developer|ml engineer|data scientist|product engineer|intern)/i.test(l))
        .map((l) => l.slice(0, 80))
        .slice(0, 5)
    )
  )

  const companies: string[] = []
  for (const line of lines) {
    const atMatch = line.match(/(?:at|@)\s+([A-Z][A-Za-z0-9.& ]{2,30})/)
    if (atMatch && atMatch[1]) companies.push(atMatch[1].trim())
  }

  const achievements = lines
    .filter((l) => /(hackathon|winner|rank|finalist|published|reduced|improved|latency|scholarship|open source|star)/i.test(l))
    .slice(0, 5)

  const projects: Array<{ name: string; description: string; technologies: string }> = []
  const projIdx = lines.findIndex((l) => /^projects?$/i.test(l) || /^key projects/i.test(l))
  if (projIdx >= 0) {
    for (let i = projIdx + 1; i < Math.min(lines.length, projIdx + 8); i++) {
      const l = lines[i]
      if (/^(education|experience|skills|achievements|certifications)/i.test(l)) break
      if (l.length > 10) {
        const techFound = matchKeywords(l, skills)
        projects.push({
          name: l.split(/[-–:|]/)[0].trim().slice(0, 50),
          description: l.slice(0, 180),
          technologies: techFound.join(', '),
        })
      }
      if (projects.length >= 3) break
    }
  }

  const interests = matchKeywords(rawText, INTEREST_KEYWORDS)

  return {
    fullName: firstLine,
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0] : null,
    location: locationMatch ? (locationMatch[0].toLowerCase() === 'bangalore' ? 'Bengaluru' : locationMatch[0]) : null,
    linkedinUrl: linkedinMatch ? linkedinMatch[0] : null,
    githubUrl: githubMatch ? githubMatch[0] : null,
    portfolioUrl: null,
    university,
    degree: degreeMatch ? degreeMatch[0].trim() : null,
    graduationYear: gradYearMatch ? Number(gradYearMatch[1]) : null,
    companies: Array.from(new Set(companies)).slice(0, 5),
    internships,
    jobTitles,
    languages,
    frameworks,
    backendTech,
    frontendTech,
    databases,
    cloudTech,
    aiTools,
    skills,
    projects,
    achievements,
    interests,
    rawText,
  }
}
