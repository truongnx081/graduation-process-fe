import { StatusBadge } from '../AdminUI'

/** A deadline is independent of workflow status. Invalid/missing dates stay neutral. */
export function DeadlineIndicator({ value, completed = false, now = Date.now() }: {
  value?: string | null
  completed?: boolean
  now?: number
}) {
  const timestamp = value ? new Date(value).getTime() : NaN
  if (!Number.isFinite(timestamp)) return <span>Chưa có hạn xử lý</span>
  const remaining = timestamp - now
  const tone = completed ? 'neutral' : remaining < 0 ? 'danger' : remaining <= 2 * 86400000 ? 'warning' : 'neutral'
  const label = completed ? 'Hạn xử lý' : remaining < 0 ? 'Quá hạn' : remaining <= 2 * 86400000 ? 'Sắp đến hạn' : 'Hạn xử lý'
  return <StatusBadge tone={tone}>{label}: <time dateTime={value!}>{new Date(timestamp).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</time></StatusBadge>
}
