import React from 'react'
import styles from './PageLayout.module.scss'

type DivProps = React.HTMLAttributes<HTMLDivElement>

interface PageContainerProps extends DivProps {
  compact?: boolean
}

export function PageContainer({ compact = false, className = '', children, ...props }: PageContainerProps) {
  return (
    <div
      className={`${styles.pageContainer} ${compact ? styles.compact : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  )
}

export function ContentCard({ className = '', children, ...props }: DivProps) {
  return (
    <div className={`${styles.contentCard} ${className}`.trim()} {...props}>
      {children}
    </div>
  )
}
