import { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function PageFade({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerList({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.04 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function GeneratingGridPulse() {
  return (
    <div className="grid grid-cols-3 gap-0.5 w-3.5 h-3.5" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <motion.span
          key={i}
          className="rounded-[1px] bg-[#0044FF]"
          animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1, 0.85] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.08 }}
        />
      ))}
    </div>
  )
}

export function DraftsLoadingSkeleton() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="h-6 w-36 skeleton rounded-lg" />
        <div className="h-8 w-56 skeleton rounded-lg" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4">
        <div className="h-[460px] skeleton rounded-2xl" />
        <div className="h-[460px] skeleton rounded-2xl" />
      </div>
    </div>
  )
}

export function CalendarLoadingSkeleton() {
  return (
    <div className="p-5 space-y-4">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
        <div className="grid grid-cols-7 gap-3 mb-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-4 skeleton rounded" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-3">
          {Array.from({ length: 28 }).map((_, i) => (
            <div key={i} className="h-24 skeleton rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
