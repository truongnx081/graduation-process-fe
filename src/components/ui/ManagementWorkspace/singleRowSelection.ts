import type { Key } from 'react'
import type { TableProps } from 'antd'

export interface SingleRowSelectionOptions<T> {
  selectedKey?: Key | null
  onSelect: (record: T) => void
  label: (record: T) => string
  disabled?: boolean | ((record: T) => boolean)
  columnWidth?: number
}

/** Same controlled radio behavior for flat and tree grids. Interactive cells keep their own actions. */
export function singleRowSelection<T extends object>({ selectedKey, onSelect, label, disabled = false, columnWidth = 40 }: SingleRowSelectionOptions<T>): Pick<TableProps<T>, 'rowSelection' | 'onRow'> {
  const isDisabled = (record: T) => typeof disabled === 'function' ? disabled(record) : disabled
  const select = (record: T) => { if (!isDisabled(record)) onSelect(record) }
  return {
    rowSelection: {
      type: 'radio',
      columnWidth,
      selectedRowKeys: selectedKey == null ? [] : [selectedKey],
      onSelect: record => select(record),
      getCheckboxProps: record => ({ disabled: isDisabled(record), 'aria-label': label(record) }),
    },
    onRow: record => ({
      onClick: event => {
        if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [role="button"], .ant-radio-wrapper, .ant-checkbox-wrapper, .ant-select')) return
        select(record)
      },
      style: { cursor: isDisabled(record) ? 'default' : 'pointer' },
    }),
  }
}
