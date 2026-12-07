import { ReactNode, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Users,
  Gauge,
  Mail,
  LayoutGrid,
  UserCircle2,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  Bell,
  Calendar as CalendarIcon,
} from 'lucide-react'
import { User } from '../types'
import { apiFetch } from '../lib/api'
import { Avatar, AvatarFallback, Tooltip, TooltipContent, TooltipTrigger } from '../components/ui'
import { PeoplePage } from './PeoplePage'
import { DraftsPage } from './DraftsPage'
import { OutreachPage } from './OutreachPage'
import { DiscoverPage } from './DiscoverPage'
import { MeetingsPage } from './MeetingsPage'
import { ProfilePage } from './ProfilePage'
import { AccountPage } from './AccountPage'

type NavItem = {
  id: string
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
}

const MAIN_NAV: NavItem[] = [
  { id: 'discover', label: 'Discover', icon: Gauge },
  { id: 'people', label: 'People', icon: Users },
  { id: 'outreach', label: 'Pipeline', icon: LayoutGrid },
  { id: 'drafts', label: 'Messages', icon: Mail },
  { id: 'meetings', label: 'Meetings', icon: CalendarIcon },
]

const SECONDARY_NAV: NavItem[] = [
  { id: 'profile', label: 'My Profile', icon: UserCircle2 },
  { id: 'account', label: 'Account', icon: Settings },
]

function BrandLogo() {
  return (
    <div className="w-8 h-8 rounded-lg bg-[#0044FF] flex items-center justify-center shrink-0 shadow-xs">
      <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="2.5" y="3" width="4.5" height="12" rx="1.2" fill="white" />
        <path d="M9.5 6.5C9.5 4.567 11.067 3 13 3H15.5V15H11V8.5C11 7.672 10.328 7 9.5 7V6.5Z" fill="white" fillOpacity="0.9" />
      </svg>
    </div>
  )
}

export function WorkspacePage({
  user,
  onUserUpdate,
  onLogout,
}: {
  user: User
  onUserUpdate: (u: User) => void
  onLogout: () => void
}) {
  const [activeTab, setActiveTab] = useState('people')
  const [collapsed, setCollapsed] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [draftCount, setDraftCount] = useState(0)

  useEffect(() => {
    apiFetch<any[]>('/api/drafts')
      .then((d) => setDraftCount(d?.length || 0))
      .catch(() => {})
  }, [activeTab])

  function navigate(tab: string) {
    setActiveTab(tab)
    setMobileSidebarOpen(false)
  }

  const pageContent: Record<string, ReactNode> = {
    discover: <DiscoverPage onNavigate={navigate} />,
    people: <PeoplePage user={user} onNavigate={navigate} />,
    outreach: <OutreachPage user={user} onNavigate={navigate} />,
    drafts: <DraftsPage user={user} onNavigate={navigate} />,
    meetings: <MeetingsPage user={user} onNavigate={navigate} />,
    profile: <ProfilePage user={user} onUserUpdate={onUserUpdate} />,
    account: <AccountPage user={user} />,
  }

  const initials = (user.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const NavButton = ({ item, isCollapsed }: { item: NavItem; isCollapsed: boolean }) => {
    const Icon = item.icon
    const active = activeTab === item.id
    const badge = item.id === 'drafts' && draftCount > 0 ? draftCount : null

    const btn = (
      <button
        onClick={() => navigate(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`relative w-full flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
          isCollapsed ? 'justify-center h-10 px-0' : 'px-3 h-9'
        } ${
          active
            ? 'bg-[#F3F4F6] text-[#111827] font-medium'
            : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]'
        }`}
      >
        <Icon size={17} className={active ? 'text-[#111827] shrink-0' : 'text-[#6B7280] shrink-0'} />
        {!isCollapsed && <span className="flex-1 text-left text-[13px] truncate">{item.label}</span>}
        {badge && !isCollapsed && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#EFF4FF] text-[#0044FF] text-[10px] font-semibold tabular-nums">
            {badge}
          </span>
        )}
        {badge && isCollapsed && (
          <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-[#0044FF]" />
        )}
      </button>
    )

    if (!isCollapsed) return btn
    return (
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right">
          {item.label}
          {badge ? ` (${badge})` : ''}
        </TooltipContent>
      </Tooltip>
    )
  }

  const Sidebar = ({ forceExpanded = false }: { forceExpanded?: boolean }) => {
    const isCollapsed = forceExpanded ? false : collapsed
    return (
      <aside
        className={`bg-white border-r border-[#E5E7EB] flex flex-col shrink-0 h-full transition-all duration-200 select-none ${
          isCollapsed ? 'w-[62px]' : 'w-[220px]'
        }`}
      >
        {/* Top brand + collapse toggle */}
        <div className="flex flex-col items-center px-3 pt-3.5 pb-2 gap-2.5">
          <div className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-1'}`}>
            <div className="flex items-center gap-2.5">
              <BrandLogo />
              {!isCollapsed && (
                <div>
                  <div className="text-[14px] font-semibold tracking-tight text-[#111827] leading-none">
                    Foundr
                  </div>
                  <div className="text-[10px] text-[#9CA3AF] mt-0.5">Outreach OS</div>
                </div>
              )}
            </div>
            {mobileSidebarOpen && (
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111827]"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {!forceExpanded && (
            <button
              onClick={() => setCollapsed((c) => !c)}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`hidden-mobile items-center justify-center rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer ${
                isCollapsed ? 'w-8 h-7' : 'w-full h-7 justify-end px-2'
              }`}
            >
              {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          )}
        </div>

        {/* Main navigation */}
        <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
          {MAIN_NAV.map((item) => (
            <NavButton key={item.id} item={item} isCollapsed={isCollapsed} />
          ))}

          <div className="my-3 border-t border-[#E5E7EB]" />

          {SECONDARY_NAV.map((item) => (
            <NavButton key={item.id} item={item} isCollapsed={isCollapsed} />
          ))}
        </nav>

        {/* Bottom utilities */}
        <div className="px-2.5 py-3 border-t border-[#E5E7EB] space-y-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => navigate('outreach')}
                className={`w-full flex items-center gap-3 rounded-lg text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors cursor-pointer ${
                  isCollapsed ? 'justify-center h-9' : 'px-3 h-9'
                }`}
              >
                <Bell size={16} />
                {!isCollapsed && <span className="text-[13px]">Notifications</span>}
              </button>
            </TooltipTrigger>
            {isCollapsed && <TooltipContent side="right">Notifications</TooltipContent>}
          </Tooltip>

          <div
            className={`flex items-center gap-2.5 rounded-lg p-1.5 ${
              isCollapsed ? 'justify-center' : 'justify-between bg-[#F9FAFB] border border-[#E5E7EB]'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
              title={user.name}
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="text-left min-w-0">
                  <div className="text-xs font-medium text-[#111827] truncate">{user.name}</div>
                  <div className="text-[10px] text-[#9CA3AF] truncate">{user.email}</div>
                </div>
              )}
            </button>
            {!isCollapsed && (
              <button
                onClick={onLogout}
                title="Sign out"
                className="p-1.5 rounded-md text-[#9CA3AF] hover:text-[#DC2626] hover:bg-white transition-colors cursor-pointer"
              >
                <LogOut size={13} />
              </button>
            )}
          </div>
          {isCollapsed && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onLogout}
                  className="w-full flex items-center justify-center h-8 rounded-lg text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                >
                  <LogOut size={15} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          )}
        </div>
      </aside>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC]">
      <div className="hidden-mobile flex">
        <Sidebar />
      </div>

      {mobileSidebarOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 border-0 p-0"
          />
          <div className="fixed left-0 top-0 bottom-0 z-40 flex">
            <Sidebar forceExpanded />
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="mobile-menu-btn items-center justify-between h-12 px-4 bg-white border-b border-[#E5E7EB] shrink-0">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827]"
          >
            <Menu size={18} />
          </button>
          <span className="text-sm font-semibold text-[#111827]">Foundr</span>
          <div className="w-7" />
        </header>

        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              {pageContent[activeTab] || pageContent['people']}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
