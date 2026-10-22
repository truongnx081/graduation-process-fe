import { useId, useState, type ReactNode } from 'react'
import { Button } from '../Controls'
import { ReloadOutlined, SearchOutlined, UpOutlined, DownOutlined } from '@ant-design/icons'
import styles from './FilterPanel.module.scss'

export interface FilterPanelProps {
  children: ReactNode
  onSearch?: () => void
  onReset?: () => void
  loading?: boolean
  embedded?: boolean
}

export function FilterPanel({ children, onSearch, onReset, loading, embedded = false }: FilterPanelProps) {
  const [collapsed, setCollapsed] = useState(false)
  const contentId = useId()
  return (
    <form aria-label="Tham số lọc" className={`${styles.panel} ${embedded ? styles.embedded : ''}`} onSubmit={(event) => { event.preventDefault(); onSearch?.() }}>
      <div className={styles.heading}>
        <h2 className={styles.collapsedTitle}>Tham số lọc</h2>
        <Button htmlType="button" type="text" size="small" aria-label={collapsed ? 'Mở bộ lọc' : 'Thu gọn bộ lọc'} aria-expanded={!collapsed} aria-controls={contentId} icon={collapsed ? <DownOutlined /> : <UpOutlined />} onClick={() => setCollapsed(!collapsed)}>{collapsed ? 'Mở rộng' : 'Thu gọn'}</Button>
      </div>
      <div id={contentId} className={styles.fields} hidden={collapsed}>{children}</div>
      {!collapsed && (onSearch || onReset) &&
      <div className={styles.actions}>
        {onSearch && <Button htmlType="submit" type="primary" icon={<SearchOutlined />} loading={loading}>Tìm kiếm</Button>}
        {onReset && <Button htmlType="button" icon={<ReloadOutlined />} onClick={onReset}>Đặt lại</Button>}
      </div>}
    </form>
  )
}

export function FilterField({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return <div className={styles.field}><label htmlFor={htmlFor}>{label}</label>{children}</div>
}
