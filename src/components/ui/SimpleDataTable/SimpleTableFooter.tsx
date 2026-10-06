import { Pagination } from '../Controls'
import styles from './SimpleTableFooter.module.scss'

export interface SimpleTableFooterProps {
  current: number
  pageSize: number
  total: number
  countLabel?: string
  showSizeChanger?: boolean
  pageSizeOptions?: number[]
  onChange: (page: number, pageSize: number) => void
}

export function SimpleTableFooter({
  current,
  pageSize,
  total,
  countLabel = 'bản ghi',
  showSizeChanger = true,
  pageSizeOptions = [20, 50, 100],
  onChange,
}: SimpleTableFooterProps) {
  if (total <= 0) return null

  const first = Math.min((current - 1) * pageSize + 1, total)
  const last = Math.min(current * pageSize, total)

  return (
    <nav className={styles.footer} data-table-footer aria-label="Phân trang bảng">
      <div className={styles.summary}>
        Hiển thị <strong>{first}–{last}</strong> / <strong>{total}</strong> {countLabel}
      </div>
      <Pagination
        className={styles.pagination}
        current={current}
        pageSize={pageSize}
        total={total}
        showSizeChanger={showSizeChanger}
        pageSizeOptions={pageSizeOptions}
        size="small"
        onChange={onChange}
      />
    </nav>
  )
}
