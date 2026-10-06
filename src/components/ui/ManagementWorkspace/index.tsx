import { useId, useState, type ReactNode } from 'react'
import { Button, Spin } from '../Controls'
import { DownOutlined, ReloadOutlined, SearchOutlined, UpOutlined } from '@ant-design/icons'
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
export function ManagementWorkspace({ title, description, filters, onSearch, onReset, actions = [], selectionLabel, loading = false, scrollBody = false, children }: ManagementWorkspaceProps) {
  const [collapsed, setCollapsed] = useState(false)
  const filterId = useId()
  return (
    <section className={styles.workspace} data-management-workspace aria-label={title}>
      {description && <p className={styles.description}>{description}</p>}
      {(filters || actions.length > 0) && <TableToolbar className={styles.toolbar} selectionLabel={selectionLabel} extraLeft={filters && <Button size="small" aria-label={collapsed ? 'Mở bộ lọc' : 'Thu gọn bộ lọc'} aria-expanded={!collapsed} aria-controls={filterId} icon={collapsed ? <DownOutlined /> : <UpOutlined />} onClick={() => setCollapsed(!collapsed)}>{collapsed ? 'Mở bộ lọc' : 'Thu gọn bộ lọc'}</Button>} actions={[
        ...(onSearch ? [{ key: 'search', content: <Button size="small" type="primary" icon={<SearchOutlined />} loading={loading} onClick={onSearch}>Tìm kiếm</Button> }] : []),
        ...(onReset ? [{ key: 'reset', content: <Button size="small" icon={<ReloadOutlined />} onClick={onReset}>Đặt lại</Button> }] : []),
        ...actions,
      ]} />}
      {filters && <form id={filterId} className={styles.filters} hidden={collapsed} onSubmit={event => { event.preventDefault(); onSearch?.() }}>{filters}</form>}
      <div className={styles.body}><Spin spinning={loading} classNames={{ root: styles.content }}><div className={`${styles.contentBody} ${scrollBody ? styles.contentBodyScroll : ''}`}>{children}</div></Spin></div>
    </section>
  )
}

export * from './ManagementPanels'
export * from './singleRowSelection'
