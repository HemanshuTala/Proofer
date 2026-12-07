import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-all duration-150 disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0044FF]/30',
  {
    variants: {
      variant: {
        primary: 'bg-[#0044FF] text-white hover:bg-[#0036CC] shadow-xs',
        secondary: 'bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] hover:border-[#D1D5DB]',
        soft: 'bg-[#EFF4FF] text-[#0044FF] hover:bg-[#DBEAFE]',
        ghost: 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]',
        danger: 'bg-white text-[#DC2626] border border-[#FECACA] hover:bg-[#FEF2F2]',
        outline: 'border border-[#0044FF] text-[#0044FF] bg-white hover:bg-[#EFF4FF]',
      },
      size: {
        xs: 'h-7 px-2.5 text-[11px]',
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-[13px]',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
)
Button.displayName = 'Button'

export { buttonVariants }
