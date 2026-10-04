import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { forwardRef } from 'react'
import clsx from 'clsx'
import { Spinner } from '../Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  isFullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-blue-600 !text-white text-white hover:bg-blue-700 active:bg-blue-800 shadow-[0_4px_14px_rgba(37,99,235,0.28)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.38)] border border-transparent font-semibold',
  secondary:
    'bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300 border border-transparent',
  outline:
    'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent',
  danger:
    'bg-red-600 !text-white text-white hover:bg-red-700 active:bg-red-800 shadow-sm border border-transparent font-semibold',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-[36px] px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-[44px] px-4 text-[13px] gap-2 rounded-lg',
  lg: 'h-[48px] px-5 text-[14px] gap-2.5 rounded-lg',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      isFullWidth = false,
      disabled = false,
      leftIcon,
      rightIcon,
      className,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || isLoading

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={clsx(
          'inline-flex items-center justify-center transition-all cursor-pointer select-none',
          'focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20',
          variantClasses[variant],
          sizeClasses[size],
          isFullWidth && 'w-full',
          isDisabled && 'opacity-65 cursor-not-allowed pointer-events-none shadow-none',
          className,
        )}
        {...props}
      >
        {isLoading && <Spinner size="sm" />}
        {!isLoading && leftIcon && (
          <span className="inline-flex shrink-0 !text-white text-white">{leftIcon}</span>
        )}
        {children && <span className="!text-white text-white font-semibold">{children}</span>}
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0 !text-white text-white">{rightIcon}</span>
        )}
      </button>
    )
  },
)

Button.displayName = 'Button'
