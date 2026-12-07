import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { TooltipProvider } from './components/ui'
import { apiFetch, clearToken, getToken } from './lib/api'
import { User } from './types'
import { AuthPage } from './pages/AuthPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { WorkspacePage } from './pages/WorkspacePage'

export default function App() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const token = getToken()
    if (!token) { setLoading(false); return }
    apiFetch<User>('/api/auth/me')
      .then(setUser)
      .catch(() => { clearToken(); setUser(null) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="w-5 h-5 rounded-full border-2 border-[#E5E7EB] border-t-[#0044FF] animate-spin" />
    </div>
  )

  return (
    <TooltipProvider delayDuration={200}>
      <Toaster position="bottom-right" richColors closeButton />
      {!user ? (
        <AuthPage onAuthenticated={u => setUser(u)} />
      ) : !user.onboardingCompleted ? (
        <OnboardingPage
          initialProfile={user.profile}
          onComplete={() => apiFetch<User>('/api/auth/me').then(setUser)}
        />
      ) : (
        <WorkspacePage
          user={user}
          onUserUpdate={setUser}
          onLogout={() => { clearToken(); setUser(null) }}
        />
      )}
    </TooltipProvider>
  )
}
