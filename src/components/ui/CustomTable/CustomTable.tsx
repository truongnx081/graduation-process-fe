import type { CSSProperties, JSX, Key, MouseEvent, MouseEventHandler, ReactNode } from 'react'
import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { Dropdown, Empty } from '../Controls'
import { AppTable as Table } from '../AppTable'
import type { TableProps, MenuProps } from 'antd'
import {
  DotsThreeVertical,
  SortAscending,
  SortDescending,
  ArrowsDownUp,
} from '@phosphor-icons/react'
import type {
  CustomTableProps,
  TableData,
  SORT,
} from './types'
import { TableRecordCountFooter } from './components'
import styles from './CustomTable.module.scss'

export const CustomTable = <T extends Record<string, any>>({
  columns = [],
  data = [],
  className = '',
  tableState,
  headerOffset = 0,
  fillHeight = false,
  loading = false,
  autoPagination = true,
  noFooter = false,
  scroll,
  isTree = false,
  isSelectStrict = false,
  preserveSelectionOnTableChange = false,
  virtual = false,
  fitContainer = false,
  virtualRowHeight = 40,
  rowSelectionType,
  sortMode = 'local',
  headerMenu = true,
  centerHeaderTitle = true,
  emptyText,
  onScrollChange,
  infiniteScroll,
  onSelectChange,
  onPaginationChange,
  onSortChange,
  onRowClick,
  onRowDoubleClick,
  getCheckboxProps,
  onRow: customOnRow,
  getRowStyle,
  expandable,
  crossPageSelection,
  onMultiSortChange,
}: CustomTableProps<T>): JSX.Element => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [calculatedScrollY, setCalculatedScrollY] = useState<number | undefined>(undefined)

  // Pagination state (fallback to local if not provided by tableState)
  const [currentPage, setCurrentPage] = useState<number>(tableState?.pageIndex || 1)
  const [pageSize, setPageSize] = useState<number>(tableState?.pageSize || 10)

  // Selection state
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>(
    tableState?.selectedRowKeys || []
  )

  // Current Sort
  const [currentSortField, setCurrentSortField] = useState<string | undefined>(
    tableState?.sortField
  )
  const [currentSortType, setCurrentSortType] = useState<SORT | undefined>(
    tableState?.sortType
  )

  // Sync with tableState props
  useEffect(() => {
    if (tableState?.pageIndex !== undefined) setCurrentPage(tableState.pageIndex)
    if (tableState?.pageSize !== undefined) setPageSize(tableState.pageSize)
    if (tableState?.selectedRowKeys !== undefined) setSelectedRowKeys(tableState.selectedRowKeys)
    if (tableState?.sortField !== undefined) setCurrentSortField(tableState.sortField)
    if (tableState?.sortType !== undefined) setCurrentSortType(tableState.sortType)
  }, [tableState])

  // ================= FILL HEIGHT CALCULATION =================
  const updateScrollHeight = useCallback(() => {
    if (!fillHeight || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const footerHeight = noFooter || infiniteScroll ? 0 : 54
    const availableHeight = window.innerHeight - rect.top - (headerOffset || 0) - footerHeight - 20
    setCalculatedScrollY(Math.max(160, availableHeight))
  }, [fillHeight, headerOffset, noFooter, infiniteScroll])

  useEffect(() => {
    if (!fillHeight) return
    updateScrollHeight()
    window.addEventListener('resize', updateScrollHeight)
    return () => window.removeEventListener('resize', updateScrollHeight)
  }, [fillHeight, updateScrollHeight])

  // ================= DATA PROCESSING =================
  // Ensure each row has a stable key
  const processedData = useMemo(() => {
    return data.map((item, index) => {
      const key = item.key ?? item.id ?? item.code ?? `row-${index}`
      return {
        ...item,
        key,
      } as TableData<T>
    })
  }, [data])

  // Local sorting if sortMode === 'local'
  const sortedData = useMemo(() => {
    if (sortMode !== 'local' || !currentSortField || !currentSortType || currentSortType === 'NONE') {
      return processedData
    }
    return [...processedData].sort((a, b) => {
      const valA = a[currentSortField]
      const valB = b[currentSortField]
      if (valA === valB) return 0
      if (valA === null || valA === undefined) return 1
      if (valB === null || valB === undefined) return -1
      const comp = valA > valB ? 1 : -1
      return currentSortType === 'ASC' ? comp : -comp
    })
  }, [processedData, sortMode, currentSortField, currentSortType])

  // Paginated data if autoPagination is enabled and not infinite scroll
  const displayData = useMemo(() => {
    if (!autoPagination || infiniteScroll) {
      return sortedData
    }
    const start = (currentPage - 1) * pageSize
    return sortedData.slice(start, start + pageSize)
  }, [sortedData, autoPagination, infiniteScroll, currentPage, pageSize])

  // Total count
  const totalRecords = tableState?.total ?? processedData.length

  // ================= SORT HANDLER =================
  const handleSort = useCallback((field: string, type: SORT) => {
    setCurrentSortField(field)
    setCurrentSortType(type)
    if (onSortChange) {
      onSortChange(field, type)
    }
    if (onMultiSortChange) {
      onMultiSortChange([{ field, order: type }])
    }
  }, [onMultiSortChange, onSortChange])

  // ================= COLUMN HEADER CONTEXT MENU =================
  const enhancedColumns = useMemo(() => {
    return columns.map((col) => {
      const fieldKey = String(col.dataIndex || col.key || '')
      const isSortedAsc = currentSortField === fieldKey && currentSortType === 'ASC'
      const isSortedDesc = currentSortField === fieldKey && currentSortType === 'DESC'

      const shouldShowMenu = headerMenu && col.showHeaderMenu !== false && fieldKey

      const menuItems: MenuProps['items'] = [
        {
          key: 'sort-asc',
          icon: <SortAscending size={14} />,
          label: 'Sắp xếp tăng dần (A → Z)',
          onClick: () => handleSort(fieldKey, 'ASC'),
        },
        {
          key: 'sort-desc',
          icon: <SortDescending size={14} />,
          label: 'Sắp xếp giảm dần (Z → A)',
          onClick: () => handleSort(fieldKey, 'DESC'),
        },
        {
          key: 'sort-clear',
          icon: <ArrowsDownUp size={14} />,
          label: 'Bỏ sắp xếp',
          disabled: !isSortedAsc && !isSortedDesc,
          onClick: () => handleSort(fieldKey, 'NONE'),
        },
      ]

      const isCentered = centerHeaderTitle || col.centerHeaderTitle

      return {
        ...col,
        title: (
          <div className={`${styles.headerTitleWrap} ${isCentered ? styles.centerTitle : ''}`}>
            <span className={styles.headerTitleText}>{col.title as ReactNode}</span>
            {shouldShowMenu && (
              <span className={styles.headerActions}>
                {isSortedAsc && <SortAscending size={13} color="#0051d5" />}
                {isSortedDesc && <SortDescending size={13} color="#0051d5" />}
                <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
                  <span className={styles.headerMenuBtn} onClick={(e) => e.stopPropagation()}>
                    <DotsThreeVertical size={14} weight="bold" />
                  </span>
                </Dropdown>
              </span>
            )}
          </div>
        ),
      }
    })
  }, [columns, headerMenu, centerHeaderTitle, currentSortField, currentSortType, handleSort])

  // ================= ROW SELECTION CONFIG =================
  const rowSelection = useMemo(() => {
    if (!rowSelectionType) return undefined

    return {
      type: rowSelectionType,
      selectedRowKeys,
      preserveSelectedRowKeys: preserveSelectionOnTableChange || crossPageSelection?.enabled,
      checkStrictly: isSelectStrict,
      getCheckboxProps,
      onChange: (
        newSelectedRowKeys: Key[],
        selectedRows: TableData<T>[],
        info: { type?: 'all' | 'none' | 'invert' | 'single' | 'multiple' }
      ) => {
        setSelectedRowKeys(newSelectedRowKeys)
        if (onSelectChange) {
          onSelectChange(newSelectedRowKeys, selectedRows, info)
        }
      },
    }
  }, [
    rowSelectionType,
    selectedRowKeys,
    preserveSelectionOnTableChange,
    crossPageSelection,
    isSelectStrict,
    getCheckboxProps,
    onSelectChange,
  ])

  // ================= ON ROW HANDLER =================
  const handleOnRow = (record: TableData<T>, rowIndex?: number) => {
    const customProps = customOnRow ? customOnRow(record as unknown as T, rowIndex) : {}
    const rowStyle = getRowStyle ? getRowStyle(record, rowIndex ?? 0) : {}

    return {
      ...customProps,
      style: { ...rowStyle, ...(customProps.style as CSSProperties) },
      onClick: (event: MouseEvent) => {
        if (onRowClick) {
          onRowClick(record, rowIndex ?? 0)
        }
        if (customProps.onClick) {
          ;(customProps.onClick as MouseEventHandler)(event)
        }
      },
      onDoubleClick: (event: MouseEvent) => {
        if (onRowDoubleClick) {
          onRowDoubleClick(record, rowIndex ?? 0)
        }
        if (customProps.onDoubleClick) {
          ;(customProps.onDoubleClick as MouseEventHandler)(event)
        }
      },
    }
  }

  // ================= PAGINATION CHANGE =================
  const handlePageChange = (page: number, size: number) => {
    setCurrentPage(page)
    setPageSize(size)
    if (onPaginationChange) {
      onPaginationChange(page, size)
    }
  }

  // Effective scroll prop
  const effectiveScroll = useMemo(() => {
    if (scroll === false) return undefined
    const base = scroll || {}
    const y = base.y !== undefined ? base.y : fillHeight ? calculatedScrollY : undefined
    const x = base.x !== undefined ? base.x : fitContainer ? '100%' : 'max-content'
    return { ...base, x, y }
  }, [scroll, fillHeight, calculatedScrollY, fitContainer])

  return (
    <div
      ref={containerRef}
      className={`${styles.customTableWrapper} ${fillHeight ? styles.fillHeight : ''} ${
        fitContainer ? styles.fitContainer : ''
      } ${className}`}
    >
      <Table<TableData<T>>
        columns={enhancedColumns as TableProps<TableData<T>>['columns']}
        dataSource={displayData}
        loading={loading}
        rowSelection={rowSelection}
        onRow={handleOnRow}
        pagination={false}
        scroll={effectiveScroll}
        expandable={expandable}
        childrenColumnName={isTree ? 'children' : undefined}
        onScroll={onScrollChange as any}
        virtual={virtual}
        style={{ minHeight: virtual ? virtualRowHeight * 5 : undefined }}
        locale={{
          emptyText: emptyText || (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Không có dữ liệu hiển thị"
            />
          ),
        }}
      />

      {/* Standard Record Count & Pagination Footer */}
      {!noFooter && (
        <TableRecordCountFooter
          totalCount={totalRecords}
          loadedCount={infiniteScroll?.loadedCount ?? displayData.length}
          current={currentPage}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          isInfinite={Boolean(infiniteScroll)}
          {...infiniteScroll}
        />
      )}
    </div>
  )
}

export default CustomTable
