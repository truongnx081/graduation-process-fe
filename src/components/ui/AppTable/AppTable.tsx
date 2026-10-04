import { Table as AntTable } from 'antd'
import type { TableProps } from 'antd'
import styles from './AppTable.module.scss'

/** Shared table appearance and selection sizing for every feature grid. */
export function AppTable<T extends object>(props: TableProps<T>) {
  const { className, rowSelection, ...rest } = props
  return <AntTable<T>
    {...rest}
    className={`${styles.table} ${className || ''}`.trim()}
    rowSelection={rowSelection ? { ...rowSelection, columnWidth: 32 } : undefined}
  />
}
