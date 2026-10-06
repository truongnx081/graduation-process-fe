import type { FC, HTMLAttributes } from 'react'
import { Card as AntCard, type CardProps as AntCardProps } from 'antd'
import clsx from 'clsx'
export interface CardProps extends AntCardProps { interactive?: boolean }
export function CardRoot({ interactive, hoverable, ...props }: CardProps) {
  return <AntCard hoverable={hoverable ?? interactive} {...props} />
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
