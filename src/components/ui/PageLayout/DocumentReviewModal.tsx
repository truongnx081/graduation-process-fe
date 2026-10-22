import type { ReactNode } from 'react'
import { FileTextOutlined } from '@ant-design/icons'
import { Modal } from '../Controls'
import './DocumentReviewModal.scss'

/** Shared reading workspace for HTML proposals and PDF reports. */
export function DocumentReviewModal({ open, onClose, title, tools, children, footer, className = '' }: {
  open: boolean
  onClose: () => void
  title: string
  tools?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
}) {
  return <Modal variant="workspace" className={`common-document-review ${className}`} open={open} onCancel={onClose}
    width="96vw" centered destroyOnHidden footer={footer ?? null}
    styles={{ container: { padding: 0, overflow: 'hidden', background: '#eef0f3' }, header: { padding: '10px 18px', margin: 0, background: '#fff' }, footer: { margin: 0 } }}
    title={<div className="document-review-header">
      <div className="document-review-heading"><span className="document-review-icon"><FileTextOutlined /></span><span className="document-review-title" title={title}>{title}</span></div>
      {tools && <div className="document-review-tools">{tools}</div>}
    </div>}>
    {children}
  </Modal>
}
