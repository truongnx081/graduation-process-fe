import type { ReactNode } from 'react'
import { PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons"
import { Button, Input, Space, Tooltip } from '../Controls'
import styles from "./SimpleTableHeader.module.scss"

export interface SimpleTableAction {
  label?: ReactNode
  onClick: () => void
}

export interface SimpleTableHeaderProps {
  title?: ReactNode
  subtitle?: ReactNode
  totalCount?: number
  showTitleCount?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearch?: (value: string) => void
  extraFilters?: ReactNode
  primaryAction?: SimpleTableAction
  secondaryActions?: ReactNode
  onRefresh?: () => void
  refreshLoading?: boolean
}

export function SimpleTableHeader({
  title,
  subtitle,
  totalCount,
  showTitleCount = false,
  searchPlaceholder = "Tìm kiếm...",
  searchValue,
  onSearch,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading,
}: SimpleTableHeaderProps) {
  const hasTopRow =
    title || subtitle || primaryAction || secondaryActions || onRefresh || (showTitleCount && typeof totalCount === "number")
  const hasFilterRow = onSearch || extraFilters

  if (!hasTopRow && !hasFilterRow) return null

  return (
    <div className={styles.header}>
      {hasTopRow && (
        <div className={styles.topRow}>
          <div className={styles.titleGroup}>
            {title && <span className={styles.title}>{title}</span>}
            {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
            {showTitleCount && typeof totalCount === "number" && (
              <span className={styles.badge}>{totalCount} bản ghi</span>
            )}
          </div>
          <div className={styles.actions}>
            {secondaryActions}
            {onRefresh && (
              <Tooltip title="Làm mới dữ liệu">
                <Button
                  icon={<ReloadOutlined />}
                  onClick={onRefresh}
                  loading={refreshLoading}
                  className={styles.refreshBtn}
                />
              </Tooltip>
            )}
            {primaryAction && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={primaryAction.onClick}
                className={styles.addBtn}
              >
                {primaryAction.label || "Thêm mới"}
              </Button>
            )}
          </div>
        </div>
      )}
      {hasFilterRow && (
        <div className={styles.filterRow}>
          {onSearch && (
            <Input
              allowClear
              prefix={<SearchOutlined />}
              value={searchValue}
              placeholder={searchPlaceholder}
              onChange={(e) => onSearch(e.target.value)}
              className={styles.searchInput}
            />
          )}
          {extraFilters && <Space className={styles.extraFilters}>{extraFilters}</Space>}
        </div>
      )}
    </div>
  )
}
