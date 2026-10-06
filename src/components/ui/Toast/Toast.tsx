import { Alert } from '../Feedback'
import styles from './Toast.module.scss'
export interface ToastProps {
  message: string | null
  type?: 'success' | 'error' | 'info'
  isVisible: boolean
  onClose?: () => void
}
export function Toast({ message, type = 'info', isVisible, onClose }: ToastProps) {
  if (!message || !isVisible) return null
  return <div className={styles.toast} role={type === 'error' ? 'alert' : 'status'}>
    <Alert type={type} title={message} closable={onClose ? { onClose } : false} />
  </div>
}
