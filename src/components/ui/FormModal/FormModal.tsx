import type { ReactNode } from 'react'
import { Button, Modal } from '../Controls'
import { SaveOutlined } from '@ant-design/icons'
import styles from './FormModal.module.scss'

export interface FormModalProps {
  open: boolean
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  formId: string
  onCancel: () => void
  saving?: boolean
  saveDisabled?: boolean
  saveLabel?: string
  width?: number
}

/** Shared form dialog: the form scrolls while its actions remain visible. */
export function FormModal({ open, title, subtitle, children, formId, onCancel, saving = false, saveDisabled = false, saveLabel = 'Lưu thay đổi', width = 720 }: FormModalProps) {
  return (
    <Modal
      className={styles.modal}
      open={open}
      title={title}
      subtitle={subtitle}
      width={width}
      centered
      forceRender
      closable={!saving}
      keyboard={!saving}
      mask={{ closable: false }}
      onCancel={onCancel}
      footer={[
        <Button action="cancel" key="cancel" disabled={saving} onClick={onCancel}>Hủy</Button>,
        <Button key="save" form={formId} htmlType="submit" type="primary" icon={<SaveOutlined />} loading={saving} disabled={saveDisabled}>{saveLabel}</Button>,
      ]}
    >
      {children}
    </Modal>
  )
}
