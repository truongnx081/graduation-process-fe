import { createElement } from 'react'
import { PlusOutlined, EditOutlined, DeleteOutlined, SaveOutlined, CloseOutlined, CheckOutlined, EyeOutlined, ReloadOutlined, ArrowLeftOutlined, SendOutlined, CopyOutlined, UploadOutlined, DownloadOutlined, UserAddOutlined, UserSwitchOutlined, LoginOutlined, SettingOutlined, CalendarOutlined, HistoryOutlined, FileTextOutlined, StopOutlined, MoreOutlined, LockOutlined, UnlockOutlined, StarOutlined } from '@ant-design/icons'

const actionIcons = {
  add: PlusOutlined, edit: EditOutlined, delete: DeleteOutlined, save: SaveOutlined,
  cancel: CloseOutlined, confirm: CheckOutlined, view: EyeOutlined, refresh: ReloadOutlined,
  back: ArrowLeftOutlined, send: SendOutlined, copy: CopyOutlined, publish: UploadOutlined,
  download: DownloadOutlined, register: UserAddOutlined, assign: UserSwitchOutlined,
  login: LoginOutlined, settings: SettingOutlined, calendar: CalendarOutlined,
  history: HistoryOutlined, document: FileTextOutlined, stop: StopOutlined,
  more: MoreOutlined, lock: LockOutlined, unlock: UnlockOutlined, review: StarOutlined,
} as const
export type ButtonAction = keyof typeof actionIcons
export function getButtonActionIcon(action: ButtonAction) {
  return createElement(actionIcons[action], { 'aria-hidden': true })
}
