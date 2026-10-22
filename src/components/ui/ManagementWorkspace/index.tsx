import type { ReactNode } from 'react'
import { Spin } from '../Controls'
import { FilterPanel } from '../FilterPanel'
import { TableToolbar, type TableToolbarProps } from '../TableToolbar'
import styles from './ManagementWorkspace.module.scss'


export interface ManagementWorkspaceProps {
  title: string
  description?: string
  breadcrumb?: string[]
  filters?: ReactNode
  onSearch?: () => void
  onReset?: () => void
  actions?: NonNullable<TableToolbarProps['actions']>
  selectionLabel?: string
  loading?: boolean
  scrollBody?: boolean
  children: ReactNode
}

/** Compact data workspace: fixed toolbar and filter band, independently scrollable grids. */
export function ManagementWorkspace({ title, filters, onSearch, onReset, actions = [], selectionLabel, loading = false, scrollBody = false, children }: ManagementWorkspaceProps) {
  return (
    <section className={styles.workspace} data-management-workspace aria-label={title}>
      <TableToolbar className={styles.toolbar} extraLeft={<h1 className={styles.pageTitle}>{title}</h1>} selectionLabel={selectionLabel} actions={actions} />
      {filters && <FilterPanel embedded onSearch={onSearch} onReset={onReset} loading={loading}>{filters}</FilterPanel>}
      <div className={styles.body}><Spin spinning={loading} classNames={{ root: styles.content }}><div className={`${styles.contentBody} ${scrollBody ? styles.contentBodyScroll : ''}`}>{children}</div></Spin></div>
    </section>
  )
}

export * from './ManagementPanels'
export * from './singleRowSelection'
