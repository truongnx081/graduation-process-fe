import type { ReactNode } from 'react'
import { Drawer } from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import { Button } from '../Button'
import styles from './FormDrawer.module.scss'

export interface FormDrawerProps {
  open: boolean
  title: ReactNode
  /** Short context line under the title, e.g. the record being edited. */
  subtitle?: ReactNode
  children: ReactNode
  /** id of the <Form> inside; the Save button submits it from the footer. */
  formId: string
  onCancel: () => void
  saving?: boolean
  saveDisabled?: boolean
  saveLabel?: string
  width?: number
}

/**
 * Side panel for creating or editing a record. The form scrolls while the Hủy / Lưu actions stay
 * visible; same props as FormModal so a screen can switch between the two.
 */
export function FormDrawer({ open, title, subtitle, children, formId, onCancel, saving = false, saveDisabled = false, saveLabel = 'Lưu', width = 560 }: FormDrawerProps) {
  return (
    <Drawer
      className={styles.drawer}
      open={open}
      placement="right"
      size={width}
      forceRender
      destroyOnHidden={false}
      closable={!saving}
      keyboard={!saving}
      mask={{ closable: false }}
      onClose={onCancel}
      title={subtitle ? <div className={styles.title}>{title}<small>{subtitle}</small></div> : title}
      footer={<div className={styles.footer}>
        <Button action="cancel" disabled={saving} onClick={onCancel}>Hủy</Button>
        <Button htmlType="submit" form={formId} type="primary" icon={<SaveOutlined />} loading={saving} disabled={saveDisabled}>{saveLabel}</Button>
      </div>}
    >
      {children}
    </Drawer>
  )
}
