export type User = {
  id: string
  name: string
  email: string
  onboardingCompleted: boolean
  profile?: UserProfile | null
}

export type UserProfile = {
  id?: string
  userId?: string
  fullName?: string | null
  email?: string | null
  phone?: string | null
  location?: string | null
  linkedinUrl?: string | null
  githubUrl?: string | null
  portfolioUrl?: string | null
  university?: string | null
  degree?: string | null
  graduationYear?: number | null
  previousEducation?: string | null
  academicActivities?: string | null
  companies?: string | null
  positions?: string | null
  experienceDuration?: string | null
  responsibilities?: string | null
  achievements?: string | null
  internships?: string | null
  languages?: string | null
  frameworks?: string | null
  backendTech?: string | null
  frontendTech?: string | null
  databases?: string | null
  cloudTech?: string | null
  aiTools?: string | null
  technicalSkills?: string | null
  projectsJson?: string | null
  professionalInterests?: string | null
  careerPreferences?: string | null
  startupPreferences?: string | null
  outreachPreferences?: string | null
  preferredLocations?: string | null
  dreamStartupAnswer?: string | null
  engineeringProblemsAnswer?: string | null
  networkingGoalAnswer?: string | null
  valuePropositionAnswer?: string | null
  resumeText?: string | null
  summary?: string | null
}

export type Startup = {
  id: string
  name: string
  website?: string | null
  description: string
  industry: string
  headquarters?: string | null
  foundedYear?: number | null
  stage?: string | null
  companySize?: string | null
  careersPage?: string | null
  linkedinUrl?: string | null
  productInfo?: string | null
  technologyFocus?: string | null
  sourceUrlsJson?: string | null
  verificationStatus: string
  lastVerifiedAt: string
  founders?: Founder[]
}

export type FounderEmail = {
  id: string
  email?: string | null
  sourceUrl?: string | null
  discoveryMethod?: string | null
  verificationMethod?: string | null
  verifiedAt?: string | null
  confidence: string
  status: string
}

export type FounderSource = {
  id: string
  label: string
  url: string
  sourceType: string
}

export type Founder = {
  id: string
  startupId: string
  startup: Startup
  name: string
  designation?: string | null
  background?: string | null
  previousExperience?: string | null
  education?: string | null
  linkedinUrl?: string | null
  biography?: string | null
  sourceUrlsJson?: string | null
  verificationStatus: string
  lastVerifiedAt: string
  emails?: FounderEmail[]
  sources?: FounderSource[]
}

export type MatchItem = {
  id: string
  founderId: string
  score: number
  rank: number
  breakdownJson: string
  strongestConnectionsJson: string
  evidenceJson: string
  missingInfoJson: string
  explanation: string
  founder: Founder
  isSaved?: boolean
  outreachStatus?: string
  hasDraft?: boolean
  draftId?: string | null
}

export type EmailDraft = {
  id: string
  founderId: string
  subject: string
  body: string
  tone: string
  status: string
  generationStatus: string
  factsUsedJson?: string | null
  additionalContext?: string | null
  updatedAt: string
  founder: Founder
  match?: MatchItem | null
}

export type OutreachActivity = {
  id: string
  action: string
  details?: string | null
  isSimulated: boolean
  createdAt: string
}

export type OutreachRecord = {
  id: string
  founderId: string
  draftId?: string | null
  status: string
  notes?: string | null
  followUpDate?: string | null
  lastContactedAt?: string | null
  updatedAt: string
  founder: Founder
  activities: OutreachActivity[]
}

export type FollowUpItem = {
  id: string
  outreachId: string
  founderId: string
  cadenceDay: number
  dueDate: string
  suggestedSubject: string
  suggestedBody: string
  status: string
  founder: Founder
}

export type MeetingItem = {
  id: string
  founderId: string
  title: string
  scheduledAt: string
  status: string
  preparationNotes?: string | null
  meetingNotes?: string | null
  followUpNotes?: string | null
  founder: Founder
}
