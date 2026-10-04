import type { ReactNode } from 'react'
import styles from './ManagementWorkspace.module.scss'

export function ManagementSplitPane({ left, right, leftLabel, rightLabel }: { left: ReactNode; right: ReactNode; leftLabel: string; rightLabel: string }) {
  return <div className={styles.split}><section className={styles.pane} aria-label={leftLabel}>{left}</section><section className={styles.pane} aria-label={rightLabel}>{right}</section></div>
}

export function ManagementPanel({ title, status, notice, tabs, children }: { title: ReactNode; status?: ReactNode; notice?: ReactNode; tabs?: ReactNode; children: ReactNode }) {
  return <div className={styles.panel}><div className={styles.panelHeader}><strong>{title}</strong>{status && <span>{status}</span>}</div>{notice && <div className={styles.panelNotice}>{notice}</div>}{tabs && <div className={styles.panelTabs}>{tabs}</div>}<div className={styles.panelContent}>{children}</div></div>
}
