import type { MouseEvent, ReactNode } from 'react'
import { Empty, Card } from '../Controls'
import { AppTable as Table } from '../AppTable'
import type { TableProps, TablePaginationConfig } from 'antd'
import { InboxOutlined } from '@ant-design/icons'
import { DataTableHeader, type DataTableHeaderProps } from './DataTableHeader'
import styles from './DataTable.module.scss'

export interface DataTableProps<T extends object = any> extends Omit<TableProps<T>, 'title'> {
  // Integrated Header configuration
  headerProps?: DataTableHeaderProps
  // Standalone header shortcuts
  title?: ReactNode
  subtitle?: ReactNode
  totalCount?: number
  onSearch?: (value: string) => void
  searchPlaceholder?: string
  searchValue?: string
  extraFilters?: ReactNode
  primaryAction?: DataTableHeaderProps['primaryAction']
  secondaryActions?: ReactNode
  onRefresh?: () => void
  refreshLoading?: boolean
  selectedCount?: number
  batchActions?: ReactNode
  onClearSelection?: () => void

  // Card container wrapper
  wrapWithCard?: boolean
  cardTitle?: ReactNode
  cardExtra?: ReactNode

  // Row convenience
  onRowClick?: (record: T, index?: number) => void

  // Custom empty text
  emptyText?: ReactNode
}

export function DataTable<T extends object = any>({
  headerProps,
  title,
  subtitle,
  totalCount,
  onSearch,
  searchPlaceholder,
  searchValue,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading,
  selectedCount,
  batchActions,
  onClearSelection,
  wrapWithCard = false,
  cardTitle,
  cardExtra,
  onRowClick,
  emptyText = 'Không tìm thấy bản ghi nào',
  pagination,
  onRow,
  rowClassName,
  className,
  ...tableProps
}: DataTableProps<T>) {
  // Compute header configuration
  const mergedHeaderProps: DataTableHeaderProps | null = headerProps || (
    title || onSearch || primaryAction || secondaryActions || extraFilters || onRefresh
      ? {
          title,
          subtitle,
          totalCount: typeof totalCount === 'number' ? totalCount : (Array.isArray(tableProps.dataSource) ? tableProps.dataSource.length : undefined),
          onSearch,
          searchPlaceholder,
          searchValue,
          extraFilters,
          primaryAction,
          secondaryActions,
          onRefresh,
          refreshLoading,
          selectedCount,
          batchActions,
          onClearSelection,
        }
      : null
  )

  // Standardized default pagination configuration
  const mergedPagination: TablePaginationConfig | false =
    pagination === false
      ? false
      : {
          showSizeChanger: true,
          showQuickJumper: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          defaultPageSize: 10,
          showTotal: (total, range) => (
            <span style={{ color: '#64748b', fontSize: 13 }}>
              Hiển thị <strong>{range[0]}-{range[1]}</strong> trên tổng số <strong>{total}</strong> bản ghi
            </span>
          ),
          ...pagination,
        }

  // Row click handler
  const handleOnRow = (record: T, rowIndex?: number) => {
    const originalRowProps = onRow ? onRow(record, rowIndex) : {}
    return {
      ...originalRowProps,
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (onRowClick) {
          onRowClick(record, rowIndex)
        }
        if (originalRowProps?.onClick) {
          originalRowProps.onClick(event)
        }
      },
      style: {
        cursor: onRowClick ? 'pointer' : 'default',
        ...(originalRowProps?.style || {}),
      },
    }
  }

  // Custom empty component
  const defaultLocale = {
    emptyText: (
      <Empty
        image={<InboxOutlined style={{ fontSize: 44, color: '#cbd5e1' }} />}
        description={
          <span style={{ color: '#94a3b8', fontSize: 14 }}>
            {emptyText}
          </span>
        }
        style={{ padding: '32px 0' }}
      />
    ),
    ...tableProps.locale,
  }

  const tableElement = (
    <div className={`${styles.dataTableWrapper} ${className || ''}`}>
      {mergedHeaderProps && <DataTableHeader {...mergedHeaderProps} />}
      <Table<T>
        bordered
        size="middle"
        locale={defaultLocale}
        pagination={mergedPagination}
        onRow={handleOnRow}
        rowClassName={(record, index, indent) => {
          const customClass =
            typeof rowClassName === 'function'
              ? rowClassName(record, index, indent)
              : rowClassName || ''
          return `${styles.tableRow} ${customClass}`.trim()
        }}
        scroll={{ x: 'max-content' }}
        {...tableProps}
      />
    </div>
  )

  if (wrapWithCard) {
    return (
      <Card
        title={cardTitle}
        extra={cardExtra}
        className={styles.tableCard}
        bodyStyle={{ padding: '16px 20px' }}
      >
        {tableElement}
      </Card>
    )
  }

  return tableElement
}
