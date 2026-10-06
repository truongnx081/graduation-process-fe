import type { ReactNode } from 'react'
import { Avatar } from '../Controls'
import styles from './AdminUI.module.scss'

export interface PageHeaderProps {
  title: string
  description?: string
  context?: string
  actions?: ReactNode
  icon?: ReactNode
}

export function PageHeader({ title, description, context, actions, icon }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headingGroup}>
        {context && <div className={styles.context}>{context}</div>}
        <div className={styles.titleRow}>
          {icon && <span className={styles.pageIcon}>{icon}</span>}
          <h1>{title}</h1>
        </div>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}

export function PageStats({ items }: { items: { label: string; value: number }[] }) {
  return <dl className={styles.stats}>{items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
}

export function EntityCell({ name, description, avatar = false }: { name: string; description?: string; avatar?: boolean }) {
  return (
    <div className={styles.entity}>
      {avatar && <Avatar className={styles.avatar} size={36}>{name.trim().charAt(0).toLocaleUpperCase('vi')}</Avatar>}
      <div>
        <span className={styles.name}>{name}</span>
        {description && <span className={styles.description}>{description}</span>}
      </div>
    </div>
  )
}

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'success' | 'warning' | 'danger' | 'neutral' }) {
  return (
    <span className={`${styles.status} ${styles[tone]}`}>
      <span aria-hidden="true" className={styles.dot} />
      {children}
    </span>
  )
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      <div>{children}</div>
    </section>
  )
}
