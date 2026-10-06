import { Modal as AntModal } from 'antd'
import { Popup } from './Popup'
export { Popup, Popconfirm } from './Popup'
export type { PopupProps } from './Popup'
export const Modal = Object.assign(Popup, {
  info: AntModal.info, success: AntModal.success, error: AntModal.error,
  warning: AntModal.warning, confirm: AntModal.confirm,
  destroyAll: AntModal.destroyAll, useModal: AntModal.useModal,
})
