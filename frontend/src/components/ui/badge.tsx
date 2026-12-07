import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { CheckCircle2, HelpCircle, ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border',
  {
    variants: {
      tone: {
        neutral: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
        blue: 'bg-[#EFF4FF] text-[#0044FF] border-[#BFDBFE]',
        emerald: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
        amber: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
        red: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
        purple: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}

export function VerificationBadge({ status }: { status?: string | null }) {
  if (!status || status === 'Unknown') {
    return (
      <Badge tone="neutral">
        <HelpCircle size={10} /> Unknown
      </Badge>
    )
  }
  if (['Verified', 'Publicly listed', 'Provider verified'].includes(status)) {
    return (
      <Badge tone="emerald">
        <ShieldCheck size={10} /> {status}
      </Badge>
    )
  }
  if (status.toLowerCase().includes('simulated')) {
    return <Badge tone="blue">{status}</Badge>
  }
  return (
    <Badge tone="neutral">
      <CheckCircle2 size={10} /> {status}
    </Badge>
  )
}

export function ScorePill({ score }: { score: number }) {
  const tone = score >= 70 ? 'blue' : score >= 50 ? 'amber' : 'neutral'
  return (
    <Badge tone={tone} className="tabular-nums font-semibold">
      {score}% match
    </Badge>
  )
}
