import type { FC, HTMLAttributes } from 'react'
import clsx from 'clsx'

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'w-4 h-4 border-2',
  md: 'w-5 h-5 border-2',
  lg: 'w-6 h-6 border-[2.5px]',
}

export const Spinner: FC<SpinnerProps> = ({ size = 'md', className, ...props }) => {
  return (
    <span
      className={clsx(
        'inline-block animate-spin rounded-full border-current border-t-transparent shrink-0',
        sizeClasses[size],
        className,
      )}
      role="status"
      aria-label="Đang tải..."
      {...props}
    />
  )
}
