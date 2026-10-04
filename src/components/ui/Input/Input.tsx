import type { InputHTMLAttributes, ReactNode } from 'react'
import { forwardRef } from 'react'
import clsx from 'clsx'

export type InputSize = 'sm' | 'md' | 'lg'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  startIcon?: ReactNode
  endIcon?: ReactNode
  onEndIconClick?: () => void
  inputSize?: InputSize
  containerClassName?: string
}

const sizeClasses: Record<InputSize, { container: string; input: string; startPadding: string; endPadding: string; iconPos: string }> = {
  sm: {
    container: 'text-xs',
    input: 'h-[36px] text-xs px-3',
    startPadding: 'pl-9',
    endPadding: 'pr-9',
    iconPos: 'w-4 h-4',
  },
  md: {
    container: 'text-[13px]',
    input: 'h-[44px] text-[13px] px-3.5',
    startPadding: 'pl-10',
    endPadding: 'pr-10',
    iconPos: 'w-[18px] h-[18px]',
  },
  lg: {
    container: 'text-sm',
    input: 'h-[48px] text-[13.5px] px-4',
    startPadding: 'pl-11',
    endPadding: 'pr-11',
    iconPos: 'w-5 h-5',
  },
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      startIcon,
      endIcon,
      onEndIconClick,
      inputSize = 'md',
      id,
      className,
      containerClassName,
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
    const sz = sizeClasses[inputSize]

    return (
      <div className={clsx('w-full flex flex-col', containerClassName)}>
        {label && (
          <label htmlFor={inputId} className="block mb-1.5 text-xs font-bold text-[#1e3a8a] select-none">
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
        )}

        <div className="relative w-full flex items-center">
          {startIcon && (
            <span
              className={clsx(
                'absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-400 pointer-events-none transition-colors',
                sz.iconPos,
                error && 'text-red-400',
              )}
            >
              {startIcon}
            </span>
          )}

          <input
            id={inputId}
            ref={ref}
            disabled={disabled}
            required={required}
            className={clsx(
              'w-full rounded-lg border bg-white outline-none transition-all placeholder:text-slate-400 text-slate-800',
              sz.input,
              startIcon && sz.startPadding,
              endIcon && sz.endPadding,
              error
                ? 'border-red-300 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                : 'border-slate-300 text-[#1e3a8a] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 hover:border-slate-400',
              disabled && 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed',
              className,
            )}
            {...props}
          />

          {endIcon && (
            <div
              className={clsx(
                'absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center',
                onEndIconClick
                  ? 'cursor-pointer text-slate-400 hover:text-blue-600 p-1 rounded-md hover:bg-blue-50 transition-colors'
                  : 'text-slate-400 pointer-events-none',
              )}
              onClick={onEndIconClick}
              role={onEndIconClick ? 'button' : undefined}
              tabIndex={onEndIconClick ? 0 : undefined}
            >
              {endIcon}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-1.5 text-[11px] font-medium text-red-600 flex items-center gap-1">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>
        )}
      </div>
    )
  },
)

Input.displayName = 'Input'
