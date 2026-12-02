import type { GroupStatus, RiskLevel, StageStatus } from '@/services/api/dashboardService'

export const DASHBOARD_TIME_ZONE = 'Asia/Ho_Chi_Minh'

export const STATUS_LABELS: Record<GroupStatus, string> = {
  NOT_STARTED: 'Chưa bắt đầu',
  IN_PROGRESS: 'Đang thực hiện',
  WAITING_FOR_STUDENT: 'Chờ sinh viên',
  WAITING_FOR_LECTURER: 'Chờ giảng viên/Khoa',
  AT_RISK: 'Có nguy cơ trễ',
  OVERDUE: 'Đã trễ hạn',
  COMPLETED: 'Hoàn thành',
  SUSPENDED: 'Tạm dừng',
}

export const RISK_LABELS: Record<RiskLevel, string> = { NORMAL: 'Bình thường', WARNING: 'Cần chú ý', CRITICAL: 'Nghiêm trọng' }

export const STAGE_LABELS: Record<StageStatus, string> = {
  LOCKED: 'Chưa mở',
  AVAILABLE: 'Sẵn sàng',
  IN_PROGRESS: 'Đang thực hiện',
  SUBMITTED: 'Đã nộp, chờ duyệt',
  REVISION_REQUIRED: 'Cần chỉnh sửa',
  APPROVED: 'Đã duyệt',
  OVERDUE: 'Quá hạn',
  COMPLETED: 'Hoàn thành',
}

export const RISK_ICONS: Record<RiskLevel, string> = { NORMAL: '✓', WARNING: '!', CRITICAL: '✕' }

const DAY = 86_400_000
const HOUR = 3_600_000

export function parseDate(value?: string | null): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateTime(value?: string | null): string {
  const date = parseDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: DASHBOARD_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date)
}

export function formatDate(value?: string | null): string {
  const date = parseDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat('vi-VN', { timeZone: DASHBOARD_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

/** "Còn 4 ngày" / "Quá hạn 2 ngày"; `now` is injected so the result is testable. */
export function relativeDeadline(value: string | null | undefined, now: number = Date.now()): { text: string; overdue: boolean } {
  const date = parseDate(value)
  if (!date) return { text: 'Không có hạn', overdue: false }
  const diff = date.getTime() - now
  if (diff < 0) {
    const days = Math.floor(-diff / DAY)
    return { text: days >= 1 ? `Quá hạn ${days} ngày` : `Quá hạn ${Math.max(1, Math.floor(-diff / HOUR))} giờ`, overdue: true }
  }
  const days = Math.floor(diff / DAY)
  return { text: days >= 1 ? `Còn ${days} ngày` : `Còn ${Math.max(1, Math.floor(diff / HOUR))} giờ`, overdue: false }
}

export function relativePast(value: string | null | undefined, now: number = Date.now()): string {
  const date = parseDate(value)
  if (!date) return ''
  const diff = Math.max(0, now - date.getTime())
  if (diff < HOUR) return `${Math.max(1, Math.floor(diff / 60_000))} phút trước`
  if (diff < DAY) return `${Math.floor(diff / HOUR)} giờ trước`
  return `${Math.floor(diff / DAY)} ngày trước`
}

export const clampPercent = (value: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)))

export const RISK_ORDER: Record<RiskLevel, number> = { CRITICAL: 0, WARNING: 1, NORMAL: 2 }

export const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
