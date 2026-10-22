import type { ReactNode } from 'react'

/** Responsive document canvas shared by report readers and review workspaces. */
export function ReviewLayout({ information, children, feedback }: {
  information?: ReactNode
  children: ReactNode
  feedback?: ReactNode
}) {
  return <div className="common-review-layout">
    {information && <aside className="common-review-info" aria-label="Thông tin hồ sơ">{information}</aside>}
    <div className="common-review-document">{children}</div>
    {feedback && <aside className="common-review-feedback" aria-label="Phản hồi">{feedback}</aside>}
  </div>
}
