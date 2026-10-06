import type { FC } from 'react'
import { Pagination, Button, Progress, Space } from '../../Controls'
import styles from '../CustomTable.module.scss'

export interface TableRecordCountFooterProps {
  totalCount?: number
  loadedCount?: number
  current?: number
  pageSize?: number
  onPageChange?: (page: number, pageSize: number) => void
  onShowAll?: () => void
  showAllLoading?: boolean
  showAllDisabled?: boolean
  isShowAllActive?: boolean
  isLoadingAll?: boolean
  loadAllProgressPercent?: number
  onStopLoadAll?: () => void
  onCancelLoadAll?: () => void
  isCapped?: boolean
  isFetchingNextPage?: boolean
  loadingVariant?: string
  compareLoadingVariants?: string
  isInfinite?: boolean
}

export const TableRecordCountFooter: FC<TableRecordCountFooterProps> = ({
  totalCount = 0,
  loadedCount,
  current = 1,
  pageSize = 10,
  onPageChange,
  onShowAll,
  showAllLoading = false,
  showAllDisabled = false,
  isShowAllActive = false,
  isLoadingAll = false,
  loadAllProgressPercent,
  onStopLoadAll,
  isInfinite = false,
}) => {
  const startRecord = totalCount > 0 ? (current - 1) * pageSize + 1 : 0
  const endRecord = Math.min(current * pageSize, totalCount)

  if (isInfinite) {
    return (
      <div className={styles.footerContainer}>
        <div className={styles.recordCountText}>
          Đã tải{' '}
          <strong style={{ color: 'var(--ds-color-brand-main, #0051d5)' }}>
            {loadedCount ?? totalCount}
          </strong>{' '}
          / <strong>{totalCount}</strong> bản ghi
        </div>

        <Space size="middle">
          {isLoadingAll && loadAllProgressPercent !== undefined && (
            <div style={{ width: 140 }}>
              <Progress percent={loadAllProgressPercent} size="small" status="active" />
            </div>
          )}

          {isLoadingAll && onStopLoadAll && (
            <Button action="stop" size="small" onClick={onStopLoadAll}>
              Dừng tải
            </Button>
          )}

          {onShowAll && !isShowAllActive && (
            <Button action="download"
              size="small"
              type="link"
              loading={showAllLoading}
              disabled={showAllDisabled}
              onClick={onShowAll}
              style={{ fontWeight: 600 }}
            >
              Tải tất cả
            </Button>
          )}
        </Space>
      </div>
    )
  }

  return (
    <div className={styles.footerContainer}>
      <div className={styles.recordCountText}>
        Hiển thị{' '}
        <strong>
          {startRecord} - {endRecord}
        </strong>{' '}
        trên tổng <strong style={{ color: 'var(--ds-color-brand-main, #0051d5)' }}>{totalCount}</strong> bản ghi
      </div>

      <div className={styles.paginationWrapper}>
        <Pagination
          current={current}
          pageSize={pageSize}
          total={totalCount}
          onChange={onPageChange}
          showSizeChanger
          pageSizeOptions={['10', '20', '50', '100']}
          size="small"
        />
      </div>
    </div>
  )
}
