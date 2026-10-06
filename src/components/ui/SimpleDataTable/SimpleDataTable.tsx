import type { MouseEvent, ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Empty } from '../Controls'
import { AppTable as Table } from '../AppTable'
import type { TablePaginationConfig, TableProps } from 'antd'
import { ScrollArea } from '@/components/ui/ScrollArea'
import { SimpleTableFooter } from './SimpleTableFooter'
import { SimpleTableHeader, type SimpleTableAction } from './SimpleTableHeader'
import styles from './SimpleDataTable.module.scss'

const DEFAULT_PAGE_SIZE = 20

export type SimpleDataTableAction = SimpleTableAction

export interface SimpleDataTableProps<T extends object = any>
  extends Omit<TableProps<T>, 'title'> {
  title?: ReactNode
  subtitle?: ReactNode
  totalCount?: number
  searchPlaceholder?: string
  searchValue?: string
  onSearch?: (value: string) => void
  extraFilters?: ReactNode
  primaryAction?: SimpleDataTableAction
  secondaryActions?: ReactNode
  onRefresh?: () => void
  refreshLoading?: boolean
  emptyText?: ReactNode
  onRowClick?: (record: T, index?: number) => void
  remotePagination?: boolean
  /** Bật khi có TableToolbar đứng liền phía trên: bỏ border-top và border-radius trên */
  flat?: boolean
}

export function SimpleDataTable<T extends object = any>({
  title,
  subtitle,
  totalCount,
  searchPlaceholder = 'Tìm kiếm...',
  searchValue,
  onSearch,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading,
  emptyText = 'Không có dữ liệu',
  pagination,
  onRow,
  onRowClick,
  rowClassName,
  className,
  dataSource,
  remotePagination = false,
  flat = false,
  ...tableProps
}: SimpleDataTableProps<T>) {
  const rows = useMemo(() => Array.isArray(dataSource) ? dataSource : [], [dataSource])
  const resolvedTotal = typeof totalCount === 'number' ? totalCount : rows.length
  const paginationConfig = pagination === false ? false : (pagination || {}) as TablePaginationConfig
  const controlledCurrent = paginationConfig !== false ? paginationConfig.current : undefined
  const controlledPageSize = paginationConfig !== false ? paginationConfig.pageSize : undefined
  const paginationDisabled = paginationConfig === false
  const [currentPage, setCurrentPage] = useState(
    paginationConfig === false ? 1 : controlledCurrent || paginationConfig.defaultCurrent || 1
  )
  const [pageSize, setPageSize] = useState(
    paginationConfig === false ? rows.length || DEFAULT_PAGE_SIZE : controlledPageSize || paginationConfig.defaultPageSize || DEFAULT_PAGE_SIZE
  )

  useEffect(() => {
    if (paginationDisabled) return
    if (controlledCurrent) setCurrentPage(controlledCurrent)
  }, [controlledCurrent, paginationDisabled])

  useEffect(() => {
    if (paginationDisabled) return
    if (controlledPageSize) setPageSize(controlledPageSize)
  }, [controlledPageSize, paginationDisabled])

  useEffect(() => {
    if (paginationDisabled || remotePagination || controlledCurrent) return
    setCurrentPage(1)
  }, [searchValue, resolvedTotal, paginationDisabled, remotePagination, controlledCurrent])

  const pagedRows = useMemo(() => {
    if (paginationDisabled || remotePagination || !Array.isArray(dataSource)) return dataSource

    const start = (currentPage - 1) * pageSize
    return rows.slice(start, start + pageSize)
  }, [currentPage, dataSource, pageSize, paginationDisabled, remotePagination, rows])

  const handlePageChange = (page: number, nextPageSize: number) => {
    if (!controlledCurrent) setCurrentPage(page)
    if (!controlledPageSize) setPageSize(nextPageSize)

    if (paginationConfig !== false) {
      paginationConfig.onChange?.(page, nextPageSize)
    }
  }

  const handleOnRow = (record: T, rowIndex?: number) => {
    const originalRowProps = onRow ? onRow(record, rowIndex) : {}
    return {
      ...originalRowProps,
      onClick: (event: MouseEvent<HTMLElement>) => {
        onRowClick?.(record, rowIndex)
        originalRowProps?.onClick?.(event)
      },
      style: {
        cursor: onRowClick ? 'pointer' : 'default',
        ...(originalRowProps?.style || {}),
      },
    }
  }

  return (
    <section data-record-grid className={`${styles.wrapper} ${flat ? styles.flat : ''} ${className || ''}`}>
      <SimpleTableHeader
        title={title}
        subtitle={subtitle}
        totalCount={resolvedTotal}
        searchPlaceholder={searchPlaceholder}
        searchValue={searchValue}
        onSearch={onSearch}
        extraFilters={extraFilters}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
        onRefresh={onRefresh}
        refreshLoading={refreshLoading}
      />

      <ScrollArea direction="both" className={styles.tableScrollArea}>
        <Table<T>
          {...tableProps}
          dataSource={pagedRows}
          size="middle"
          bordered={false}
          pagination={false}
          locale={{
            emptyText: <div className={styles.emptyState}><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} /></div>,
            ...tableProps.locale,
          }}
          onRow={handleOnRow}
          rowClassName={(record, index, indent) => {
            const customClass =
              typeof rowClassName === 'function'
                ? rowClassName(record, index, indent)
                : rowClassName || ''
            return `${styles.row} ${customClass}`.trim()
          }}
          scroll={{ x: 'max-content', ...tableProps.scroll }}
        />
      </ScrollArea>

      {paginationConfig !== false && (
        <SimpleTableFooter
          current={currentPage}
          pageSize={pageSize}
          total={resolvedTotal}
          showSizeChanger={paginationConfig.showSizeChanger !== false}
          pageSizeOptions={[20, 50, 100]}
          onChange={handlePageChange}
        />
      )}
    </section>
  )
}
