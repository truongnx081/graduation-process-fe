import React from 'react'
import type { TableProps, TableColumnType, FormInstance, CheckboxProps } from 'antd'
import type { TableRecordCountFooterProps } from './components'

export type SORT = 'ASC' | 'DESC' | 'NONE'

export interface DynamicFilterDto {
  field: string
  operator?: string
  value?: any
}

export type MultiSort = Array<{
  field: string
  order: SORT
}>

export interface CrossPageSelectionConfig {
  enabled: boolean
  keyField?: string
}

export type TableData<T = any> = T & {
  key?: React.Key
  id?: React.Key
  [key: string]: any
}

export interface TableColumn<T = any> extends Omit<TableColumnType<TableData<T>>, 'children'> {
  showHeaderMenu?: boolean
  centerHeaderTitle?: boolean
  children?: TableColumn<T>[]
  [key: string]: any
}

export interface TableState<T = any> {
  pageIndex?: number
  pageSize?: number
  total?: number
  sortField?: string
  sortType?: SORT
  selectedRowKeys?: React.Key[]
  selectedRows?: TableData<T>[]
  filters?: DynamicFilterDto[]
  [key: string]: any
}

export type CustomTableProps<T = any> = {
  columns: TableColumn<T>[]
  data: TableData<T>[]
  /** Extra classes for the table's own root element (e.g. a `min-h-*` floor). Not needed for `fillHeight` — that wires its own layout. */
  className?: string
  tableFilterForm?: FormInstance
  tableState?: TableState<T>
  headerOffset?: number
  /**
   * Measure the table wrapper's own on-screen position instead of subtracting
   * a static `headerOffset` from `window.innerHeight`.
   */
  fillHeight?: boolean
  loading?: boolean
  autoPagination?: boolean
  noFooter?: boolean
  scroll?: {
    x?: number | true | 'max-content' | 'min-content'
    y?: number | string
  } | false
  isTree?: boolean
  isSelectStrict?: boolean
  /**
   * Keep the caller's row selection when the user pages or sorts.
   */
  preserveSelectionOnTableChange?: boolean
  virtual?: boolean
  /**
   * Widen the columns to fill the container when they add up to less than it.
   */
  fitContainer?: boolean
  /** Fixed row height for Ant virtual list (`listItemHeight`). */
  virtualRowHeight?: number
  rowSelectionType?: 'radio' | 'checkbox'
  exportFileName?: string
  sortMode?: 'local' | 'remote'
  contextMenu?: {
    onRefresh?: (filterForm?: FormInstance) => void
    onExport?: (
      dataSource: readonly TableData<T>[],
      columns: TableColumn<TableData<T>>[],
      summary: (data: readonly TableData<T>[]) => React.ReactNode | boolean
    ) => void
    onFullScreen?: (toggleFullScreen: () => void) => void
  }
  /** Show the ⋮ header context menu on every column. On by default; a column can still override via `showHeaderMenu`. */
  headerMenu?: boolean
  /**
   * Center header titles across the full cell width while sort / ⋮ overlay on the right.
   */
  centerHeaderTitle?: boolean
  emptyText?: React.ReactNode
  onScrollChange?: (event: React.UIEvent<HTMLDivElement, UIEvent>) => void
  /** Infinite scroll: hides pagination, shows total count + optional Show All. */
  infiniteScroll?: Pick<
    TableRecordCountFooterProps,
    | 'totalCount'
    | 'loadedCount'
    | 'onShowAll'
    | 'showAllLoading'
    | 'showAllDisabled'
    | 'isShowAllActive'
    | 'isLoadingAll'
    | 'loadAllProgressPercent'
    | 'onStopLoadAll'
    | 'onCancelLoadAll'
    | 'isCapped'
    | 'isFetchingNextPage'
    | 'loadingVariant'
    | 'compareLoadingVariants'
  >
  onSelectChange?: (
    selectedRowKeys: React.Key[],
    selectedRows: TableData<T>[],
    info?: {
      type?: 'all' | 'none' | 'invert' | 'single' | 'multiple'
    }
  ) => void
  onPaginationChange?: (current: number, pageSize: number) => void
  onSortChange?: (sortField: string | undefined, sortType: SORT | undefined) => void
  onRowClick?: (record: TableData<T>, rowIndex: number) => void
  onRowDoubleClick?: (record: TableData<T>, rowIndex: number) => void
  onFilterTableChange?: (filterValue: DynamicFilterDto[]) => void
  getCheckboxProps?: (record: T) => Partial<Omit<CheckboxProps, 'checked' | 'defaultChecked'>>
  /** Optional custom row props (style, className, etc.) merged with default row handlers */
  onRow?: (record: T, rowIndex?: number) => Record<string, unknown>
  getRowStyle?: (record: TableData<T>, rowIndex: number) => React.CSSProperties
  expandable?: TableProps<TableData<T>>['expandable']
  /** Optional cross-page selection config. When enabled, selection persists across pagination. */
  crossPageSelection?: CrossPageSelectionConfig
  /** When provided, enables multi-column sort. Receives ordered array of sorts. */
  onMultiSortChange?: (sorts: MultiSort) => void
}
