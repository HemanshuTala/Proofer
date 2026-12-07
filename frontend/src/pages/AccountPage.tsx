import { useEffect, useState } from 'react'
import { Mail, Server, CheckCircle2, AlertCircle, Database, Lock, RefreshCw } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { User } from '../types'

type AccountStatus = {
  emailMode: 'SMTP' | 'DEMO'
  smtpConfigured: boolean
  ollamaUrl: string
  ollamaModel: string
  ollamaAvailable: boolean
}

type HealthData = { ok: boolean; startups: number; founders: number; emailMode: string }

export function AccountPage({ user }: { user: User }) {
  const [status, setStatus] = useState<AccountStatus | null>(null)
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadStatus() {
    setLoading(true)
    setError('')
    try {
      const [s, h] = await Promise.all([
        apiFetch<AccountStatus>('/api/account/status'),
        apiFetch<HealthData>('/api/health'),
      ])
      setStatus(s)
      setHealth(h)
    } catch (e: any) {
      setError(e.message || 'Could not load account status')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  return (
    <div className="p-7 max-w-5xl space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold text-[#202521] tracking-[-0.032em]">Account</h1>
        <p className="text-[13px] text-[#687069] mt-1">System status and configuration.</p>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-24" />)}</div>
      ) : (
        <>
          {error && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B42318]">
              <span className="inline-flex items-center gap-2"><AlertCircle size={13} />{error}</span>
              <button onClick={loadStatus} className="inline-flex items-center gap-1 font-medium text-[#1C1C1A]"><RefreshCw size={11} /> Retry</button>
            </div>
          )}
          {/* Account */}
          <div className="bg-white border border-[#E7E5E4] rounded-lg p-4">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3">Account</div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between"><dt className="text-[#6B7280]">Name</dt><dd className="text-[#1C1C1A] font-medium">{user.name}</dd></div>
              <div className="flex justify-between"><dt className="text-[#6B7280]">Email</dt><dd className="text-[#1C1C1A]">{user.email}</dd></div>
            </dl>
          </div>

          {/* Data */}
          <div className="bg-white border border-[#E7E5E4] rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3">
              <Database size={11} /> Data
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Startups</dt>
                <dd className="text-[#1C1C1A] font-medium tabular-nums">{health?.startups ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Founders</dt>
                <dd className="text-[#1C1C1A] font-medium tabular-nums">{health?.founders ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Status</dt>
                <dd>
                  {health?.ok
                    ? <span className="inline-flex items-center gap-1 text-[#059669] font-medium"><CheckCircle2 size={11} /> Healthy</span>
                    : <span className="inline-flex items-center gap-1 text-[#DC2626]"><AlertCircle size={11} /> Degraded</span>}
                </dd>
              </div>
            </dl>
          </div>

          {/* Email safety */}
          <div className="bg-white border border-[#E7E5E4] rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3">
              <Mail size={11} /> Email
            </div>
            <div className="mb-3">
              {status?.emailMode === 'SMTP' ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#ECFDF5] text-[#059669] text-[11px] font-medium border border-[#A7F3D0]">
                  <CheckCircle2 size={11} /> SMTP configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#EFF6FF] text-[#2563EB] text-[11px] font-medium border border-[#BFDBFE]">
                  <Lock size={11} /> Demo mode — simulated sends
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#6B7280] leading-relaxed">
              Test sends go only to your own account email. No founder can receive a message.
              Set <code className="bg-[#F5F5F4] px-1 rounded text-[10px]">EMAIL_MODE=SMTP</code> with SMTP credentials in .env for real delivery.
            </p>
          </div>

          {/* AI */}
          <div className="bg-white border border-[#E7E5E4] rounded-lg p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF] mb-3">
              <Server size={11} /> AI
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <dt className="text-[#6B7280]">Model</dt>
                <dd className="text-[#1C1C1A] font-medium font-mono text-[11px]">{status?.ollamaModel}</dd>
              </div>
              <div className="flex justify-between items-center">
                <dt className="text-[#6B7280]">Status</dt>
                <dd>
                  {status?.ollamaAvailable
                    ? <span className="inline-flex items-center gap-1 text-[#059669] font-medium"><CheckCircle2 size={11} /> Connected</span>
                    : <span className="inline-flex items-center gap-1 text-[#6B7280]"><AlertCircle size={11} /> Template fallback</span>}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-[#9CA3AF] mt-3 leading-relaxed">
              When Ollama is unavailable, a deterministic template writes all emails — grounded only in confirmed profile facts.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
