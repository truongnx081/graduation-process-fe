import { useCallback } from 'react'
import { App } from 'antd'

export type ConfirmDiscardOptions = {
  title?: string
  /** What the user is about to lose, e.g. the record name. */
  subject?: string
  content?: string
  stayText?: string
  leaveText?: string
}

/**
 * Themed replacement for window.confirm when leaving a screen with unsaved edits.
 * Resolves true when the user chooses to leave, false when they stay.
 */
export function useConfirmDiscard() {
  const { modal } = App.useApp()
  return useCallback((options: ConfirmDiscardOptions = {}) => new Promise<boolean>(resolve => {
    modal.confirm({
      title: options.title ?? 'Có thay đổi chưa lưu',
      content: options.content ?? (options.subject ? `${options.subject}: thay đổi chưa lưu sẽ bị mất.` : 'Thay đổi chưa lưu sẽ bị mất nếu bạn rời đi.'),
      okText: options.leaveText ?? 'Bỏ thay đổi',
      cancelText: options.stayText ?? 'Ở lại',
      okButtonProps: { danger: true },
      centered: true,
      keyboard: true,
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  }), [modal])
}
