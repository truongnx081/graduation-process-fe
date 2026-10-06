import type { ReactNode } from 'react'
import { Button, Space, Tooltip, Divider } from '../Controls'
import {
  ReloadOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import styles from './TableToolbar.module.scss'

export interface TableToolbarProps {
  actions?: { key: string; content: ReactNode }[]
  selectionLabel?: string
  onRefresh?: () => void
  refreshLoading?: boolean
  onAdd?: () => void
  addLabel?: ReactNode
  addDisabled?: boolean
  onEdit?: () => void
  editLabel?: ReactNode
  editDisabled?: boolean
  onDelete?: () => void
  deleteLabel?: ReactNode
  deleteDisabled?: boolean
  extraLeft?: ReactNode
  extraRight?: ReactNode
  className?: string
}

export function TableToolbar({
  actions,
  selectionLabel,
  onRefresh,
  refreshLoading,
  onAdd,
  addLabel = 'Thêm',
  addDisabled = false,
  onEdit,
  editLabel = 'Sửa',
  editDisabled = true,
  onDelete,
  deleteLabel = 'Xóa',
  deleteDisabled = true,
  extraLeft,
  extraRight,
  className = '',
}: TableToolbarProps) {
  return (
    <div className={[styles.toolbar, className].filter(Boolean).join(' ')}>
      <div className={styles.left}>{extraLeft}{selectionLabel && <span className={styles.selection}>{selectionLabel}</span>}</div>
      <div className={styles.right}>
        <Space size={6} wrap>
          {actions?.map((action, index) => <span key={action.key} className={styles.action}>{index > 0 && <Divider orientation="vertical" className={styles.divider} />}{action.content}</span>)}
          {extraRight}
          {onDelete && (
            <Tooltip title={deleteDisabled ? 'Chọn một dòng để xóa' : String(deleteLabel)}>
              <Button icon={<DeleteOutlined />} danger disabled={deleteDisabled} onClick={onDelete} className={styles.btn}>
                {deleteLabel}
              </Button>
            </Tooltip>
          )}
          {onEdit && (
            <Tooltip title={editDisabled ? 'Chọn một dòng để sửa' : String(editLabel)}>
              <Button icon={<EditOutlined />} disabled={editDisabled} onClick={onEdit} className={styles.btn}>
                {editLabel}
              </Button>
            </Tooltip>
          )}
          {onAdd && (
            <Button type="primary" icon={<PlusOutlined />} disabled={addDisabled} onClick={onAdd} className={styles.btn}>
              {addLabel}
            </Button>
          )}
          {onRefresh && (
            <>
              <Divider orientation="vertical" className={styles.divider} />
              <Tooltip title="Làm mới dữ liệu">
                <Button aria-label="Làm mới dữ liệu" icon={<ReloadOutlined />} onClick={onRefresh} loading={refreshLoading} className={styles.btnIcon} />
              </Tooltip>
            </>
          )}
        </Space>
      </div>
    </div>
  )
}
