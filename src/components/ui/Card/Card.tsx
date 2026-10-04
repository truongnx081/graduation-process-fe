import type { FC, HTMLAttributes } from 'react'
import clsx from 'clsx'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
}

export const Card: FC<CardProps> = ({ interactive, className, children, ...props }) => {
  return (
    <div
      className={clsx(
        'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200',
        interactive && 'cursor-pointer hover:shadow-md hover:border-slate-300',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export const CardHeader: FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={clsx('p-6 border-b border-slate-200', className)} {...props}>
    {children}
  </div>
)

export const CardBody: FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={clsx('p-6', className)} {...props}>
    {children}
  </div>
)

export const CardFooter: FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={clsx('px-6 py-4 bg-slate-50 border-t border-slate-200', className)} {...props}>
    {children}
  </div>
)
