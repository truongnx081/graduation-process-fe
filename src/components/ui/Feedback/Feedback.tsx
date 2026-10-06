import type { ReactNode } from 'react'
import { Alert as AntAlert, Empty as AntEmpty, Spin, type AlertProps, type EmptyProps } from 'antd'
import { Button } from '../Button'
export function Alert(props: AlertProps) { return <AntAlert showIcon {...props} /> }
export function EmptyState(props: EmptyProps) {
  return <AntEmpty image={AntEmpty.PRESENTED_IMAGE_SIMPLE} description="Chưa có dữ liệu" {...props} />
}
export function ErrorState({ message, onRetry, retrying = false }: { message: ReactNode; onRetry?: () => void; retrying?: boolean }) {
  return <Alert type="error" title={message} action={onRetry && <Button action="refresh" size="small" loading={retrying} onClick={onRetry}>Thử lại</Button>} />
}
export function AccessDenied({ message = 'Bạn chưa được cấp quyền truy cập màn hình này.' }: { message?: ReactNode }) {
  return <Alert type="warning" title={message} />
}
export function LoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return <div role="status" aria-label={label} style={{ display: 'grid', justifyItems: 'center', gap: 12, padding: 32 }}><Spin /><span>{label}</span></div>
}
