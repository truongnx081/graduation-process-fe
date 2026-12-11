import type { ReactNode } from 'react'
import { getButtonActionIcon } from '../Button/actions'
import { Modal as AntModal, Popconfirm as AntPopconfirm, type ModalProps, type PopconfirmProps } from 'antd'
export type PopupProps = ModalProps & {
  /** Full workspace for reading/reviewing documents; ordinary dialogs use padded content. */
  variant?: 'form' | 'workspace'
  /** Short context line under the title, e.g. the record or round the dialog belongs to. */
  subtitle?: ReactNode
  /** Short status text on the left of the footer, e.g. how many rows are selected. Only used with the default footer. */
  footnote?: ReactNode
}
/** Shared surface for forms, details and search; explicit caller props still win. */
export function Popup({ confirmLoading, cancelButtonProps, okButtonProps, variant = 'form', className, title, subtitle, footnote, footer, ...props }: PopupProps) {
  return <AntModal centered width={640} okText="Lưu" cancelText="Hủy"
    className={['common-popup', variant === 'workspace' && 'common-popup-workspace', className].filter(Boolean).join(' ')}
    footer={footer === undefined && footnote ? (origin: ReactNode) => <><span className="common-popup-footnote">{footnote}</span>{origin}</> : footer}
    title={subtitle ? <div className="common-popup-title">{title}<small>{subtitle}</small></div> : title}
    mask={{ closable: false }} keyboard={!confirmLoading} closable={!confirmLoading}
    confirmLoading={confirmLoading} okButtonProps={{ icon: getButtonActionIcon('confirm'), ...okButtonProps }} cancelButtonProps={{ icon: getButtonActionIcon('cancel'), disabled: confirmLoading, ...cancelButtonProps }} {...props} />
}
export type PopconfirmPropsEx = PopconfirmProps & {
  /** Delete / cancel / revoke actions: renders the confirm button in the danger colour. */
  destructive?: boolean
}
export function Popconfirm({ okButtonProps, cancelButtonProps, destructive, ...props }: PopconfirmPropsEx) {
  return <AntPopconfirm okButtonProps={{ icon: getButtonActionIcon('confirm'), danger: destructive, ...okButtonProps }} cancelButtonProps={{ icon: getButtonActionIcon('cancel'), ...cancelButtonProps }} okText="Xác nhận" cancelText="Hủy" {...props} />
}
