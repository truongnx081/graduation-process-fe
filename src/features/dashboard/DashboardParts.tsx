import type { KeyboardEvent, ReactNode } from 'react'
import { Button, ErrorState, Progress, Skeleton } from '@/components/ui'
import type { GroupStatus, RiskLevel } from '@/services/api/dashboardService'
import {
  RISK_ICONS, RISK_LABELS, STATUS_LABELS, clampPercent, formatDateTime, relativeDeadline,
} from './dashboardUtils'
import styles from './Dashboard.module.scss'

export function Widget({ title, extra, children, className, state }: {
  title: ReactNode
  extra?: ReactNode
  children: ReactNode
  className?: string
  state?: { loading?: boolean; error?: string | null; onRetry?: () => void }
}) {
  return (
    <section className={[styles.widget, className].filter(Boolean).join(' ')}>
      <header className={styles.widgetHead}><h2>{title}</h2>{extra}</header>
      <div className={styles.widgetBody}>
        {state?.loading ? <Skeleton active paragraph={{ rows: 3 }} />
          : state?.error ? <ErrorState message={state.error} onRetry={state.onRetry} />
            : children}
      </div>
    </section>
  )
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className={styles.emptyNote}>{children}</p>
}

export function StatCard({ label, value, tone = 'neutral', active, onClick, hint }: {
  label: string
  value: number | string
  tone?: 'neutral' | 'normal' | 'warning' | 'critical' | 'info'
  active?: boolean
  onClick?: () => void
  hint?: string
}) {
  const body = (
    <>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
      {hint ? <span className={styles.statHint}>{hint}</span> : null}
    </>
  )
  const cls = [styles.stat, styles[`tone_${tone}`], active ? styles.statActive : ''].filter(Boolean).join(' ')
  return onClick
    ? <div role="button" tabIndex={0} className={cls} onClick={onClick} onKeyDown={pressKey(onClick)} aria-pressed={!!active}>{body}</div>
    : <div className={cls}>{body}</div>
}

export const pressKey = (fn: () => void) => (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() }
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return <span className={[styles.badge, styles[`risk_${risk}`]].join(' ')}><span aria-hidden="true">{RISK_ICONS[risk]}</span>{RISK_LABELS[risk]}</span>
}

export function StatusBadge({ status }: { status: GroupStatus }) {
  const tone = status === 'COMPLETED' ? 'NORMAL' : status === 'OVERDUE' ? 'CRITICAL' : status === 'AT_RISK' ? 'WARNING' : 'INFO'
  return <span className={[styles.badge, styles[`risk_${tone}`]].join(' ')}>{STATUS_LABELS[status] ?? status}</span>
}

/** Absolute date plus relative countdown so the deadline is never ambiguous. */
export function DeadlineBadge({ dueAt, now }: { dueAt?: string | null; now: number }) {
  if (!dueAt) return <span className={styles.muted}>Không có hạn</span>
  const rel = relativeDeadline(dueAt, now)
  const days = /^Còn (\d+) ngày$/.exec(rel.text)
  const soon = !rel.overdue && (!days || Number(days[1]) <= 3)
  return (
    <span className={styles.deadline}>
      <time dateTime={dueAt}>{formatDateTime(dueAt)}</time>
      <strong className={rel.overdue ? styles.textCritical : soon ? styles.textWarning : ''}>{rel.text}</strong>
    </span>
  )
}

export function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  const value = clampPercent(percent)
  return (
    <div className={styles.progress} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Tiến độ'}>
      <Progress percent={value} size="small" showInfo />
    </div>
  )
}

export function DashboardHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className={styles.header}>
      <div><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}</div>
      <div className={styles.headerTools}>{children}</div>
    </div>
  )
}

export function LinkButton({ children, onClick, type = 'link' }: { children: ReactNode; onClick: () => void; type?: 'link' | 'primary' | 'default' }) {
  return <Button type={type} size="small" onClick={onClick}>{children}</Button>
}
