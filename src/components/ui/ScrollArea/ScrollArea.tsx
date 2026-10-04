import type { HTMLAttributes } from 'react'
import styles from './ScrollArea.module.scss'

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'vertical' | 'horizontal' | 'both'
}

export function ScrollArea({ direction = 'vertical', className = '', children, ...props }: ScrollAreaProps) {
  return (
    <div className={`${styles.scrollArea} ${styles[direction]} ${className}`.trim()} {...props}>
      {children}
    </div>
  )
}
