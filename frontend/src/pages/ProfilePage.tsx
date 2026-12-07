import { FormEvent, useEffect, useState } from 'react'
import { Save, Upload, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { User, UserProfile } from '../types'
import { Button, inputClass } from '../components/ui'

const INTERESTS = ['AI', 'SaaS', 'Fintech', 'Developer tools', 'Consumer technology', 'Healthtech', 'Edtech', 'Enterprise software', 'Logistics', 'Climate technology']
const CAREERS = ['Software engineering', 'Full-stack development', 'Frontend', 'Backend', 'AI engineering', 'Product engineering']
const STAGES_PREF = ['Early-stage startups', 'Seed-stage', 'Series A', 'Series B+', 'Established startups']
const REACH = ['Founders', 'Co-founders', 'CTOs', 'Engineering leaders', 'Product leaders']

function toggle(current: string, value: string): string {
  const items = current.split(',').map(s => s.trim()).filter(Boolean)
  return items.includes(value)
    ? items.filter(i => i !== value).join(', ')
    : [...items, value].join(', ')
}

export function ProfilePage({ user, onUserUpdate }: { user: User; onUserUpdate?: (u: User) => void }) {
  const [profile, setProfile] = useState<UserProfile>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [resumeName, setResumeName] = useState('')

  useEffect(() => {
    apiFetch<{ profile: UserProfile }>('/api/profile')
      .then(d => setProfile(d.profile || {}))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess(false)
    try {
      const updatedProfile = await apiFetch<UserProfile>('/api/profile', { method: 'PUT', body: JSON.stringify(profile) })
      onUserUpdate?.({ ...user, profile: updatedProfile })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    if (file.size > 5 * 1024 * 1024) {
      setError('Resume exceeds the 5 MB limit.')
      return
    }
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) {
      setError('Choose a PDF, DOCX, or TXT resume.')
      return
    }
    setUploading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('resume', file)
      const res = await apiFetch<{ resume: any; extracted: any }>('/api/profile/resume', { method: 'POST', body: form })
      const ex = res.extracted
      setResumeName(file.name)
      setProfile(prev => ({
        ...prev,
        university: ex.university || prev.university,
        degree: ex.degree || prev.degree,
        technicalSkills: (ex.skills || []).join(', ') || prev.technicalSkills,
        professionalInterests: (ex.interests || []).join(', ') || prev.professionalInterests,
      }))
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 rounded-full border-2 border-[#E7E5E4] border-t-[#059669] animate-spin" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="p-7 max-w-5xl space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-semibold text-[#202521] tracking-[-0.032em]">My Profile</h1>
          <p className="text-[13px] text-[#687069] mt-1">
            Private — powers your founder matching and email personalisation.
          </p>
        </div>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          {saving ? 'Saving' : 'Save'}
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
          <AlertCircle size={13} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-2.5 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#059669]">
          <CheckCircle2 size={13} /> Profile saved
        </div>
      )}

      {/* Resume */}
      <div className="bg-white border border-[#E7E5E4] rounded-lg p-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-[#1C1C1A]">Resume</h3>
          <p className="text-xs text-[#9CA3AF] mt-0.5">{resumeName || 'PDF, DOCX, or TXT · max 5 MB'}</p>
        </div>
        <label className="cursor-pointer">
          <input type="file" className="hidden" accept=".pdf,.docx,.txt" onChange={handleResumeUpload} />
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white text-[#1C1C1A] border border-[#E7E5E4] hover:bg-[#FAFAF9] transition-colors">
            {uploading ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />}
            {uploading ? 'Processing' : 'Upload'}
          </span>
        </label>
      </div>

      {/* Personal */}
      <Section title="Personal">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Full name"><input className={inputClass} value={profile.fullName || ''} onChange={e => setProfile({ ...profile, fullName: e.target.value })} /></Field>
          <Field label="Location"><input className={inputClass} value={profile.location || ''} onChange={e => setProfile({ ...profile, location: e.target.value })} placeholder="Bengaluru" /></Field>
          <Field label="LinkedIn"><input className={inputClass} value={profile.linkedinUrl || ''} onChange={e => setProfile({ ...profile, linkedinUrl: e.target.value })} placeholder="linkedin.com/in/…" /></Field>
          <Field label="GitHub"><input className={inputClass} value={profile.githubUrl || ''} onChange={e => setProfile({ ...profile, githubUrl: e.target.value })} placeholder="github.com/…" /></Field>
        </div>
      </Section>

      {/* Education */}
      <Section title="Education">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="University"><input className={inputClass} value={profile.university || ''} onChange={e => setProfile({ ...profile, university: e.target.value })} /></Field>
          <Field label="Degree"><input className={inputClass} value={profile.degree || ''} onChange={e => setProfile({ ...profile, degree: e.target.value })} placeholder="B.Tech Computer Science" /></Field>
          <Field label="Graduation year"><input className={inputClass} type="number" value={profile.graduationYear || ''} onChange={e => setProfile({ ...profile, graduationYear: Number(e.target.value) || undefined })} placeholder="2026" /></Field>
          <Field label="Academic activities"><input className={inputClass} value={profile.academicActivities || ''} onChange={e => setProfile({ ...profile, academicActivities: e.target.value })} placeholder="Coding club, hackathons…" /></Field>
        </div>
      </Section>

      {/* Experience */}
      <Section title="Experience">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Companies / internships"><input className={inputClass} value={profile.internships || ''} onChange={e => setProfile({ ...profile, internships: e.target.value })} placeholder="SWE intern at …" /></Field>
          <Field label="Positions"><input className={inputClass} value={profile.positions || ''} onChange={e => setProfile({ ...profile, positions: e.target.value })} placeholder="Backend intern" /></Field>
        </div>
      </Section>

      {/* Technical */}
      <Section title="Technical">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Languages"><input className={inputClass} value={profile.languages || ''} onChange={e => setProfile({ ...profile, languages: e.target.value })} placeholder="TypeScript, Python, Go" /></Field>
          <Field label="Frameworks"><input className={inputClass} value={profile.frameworks || ''} onChange={e => setProfile({ ...profile, frameworks: e.target.value })} placeholder="React, Node.js, FastAPI" /></Field>
          <Field label="Databases"><input className={inputClass} value={profile.databases || ''} onChange={e => setProfile({ ...profile, databases: e.target.value })} placeholder="PostgreSQL, Redis" /></Field>
          <Field label="Cloud & AI tools"><input className={inputClass} value={profile.cloudTech || ''} onChange={e => setProfile({ ...profile, cloudTech: e.target.value })} placeholder="AWS, Docker, PyTorch" /></Field>
        </div>
      </Section>

      {/* Interests */}
      <Section title="Interests & preferences">
        <div className="space-y-4">
          <TagGroup label="Professional interests" options={INTERESTS} selected={profile.professionalInterests || ''} onToggle={v => setProfile({ ...profile, professionalInterests: toggle(profile.professionalInterests || '', v) })} />
          <TagGroup label="Career direction" options={CAREERS} selected={profile.careerPreferences || ''} onToggle={v => setProfile({ ...profile, careerPreferences: toggle(profile.careerPreferences || '', v) })} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TagGroup label="Startup stage" options={STAGES_PREF} selected={profile.startupPreferences || ''} onToggle={v => setProfile({ ...profile, startupPreferences: toggle(profile.startupPreferences || '', v) })} small />
            <TagGroup label="Who to reach" options={REACH} selected={profile.outreachPreferences || ''} onToggle={v => setProfile({ ...profile, outreachPreferences: toggle(profile.outreachPreferences || '', v) })} small />
          </div>
        </div>
      </Section>

      {/* Open questions */}
      <Section title="Open questions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="What startup would you love to work at?">
            <textarea className={inputClass} rows={3} value={profile.dreamStartupAnswer || ''} onChange={e => setProfile({ ...profile, dreamStartupAnswer: e.target.value })} />
          </Field>
          <Field label="What engineering problems interest you?">
            <textarea className={inputClass} rows={3} value={profile.engineeringProblemsAnswer || ''} onChange={e => setProfile({ ...profile, engineeringProblemsAnswer: e.target.value })} />
          </Field>
        </div>
      </Section>

      <div className="flex justify-end pb-4">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {saving ? 'Saving' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[#E7E5E4] rounded-lg p-5">
      <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3.5">{title}</h3>
      {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-[#374151] mb-1">{label}</label>
      {children}
    </div>
  )
}

function TagGroup({ label, options, selected, onToggle, small }: {
  label: string; options: string[]; selected: string; onToggle: (v: string) => void; small?: boolean
}) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-[#374151] mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map(opt => {
          const active = selected.includes(opt)
          return (
            <button key={opt} type="button" onClick={() => onToggle(opt)}
              className={`${small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'} rounded-md border transition-colors ${
                active ? 'bg-[#ECFDF5] border-[#059669] text-[#059669] font-medium' : 'bg-white border-[#E7E5E4] text-[#6B7280] hover:border-[#D6D3D1]'
              }`}>{opt}</button>
          )
        })}
      </div>
    </div>
  )
}
