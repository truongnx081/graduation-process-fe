import type { FC } from 'react'
import { AlertCircle, CheckCircle, Info } from 'lucide-react'
import clsx from 'clsx'

export interface ToastProps {
  message: string | null
  type?: 'success' | 'error' | 'info'
  isVisible: boolean
  onClose?: () => void
}

const typeStyles: Record<'success' | 'error' | 'info', string> = {
  success: 'bg-emerald-600 text-white shadow-emerald-900/20',
  error: 'bg-red-600 text-white shadow-red-900/20',
  info: 'bg-[#1e3a8a] text-white shadow-blue-900/20',
}

export const Toast: FC<ToastProps> = ({ message, type = 'info', isVisible }) => {
  if (!message) return null

  return (
    <div
      className={clsx(
        'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl transition-all duration-200 pointer-events-none',
        typeStyles[type],
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-12 opacity-0',
      )}
      role="alert"
    >
      <div className="flex items-center justify-center shrink-0">
        {type === 'success' && <CheckCircle size={20} />}
        {type === 'error' && <AlertCircle size={20} />}
        {type === 'info' && <Info size={20} />}
      </div>
      <span className="text-[13.5px] font-medium leading-snug">{message}</span>
    </div>
  )
}
