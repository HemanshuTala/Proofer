import { FormEvent, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { apiFetch, setToken } from '../lib/api'
import { Button, inputClass } from '../components/ui'
import { User } from '../types'

export function AuthPage({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = mode === 'register' ? { name, email, password } : { email, password }
      const res = await apiFetch<{ token: string; user: User }>(`/api/auth/${mode}`, {
        method: 'POST', body: JSON.stringify(payload),
      })
      setToken(res.token)
      onAuthenticated(res.user)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleDemo() {
    setError('')
    setLoading(true)
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'demo@founderreach.in', password: 'FounderReach2026!' }),
      })
      setToken(res.token)
      onAuthenticated(res.user)
    } catch (err: any) {
      setError(err.message || 'Demo login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[44%_56%]" style={{ background: '#F7F8F6' }}>
      <aside className="hidden lg:flex flex-col justify-between px-12 xl:px-16 py-9 text-white overflow-hidden relative"
        style={{ background: 'linear-gradient(145deg, #171A18 0%, #202722 70%, #17382B 100%)' }}>
        <div className="absolute -right-24 top-24 h-72 w-72 rounded-full border border-white/[0.05]" />
        <div className="absolute -right-8 top-40 h-44 w-44 rounded-full border border-white/[0.05]" />

        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#16845B] flex items-center justify-center shadow-lg shadow-black/20">
            <Sparkles size={17} className="text-white" />
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight">Foundr</div>
            <div className="text-[10px] text-white/40 mt-0.5">Founder intelligence</div>
          </div>
        </div>

        <div className="relative max-w-lg py-10">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#75C6A2] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#75C6A2]" />
            Resume-powered networking
          </div>
          <h1 className="text-[46px] xl:text-[52px] font-semibold leading-[1.05] tracking-[-0.045em]">
            Meet the founders<br />closest to your work.
          </h1>
          <p className="text-[15px] leading-7 text-white/55 mt-6 max-w-md">
            Turn your background into a ranked network of Indian startup leaders—with the evidence, context, and first message ready to use.
          </p>

          <div className="grid grid-cols-3 gap-3 mt-9">
            {[
              { value: '50', label: 'Founders', icon: Users },
              { value: '35', label: 'Startups', icon: ShieldCheck },
              { value: '7', label: 'Match signals', icon: Sparkles },
            ].map(({ value, label, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-4">
                <Icon size={14} className="text-[#75C6A2] mb-3" />
                <div className="text-xl font-semibold tabular-nums">{value}</div>
                <div className="text-[11px] text-white/45 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3">
          <ShieldCheck size={14} className="text-[#75C6A2]" />
          <span className="text-[11px] text-white/45">Evidence-based matches · safe demo sending · private profile</span>
        </div>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[410px]">
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-[#16845B] flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="font-semibold text-[15px] text-[#202521]">Foundr</span>
          </div>

          <div className="mb-7">
            <h2 className="text-[28px] font-semibold tracking-[-0.035em] text-[#202521]">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-[14px] text-[#687069] mt-2">
              {mode === 'login' ? 'Sign in to continue to your workspace.' : 'Build a private profile and discover founders.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-[12px] leading-5 text-[#B42318]" role="alert">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#DC2626] shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-2" htmlFor="auth-name">Full name</label>
                <input id="auth-name" className={`${inputClass} h-11`} value={name} onChange={e => setName(e.target.value)} placeholder="Aarav Sharma" autoComplete="name" required />
              </div>
            )}
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-2" htmlFor="auth-email">Email address</label>
              <input id="auth-email" className={`${inputClass} h-11`} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@university.edu" autoComplete="email" required />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-2" htmlFor="auth-password">Password</label>
              <div className="relative">
                <input id="auth-password" className={`${inputClass} h-11 pr-11`} type={showPassword ? 'text' : 'password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 8 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
                <button type="button" onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#929A94] hover:text-[#202521]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <Button type="submit" size="md" className="w-full h-11 !rounded-lg !text-[13px]" disabled={loading}>
              {loading ? <Loader2 size={15} className="animate-spin" /> : null}
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!loading && <ArrowRight size={14} />}
            </Button>
          </form>

          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E8E4]" />
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#929A94]">or explore</span>
              <div className="h-px flex-1 bg-[#E5E8E4]" />
            </div>
            <button
              onClick={handleDemo}
              disabled={loading}
              className="w-full h-11 rounded-lg border border-[#BFDCCC] bg-[#EDF7F2] px-4 text-[12px] font-semibold text-[#16845B] hover:border-[#16845B] hover:bg-[#E5F3EC] disabled:opacity-40"
            >
              Enter demo workspace
              <span className="ml-1.5 font-normal text-[#687069]">— Aarav Mehta, IIT Roorkee</span>
            </button>
            <button
              onClick={() => { setError(''); setShowPassword(false); setMode(mode === 'login' ? 'register' : 'login') }}
              className="w-full text-center text-[12px] text-[#687069] hover:text-[#202521] py-1.5"
            >
              {mode === 'login' ? "Don’t have an account? " : 'Already have an account? '}
              <span className="font-semibold text-[#16845B]">{mode === 'login' ? 'Create one' : 'Sign in'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
