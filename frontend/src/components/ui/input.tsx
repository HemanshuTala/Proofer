import * as React from 'react'
import { cn } from '../../lib/utils'

export const inputClass =
  'w-full bg-white border border-[#E5E7EB] rounded-lg px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0044FF] focus:ring-2 focus:ring-[#0044FF]/12 transition-colors'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(inputClass, className)} {...props} />
  )
)
Input.displayName = 'Input'

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(inputClass, 'resize-none', className)} {...props} />
  )
)
Textarea.displayName = 'Textarea'
