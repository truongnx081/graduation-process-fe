import type { Key } from 'react'
import type { TableProps } from 'antd'

export interface SingleRowSelectionOptions<T> {
  selectedKey?: Key | null
  onSelect: (record: T) => void
  label: (record: T) => string
  disabled?: boolean | ((record: T) => boolean)
  /** Kept for existing callers; there is no selection column any more. */
  columnWidth?: number
  /** Field (or function) that gives a row's key, same as the table's rowKey. Defaults to `id`. */
  rowKey?: string | ((record: T) => Key)
}

/**
 * Single selection for flat and tree grids: clicking a row selects it and the row is highlighted
 * (no radio column). Interactive cells keep their own actions.
 */
export function singleRowSelection<T extends object>({ selectedKey, onSelect, label, disabled = false, rowKey = 'id' }: SingleRowSelectionOptions<T>): Pick<TableProps<T>, 'onRow' | 'rowClassName'> {
  const isDisabled = (record: T) => typeof disabled === 'function' ? disabled(record) : disabled
  const select = (record: T) => { if (!isDisabled(record)) onSelect(record) }
  const keyOf = (record: T): Key | undefined => typeof rowKey === 'function' ? rowKey(record) : (record as Record<string, unknown>)[rowKey] as Key | undefined
  const isSelected = (record: T) => selectedKey != null && keyOf(record) === selectedKey
  return {
    rowClassName: record => isSelected(record) ? 'ant-table-row-selected' : '',
    onRow: record => ({
      onClick: event => {
        if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [role="button"], .ant-radio-wrapper, .ant-checkbox-wrapper, .ant-select')) return
        select(record)
      },
      'aria-selected': isSelected(record),
      'aria-label': label(record),
      style: { cursor: isDisabled(record) ? 'default' : 'pointer' },
    }),
  }
}
