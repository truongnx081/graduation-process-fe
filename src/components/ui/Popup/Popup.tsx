import { getButtonActionIcon } from '../Button/actions'
import { Modal as AntModal, Popconfirm as AntPopconfirm, type ModalProps, type PopconfirmProps } from 'antd'
export type PopupProps = ModalProps & {
  /** Full workspace for reading/reviewing documents; ordinary dialogs use padded content. */
  variant?: 'form' | 'workspace'
}
/** Shared surface for forms, details and search; explicit caller props still win. */
export function Popup({ confirmLoading, cancelButtonProps, okButtonProps, variant = 'form', className, ...props }: PopupProps) {
  return <AntModal centered width={640} okText="Lưu" cancelText="Hủy"
    className={['common-popup', variant === 'workspace' && 'common-popup-workspace', className].filter(Boolean).join(' ')}
    mask={{ closable: false }} keyboard={!confirmLoading} closable={!confirmLoading}
    confirmLoading={confirmLoading} okButtonProps={{ icon: getButtonActionIcon('confirm'), ...okButtonProps }} cancelButtonProps={{ icon: getButtonActionIcon('cancel'), disabled: confirmLoading, ...cancelButtonProps }} {...props} />
}
export function Popconfirm({ okButtonProps, cancelButtonProps, ...props }: PopconfirmProps) {
  return <AntPopconfirm okButtonProps={{ icon: getButtonActionIcon('confirm'), ...okButtonProps }} cancelButtonProps={{ icon: getButtonActionIcon('cancel'), ...cancelButtonProps }} okText="Xác nhận" cancelText="Hủy" {...props} />
}
