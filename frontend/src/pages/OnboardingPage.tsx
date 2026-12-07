import { useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2, Sparkles, Upload } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { Button, Progress, inputClass } from '../components/ui'
import { UserProfile } from '../types'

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

export function OnboardingPage({ initialProfile, onComplete }: {
  initialProfile?: UserProfile | null
  onComplete: () => void
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [fileName, setFileName] = useState('')
  const [rankStage, setRankStage] = useState(0)
  const [processingError, setProcessingError] = useState('')
  const [processing, setProcessing] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    fullName: initialProfile?.fullName || '',
    email: initialProfile?.email || '',
    location: initialProfile?.location || '',
    linkedinUrl: initialProfile?.linkedinUrl || '',
    githubUrl: initialProfile?.githubUrl || '',
    university: initialProfile?.university || '',
    degree: initialProfile?.degree || '',
    graduationYear: initialProfile?.graduationYear || '',
    internships: initialProfile?.internships || '',
    technicalSkills: initialProfile?.technicalSkills || '',
    professionalInterests: initialProfile?.professionalInterests || '',
    careerPreferences: initialProfile?.careerPreferences || '',
    startupPreferences: initialProfile?.startupPreferences || '',
    outreachPreferences: initialProfile?.outreachPreferences || '',
    dreamStartupAnswer: initialProfile?.dreamStartupAnswer || '',
    engineeringProblemsAnswer: initialProfile?.engineeringProblemsAnswer || '',
  })

  async function handleFile(file: File) {
    setUploadError('')
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File exceeds the 5 MB limit.')
      return
    }
    setUploading(true)
    setFileName(file.name)
    try {
      const body = new FormData()
      body.append('resume', file)
      const res = await apiFetch<{ resume: { id: string }; extracted: any }>('/api/profile/resume', {
        method: 'POST', body,
      })
      const ex = res.extracted
      setForm(prev => ({
        ...prev,
        fullName: ex.fullName || prev.fullName,
        location: ex.location || prev.location,
        linkedinUrl: ex.linkedinUrl || prev.linkedinUrl,
        githubUrl: ex.githubUrl || prev.githubUrl,
        university: ex.university || prev.university,
        degree: ex.degree || prev.degree,
        graduationYear: ex.graduationYear || prev.graduationYear,
        internships: (ex.internships || []).join('; ') || prev.internships,
        technicalSkills: (ex.skills || []).join(', ') || prev.technicalSkills,
        professionalInterests: (ex.interests || []).join(', ') || prev.professionalInterests,
      }))
      setStep(2)
    } catch (e: any) {
      setUploadError(e.message || 'Failed to process resume')
    } finally {
      setUploading(false)
    }
  }

  async function finishAndRank() {
    if (processing) return
    setProcessing(true)
    setProcessingError('')
    setStep(4)
    setRankStage(1)
    try {
      await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...form, graduationYear: Number(form.graduationYear) || undefined, completeOnboarding: true }),
      })
      setRankStage(2)
      await apiFetch('/api/matches/generate', { method: 'POST' })
      setRankStage(3)
      await new Promise(resolve => setTimeout(resolve, 600))
      await onComplete()
    } catch (e: any) {
      setProcessingError(e.message || 'We could not finish setting up your matches. Please try again.')
      setRankStage(0)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">

      {/* Minimal top bar */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-[#E5E7EB] bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#0044FF] flex items-center justify-center text-[11px] font-bold text-white shadow-xs">
            F
          </div>
          <span className="font-semibold text-[14px] text-[#111827]">Foundr</span>
        </div>
        <div className="w-48 sm:w-64">
          <Progress value={step * 25} />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#6B7280] tabular-nums">Step {step} of 4</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-2xl">

          {/* STEP 1 — Resume */}
          {step === 1 && (
            <div className="fade-in max-w-lg mx-auto">
              <div className="text-center mb-8">
                <h1 className="text-[28px] font-semibold text-[#111827] tracking-tight">
                  Hey, upload your resume.
                </h1>
                <p className="text-sm text-[#6B7280] mt-2">
                  We'll extract your education, experience, and skills to match you with relevant founders.
                </p>
              </div>

              {uploadError && (
                <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] text-center">
                  {uploadError}
                </div>
              )}

              {fileName && !uploadError ? (
                <div
                  onClick={() => fileRef.current?.click()}
                  className="bg-white border border-[#E5E7EB] rounded-xl px-4 py-3.5 flex items-center gap-3.5 shadow-xs cursor-pointer hover:border-[#0044FF]/40 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#EFF4FF] text-[#0044FF] flex items-center justify-center shrink-0">
                    {uploading ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                  </div>
                  <span className="text-[13px] font-medium text-[#111827] truncate flex-1">{fileName}</span>
                  <span className="text-xs text-[#6B7280]">Replace</span>
                </div>
              ) : (
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f) }}
                  onClick={() => fileRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all bg-white ${
                    dragOver ? 'border-[#0044FF] bg-[#EFF4FF]/40' : 'border-[#E5E7EB] hover:border-[#0044FF]/50'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-xl mx-auto mb-4 flex items-center justify-center transition-colors ${
                    uploading ? 'bg-[#EFF4FF] text-[#0044FF]' : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}>
                    {uploading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                  </div>
                  <p className="text-sm font-medium text-[#111827]">
                    {uploading ? `Reading ${fileName}…` : 'Drop your resume here, or click to browse'}
                  </p>
                  <p className="text-xs text-[#9CA3AF] mt-1">PDF, DOCX or TXT · max 5 MB</p>
                </div>
              )}

              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
              />

              <div className="mt-5 text-center">
                <button
                  onClick={() => setStep(3)}
                  className="text-xs text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  No resume handy? Enter details manually →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 — Review extraction */}
          {step === 2 && (
            <div className="bg-white border border-[#E7E5E4] rounded-xl p-6 fade-in">
              <h2 className="text-base font-semibold text-[#1C1C1A]">Review what we found</h2>
              <p className="text-xs text-[#6B7280] mt-1 mb-5">
                From <span className="text-[#1C1C1A] font-medium">{fileName}</span> — edit anything that's wrong.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {[
                  { label: 'Full name', key: 'fullName', placeholder: 'Your name' },
                  { label: 'Location', key: 'location', placeholder: 'City' },
                  { label: 'University', key: 'university', placeholder: 'Institution' },
                  { label: 'Degree', key: 'degree', placeholder: 'Degree & field' },
                  { label: 'Graduation year', key: 'graduationYear', placeholder: '2026' },
                  { label: 'LinkedIn', key: 'linkedinUrl', placeholder: 'URL' },
                  { label: 'GitHub', key: 'githubUrl', placeholder: 'URL' },
                  { label: 'Internships / experience', key: 'internships', placeholder: 'Role at Company' },
                ].map(({ label, key, placeholder }) => (
                  <div key={key}>
                    <label htmlFor={`onboarding-${key}`} className="block text-[11px] font-medium text-[#374151] mb-1">{label}</label>
                    <input
                      id={`onboarding-${key}`}
                      className={inputClass}
                      value={(form as any)[key]}
                      onChange={e => setForm({ ...form, [key]: e.target.value })}
                      placeholder={placeholder}
                    />
                  </div>
                ))}
                <div className="md:col-span-2">
                  <label htmlFor="onboarding-technical-skills" className="block text-[11px] font-medium text-[#374151] mb-1">Skills extracted</label>
                  <input
                    id="onboarding-technical-skills"
                    className={inputClass}
                    value={form.technicalSkills}
                    onChange={e => setForm({ ...form, technicalSkills: e.target.value })}
                    placeholder="TypeScript, Python, Go…"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#E7E5E4]">
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  <ArrowLeft size={13} /> Replace resume
                </Button>
                <Button size="sm" onClick={() => setStep(3)}>
                  Continue <ArrowRight size={13} />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3 — Complete profile */}
          {step === 3 && (
            <div className="bg-white border border-[#E7E5E4] rounded-xl p-6 fade-in">
              <h2 className="text-base font-semibold text-[#1C1C1A]">Complete your profile</h2>
              <p className="text-xs text-[#6B7280] mt-1 mb-5">
                This powers your founder ranking — the more precise, the better the matches.
              </p>

              {/* Interests */}
              <div className="mb-5">
                <p id="professional-interests-label" className="block text-[11px] font-semibold text-[#374151] mb-2">Professional interests</p>
                <div role="group" aria-labelledby="professional-interests-label" className="flex flex-wrap gap-1.5">
                  {INTERESTS.map(opt => {
                    const active = (form.professionalInterests || '').includes(opt)
                    return (
                      <button key={opt} type="button"
                        onClick={() => setForm({ ...form, professionalInterests: toggle(form.professionalInterests || '', opt) })}
                        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                          active ? 'bg-[#ECFDF5] border-[#059669] text-[#059669] font-medium' : 'bg-white border-[#E7E5E4] text-[#6B7280] hover:border-[#D6D3D1]'
                        }`}>{opt}</button>
                    )
                  })}
                </div>
              </div>

              {/* Career */}
              <div className="mb-5">
                <p id="career-direction-label" className="block text-[11px] font-semibold text-[#374151] mb-2">Career direction</p>
                <div role="group" aria-labelledby="career-direction-label" className="flex flex-wrap gap-1.5">
                  {CAREERS.map(opt => {
                    const active = (form.careerPreferences || '').includes(opt)
                    return (
                      <button key={opt} type="button"
                        onClick={() => setForm({ ...form, careerPreferences: toggle(form.careerPreferences || '', opt) })}
                        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                          active ? 'bg-[#ECFDF5] border-[#059669] text-[#059669] font-medium' : 'bg-white border-[#E7E5E4] text-[#6B7280] hover:border-[#D6D3D1]'
                        }`}>{opt}</button>
                    )
                  })}
                </div>
              </div>

              {/* Stage + Reach */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div>
                  <p id="startup-stage-label" className="block text-[11px] font-semibold text-[#374151] mb-2">Startup stage</p>
                  <div role="group" aria-labelledby="startup-stage-label" className="flex flex-wrap gap-1.5">
                    {STAGES_PREF.map(opt => {
                      const active = (form.startupPreferences || '').includes(opt)
                      return (
                        <button key={opt} type="button"
                          onClick={() => setForm({ ...form, startupPreferences: toggle(form.startupPreferences || '', opt) })}
                          className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                            active ? 'bg-[#ECFDF5] border-[#059669] text-[#059669] font-medium' : 'bg-white border-[#E7E5E4] text-[#6B7280]'
                          }`}>{opt}</button>
                      )
                    })}
                  </div>
                </div>
                <div>
                  <p id="who-to-reach-label" className="block text-[11px] font-semibold text-[#374151] mb-2">Who to reach</p>
                  <div role="group" aria-labelledby="who-to-reach-label" className="flex flex-wrap gap-1.5">
                    {REACH.map(opt => {
                      const active = (form.outreachPreferences || '').includes(opt)
                      return (
                        <button key={opt} type="button"
                          onClick={() => setForm({ ...form, outreachPreferences: toggle(form.outreachPreferences || '', opt) })}
                          className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                            active ? 'bg-[#ECFDF5] border-[#059669] text-[#059669] font-medium' : 'bg-white border-[#E7E5E4] text-[#6B7280]'
                          }`}>{opt}</button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Open questions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="dream-startup-answer" className="block text-[11px] font-medium text-[#374151] mb-1">What startup would you love to work at?</label>
                  <textarea id="dream-startup-answer" className={inputClass} rows={3}
                    value={form.dreamStartupAnswer}
                    onChange={e => setForm({ ...form, dreamStartupAnswer: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="engineering-problems-answer" className="block text-[11px] font-medium text-[#374151] mb-1">What engineering problems interest you?</label>
                  <textarea id="engineering-problems-answer" className={inputClass} rows={3}
                    value={form.engineeringProblemsAnswer}
                    onChange={e => setForm({ ...form, engineeringProblemsAnswer: e.target.value })} />
                </div>
              </div>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#E7E5E4]">
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  <ArrowLeft size={13} /> Back
                </Button>
                <Button onClick={finishAndRank} size="sm">
                  <Sparkles size={13} /> Find my founders
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4 — Ranking */}
          {step === 4 && (
            <div className="bg-white border border-[#E7E5E4] rounded-xl p-10 text-center fade-in">
              <div className={`w-12 h-12 rounded-xl mx-auto mb-5 flex items-center justify-center ${
                rankStage >= 3 ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#F5F5F4] text-[#9CA3AF]'
              }`}>
                {rankStage >= 3 ? <Check size={22} /> : processing ? <Loader2 size={22} className="animate-spin" /> : <AlertCircle size={22} />}
              </div>
              <h2 className="text-base font-semibold text-[#1C1C1A]">Finding your founders</h2>
              <p className="text-xs text-[#6B7280] mt-1 mb-6">
                Scoring 50 founders across 7 dimensions of professional overlap.
              </p>
              {processingError && (
                <div role="alert" className="max-w-md mx-auto mb-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-left text-xs text-[#B42318]">
                  {processingError}
                </div>
              )}
              <div className="max-w-xs mx-auto text-left space-y-2.5">
                {[
                  { label: 'Saving your profile', done: rankStage >= 1 },
                  { label: 'Scoring technical overlap', done: rankStage >= 2 },
                  { label: 'Ranking by common ground', done: rankStage >= 3 },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2.5">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                      item.done ? 'bg-[#059669] text-white' : 'border border-[#D6D3D1]'
                    }`}>
                      {item.done && <Check size={9} />}
                    </div>
                    <span className={`text-xs ${item.done ? 'text-[#1C1C1A] font-medium' : 'text-[#9CA3AF]'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
              {processingError && (
                <Button size="sm" className="mt-6" onClick={finishAndRank} disabled={processing}>
                  <Sparkles size={13} /> Try again
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
