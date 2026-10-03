import React from 'react'
import { Space, Input, Button, Badge, Typography, Tooltip, Alert } from 'antd'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons'
import styles from './DataTable.module.scss'

const { Title, Text } = Typography

export interface DataTablePrimaryAction {
  label: React.ReactNode
  icon?: React.ReactNode
  onClick: () => void
  disabled?: boolean
  loading?: boolean
  type?: 'primary' | 'default' | 'dashed' | 'link' | 'text'
}

export interface DataTableHeaderProps {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  totalCount?: number
  // Search
  searchPlaceholder?: string
  searchValue?: string
  onSearch?: (value: string) => void
  // Filters
  extraFilters?: React.ReactNode
  // Primary / Secondary Actions
  primaryAction?: DataTablePrimaryAction
  secondaryActions?: React.ReactNode
  // Refresh
  onRefresh?: () => void
  refreshLoading?: boolean
  // Batch Actions
  selectedCount?: number
  batchActions?: React.ReactNode
  onClearSelection?: () => void
}

export const DataTableHeader: React.FC<DataTableHeaderProps> = ({
  title,
  subtitle,
  totalCount,
  searchPlaceholder = 'Tìm kiếm nhanh...',
  searchValue,
  onSearch,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading = false,
  selectedCount = 0,
  batchActions,
  onClearSelection,
}) => {
  return (
    <div className={styles.tableHeaderContainer}>
      {/* Top row: Title & Primary Actions */}
      <div className={styles.topRow}>
        <div className={styles.titleSection}>
          {title && (
            <div className={styles.titleWrap}>
              {typeof title === 'string' ? (
                <Title level={4} className={styles.title}>
                  {title}
                </Title>
              ) : (
                <div className={styles.customTitle}>{title}</div>
              )}
              {typeof totalCount === 'number' && (
                <Badge
                  count={totalCount}
                  overflowCount={9999}
                  className={styles.totalBadge}
                  style={{ backgroundColor: '#eff6ff', color: '#0051d5', border: '1px solid #bfdbfe' }}
                />
              )}
            </div>
          )}
          {subtitle && (
            <Text type="secondary" className={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </div>

        <div className={styles.actionSection}>
          <Space wrap size="middle">
            {secondaryActions}

            {onRefresh && (
              <Tooltip title="Làm mới dữ liệu">
                <Button
                  icon={<ReloadOutlined spin={refreshLoading} />}
                  onClick={onRefresh}
                  loading={refreshLoading}
                  className={styles.refreshBtn}
                />
              </Tooltip>
            )}

            {primaryAction && (
              <Button
                type={primaryAction.type || 'primary'}
                icon={primaryAction.icon || <PlusOutlined />}
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled}
                loading={primaryAction.loading}
                className={styles.primaryBtn}
              >
                {primaryAction.label}
              </Button>
            )}
          </Space>
        </div>
      </div>

      {/* Middle row: Search & Filter Toolbar */}
      {(onSearch || extraFilters) && (
        <div className={styles.filterRow}>
          <div className={styles.searchWrap}>
            {onSearch && (
              <Input
                placeholder={searchPlaceholder}
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                value={searchValue}
                onChange={(e) => onSearch(e.target.value)}
                allowClear
                className={styles.searchInput}
              />
            )}
          </div>

          {extraFilters && (
            <div className={styles.filtersWrap}>
              <Space wrap size="small">
                {extraFilters}
              </Space>
            </div>
          )}
        </div>
      )}

      {/* Bottom row: Batch Actions when rows selected */}
      {selectedCount > 0 && (
        <div className={styles.selectionBar}>
          <Alert
            message={
              <div className={styles.selectionContent}>
                <Space>
                  <span>
                    Đang chọn <strong>{selectedCount}</strong> bản ghi
                  </span>
                  {onClearSelection && (
                    <Button
                      type="link"
                      size="small"
                      icon={<CloseCircleOutlined />}
                      onClick={onClearSelection}
                      style={{ padding: 0 }}
                    >
                      Bỏ chọn
                    </Button>
                  )}
                </Space>
                {batchActions && <Space size="small">{batchActions}</Space>}
              </div>
            }
            type="info"
            showIcon
            className={styles.selectionAlert}
          />
        </div>
      )}
    </div>
  )
}
