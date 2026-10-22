import type { ReactNode } from 'react'
import styles from './ContentColumns.module.scss'

/** Natural-height content columns; unlike record grids, short panels never stretch to viewport height. */
export function ContentColumns({ children }: { children: ReactNode }) {
  return <div className={styles.columns}>{children}</div>
}

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className={styles.formGrid}>{children}</div>
}
