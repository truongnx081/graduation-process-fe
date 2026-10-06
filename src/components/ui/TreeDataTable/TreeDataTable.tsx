import type { Key, ReactNode } from 'react'
import { useMemo, useState } from "react"
import { Empty } from "../Controls"
import { AppTable as Table } from '../AppTable'
import type { TableProps } from "antd"
import { ScrollArea } from "@/components/ui/ScrollArea"
import { SimpleTableFooter } from "@/components/ui/SimpleDataTable/SimpleTableFooter"
import { SimpleTableHeader } from "@/components/ui/SimpleDataTable/SimpleTableHeader"
import type { SimpleTableAction } from "@/components/ui/SimpleDataTable/SimpleTableHeader"
import styles from "./TreeDataTable.module.scss"

export type { SimpleTableAction }

export interface TreeDataTableProps<T extends object = any>
  extends Omit<TableProps<T>, "title"> {
  title?: ReactNode
  subtitle?: ReactNode
  totalCount?: number
  searchPlaceholder?: string
  searchValue?: string
  onSearch?: (value: string) => void
  extraFilters?: ReactNode
  primaryAction?: SimpleTableAction
  secondaryActions?: ReactNode
  onRefresh?: () => void
  refreshLoading?: boolean
  emptyText?: ReactNode
  defaultExpandAll?: boolean
  countLabel?: string
  flat?: boolean
  className?: string
}

/** Dem so luong tat ca node (ke ca nested) */
function flattenTree<T extends { children?: T[] }>(items: T[]): T[] {
  const result: T[] = []
  for (const item of items) {
    result.push(item)
    if (item.children && item.children.length > 0) {
      result.push(...flattenTree(item.children))
    }
  }
  return result
}

/**
 * Xoa children: [] (mang rong) de antd Table tu dong an icon expand cho leaf nodes.
 * Neu children la undefined hoac khong co phan tu, bo thuoc tinh children di.
 */
function cleanChildren<T extends { children?: T[] }>(items: T[]): T[] {
  return items.map((item) => {
    if (!item.children || item.children.length === 0) {
      const { children: _c, ...rest } = item as any
      return rest as T
    }
    return { ...item, children: cleanChildren(item.children) }
  })
}

export function TreeDataTable<T extends object = any>({
  title,
  subtitle,
  totalCount,
  searchPlaceholder = "Tim kiem...",
  searchValue,
  onSearch,
  extraFilters,
  primaryAction,
  secondaryActions,
  onRefresh,
  refreshLoading,
  emptyText = "Khong co du lieu",
  defaultExpandAll = true,
  countLabel = 'bản ghi',
  className = "",
  flat = false,
  dataSource,
  pagination,
  rowClassName,
  expandable,
  ...tableProps
}: TreeDataTableProps<T>) {
  const rows = useMemo(() => Array.isArray(dataSource) ? dataSource : [], [dataSource])

  // Xoa empty children de an expand icon cho leaf nodes
  const cleanedRows = useMemo(() => cleanChildren(rows as any[]), [rows])

  const resolvedTotal =
    typeof totalCount === "number"
      ? totalCount
      : flattenTree(rows as any[]).length

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const visiblePage = Math.min(currentPage, Math.max(1, Math.ceil(rows.length / pageSize)))
  const visibleRows = pagination === false ? cleanedRows : cleanedRows.slice((visiblePage - 1) * pageSize, visiblePage * pageSize)

  const defaultExpandedKeys = useMemo(() => {
    if (!defaultExpandAll) return []
    const keys: Key[] = []
    const collect = (items: any[]) => {
      for (const item of items) {
        if (item.children && item.children.length > 0) {
          const k = tableProps.rowKey
          keys.push(typeof k === "string" ? item[k] : item.id ?? item.key)
          collect(item.children)
        }
      }
    }
    collect(rows)
    return keys
  }, [rows, defaultExpandAll, tableProps.rowKey])

  return (
    <section data-record-grid
      className={[styles.wrapper, flat ? styles.flat : "", className]
        .filter(Boolean)
        .join(" ")}
    >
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
          dataSource={visibleRows as T[]}
          size="middle"
          bordered={false}
          pagination={false}
          expandable={{
            defaultExpandedRowKeys: defaultExpandedKeys,
            indentSize: 20,
            ...expandable,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={emptyText}
              />
            ),
            ...tableProps.locale,
          }}
          rowClassName={(record, index, indent) => {
            const custom =
              typeof rowClassName === "function"
                ? rowClassName(record, index, indent)
                : rowClassName || ""
            return [styles.row, custom].filter(Boolean).join(" ")
          }}
          scroll={{ x: "max-content", ...tableProps.scroll }}
        />
      </ScrollArea>

      {pagination !== false && (
        <SimpleTableFooter
          current={visiblePage}
          pageSize={pageSize}
          total={rows.length}
          countLabel={countLabel}
          showSizeChanger
          pageSizeOptions={[20, 50, 100]}
          onChange={(page, size) => {
            setCurrentPage(page)
            setPageSize(size)
            if (pagination && typeof pagination === 'object') pagination.onChange?.(page, size)
          }}
        />
      )}
    </section>
  )
}
