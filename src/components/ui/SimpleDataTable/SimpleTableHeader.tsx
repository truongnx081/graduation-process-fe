import React from 'react'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Button, Input, Space } from 'antd'
import styles from './SimpleTableHeader.module.scss'

export interface SimpleTableAction {
  label?: React.ReactNode
  onClick: () => void
}

export interface SimpleTableHeaderProps {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  totalCount?: number
  showTitleCount?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearch?: (value: string) => void
  extraFilters?: React.ReactNode
  primaryAction?: SimpleTableAction
  secondaryActions?: React.ReactNode
  onRefresh?: () => void
  refreshLoading?: boolean
}

export function SimpleTableHeader({
  title,
  subtitle,
  totalCount,
  showTitleCount = false,
  searchPlaceholder = 'Tìm kiếm...',
  searchValue,
  onSearch,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading,
}: SimpleTableHeaderProps) {
  const hasHeader = title || subtitle || onSearch || extraFilters || primaryAction || secondaryActions || onRefresh

  if (!hasHeader) return null

  return (
    <div className={styles.header}>
      <div className={styles.headingBlock}>
        {title && (
          <h2 className={styles.title}>
            {title}
            {showTitleCount && typeof totalCount === 'number' && (
              <span className={styles.count}>({totalCount})</span>
            )}
          </h2>
        )}
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>

      <div className={styles.actions}>
        {secondaryActions}
        {onRefresh && (
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={refreshLoading}>
            Làm mới
          </Button>
        )}
        {primaryAction && (
          <Button type="primary" icon={<PlusOutlined />} onClick={primaryAction.onClick}>
            {primaryAction.label || 'Thêm'}
          </Button>
        )}
      </div>

      {(onSearch || extraFilters) && (
        <div className={styles.filters}>
          {onSearch && (
            <Input
              allowClear
              value={searchValue}
              placeholder={searchPlaceholder}
              onChange={(event) => onSearch(event.target.value)}
              className={styles.searchInput}
            />
          )}
          {extraFilters && <Space className={styles.extraFilters}>{extraFilters}</Space>}
        </div>
      )}
    </div>
  )
}
