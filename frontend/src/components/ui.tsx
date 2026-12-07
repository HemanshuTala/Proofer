import { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

export { Button, buttonVariants, type ButtonProps } from './ui/button'
export { Input, Textarea, inputClass } from './ui/input'
export { Badge, VerificationBadge, ScorePill, type BadgeProps } from './ui/badge'
export { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs'
export { Switch } from './ui/switch'
export { Progress } from './ui/progress'
export { Avatar, AvatarImage, AvatarFallback } from './ui/avatar'
export { Dialog, DialogContent, DialogTrigger, DialogClose, Modal } from './ui/dialog'
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './ui/tooltip'
export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectItem } from './ui/select'
export { Separator } from './ui/separator'

/* ─── Empty state ──────────────────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-10 h-10 rounded-xl bg-[#EFF4FF] text-[#0044FF] flex items-center justify-center mb-3">
        {icon}
      </div>
      <p className="text-sm font-semibold text-[#111827]">{title}</p>
      <p className="text-xs text-[#6B7280] mt-1 max-w-xs leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ─── Alert ────────────────────────────────────────────────── */
export function Alert({
  type = 'info',
  children,
}: {
  type?: 'info' | 'success' | 'warning' | 'error'
  children: ReactNode
}) {
  const styles = {
    info: { bg: 'bg-[#EFF4FF] border-[#BFDBFE]', text: 'text-[#1D4ED8]', Icon: Info },
    success: { bg: 'bg-[#ECFDF5] border-[#A7F3D0]', text: 'text-[#059669]', Icon: CheckCircle2 },
    warning: { bg: 'bg-[#FFFBEB] border-[#FDE68A]', text: 'text-[#D97706]', Icon: AlertCircle },
    error: { bg: 'bg-[#FEF2F2] border-[#FECACA]', text: 'text-[#DC2626]', Icon: AlertCircle },
  }
  const { bg, text, Icon } = styles[type]
  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg border text-xs ${bg} ${text}`}>
      <Icon size={13} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

/* ─── Skeleton ─────────────────────────────────────────────── */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />
}
