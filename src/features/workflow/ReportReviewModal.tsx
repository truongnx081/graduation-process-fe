import { useEffect, useState } from 'react'
import { Alert, Button, Descriptions, Divider, Empty, Modal, Select, Skeleton, Space, Tag } from 'antd'
import { EditOutlined, ExportOutlined, FileTextOutlined, InfoCircleOutlined } from '@ant-design/icons'
import { RichTextEditor, RichTextView } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Feedback, type Submission, type Task } from '@/services/api/workflowService'
import { passLabel } from './ProposalWorkspace'

/** Built-in PDF viewer options: open at 100% instead of "fit page". */
const PDF_VIEW = '#zoom=100'
/** Review step -> the student SUBMIT step whose report it reviews (the review's reject target). */
export const REPORT_REVIEW_STEPS: Record<string, string> = { reviewMidterm: 'midtermReport', advisorFinalReview: 'finalReport', councilAccept: 'submitCouncil' }
const AUTO_NOTE = 'Đã nộp file đính kèm:'
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

/** The student's latest submission for a report step, with the attached PDF as a blob URL the iframe can show. */
function useSubmittedReport(thesisId: string | undefined, stepKey: string | undefined) {
  const [sub, setSub] = useState<Submission | null | undefined>(undefined)
  const [pdfUrl, setPdfUrl] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState<Feedback[]>([])
  useEffect(() => {
    if (!thesisId || !stepKey) return
    let active = true
    let objectUrl = ''
    setSub(undefined); setPdfUrl(''); setError(''); setFeedback([])
    workflowService.theses.feedback(thesisId).then(rows => { if (active) setFeedback(rows.filter(row => row.step_key in REPORT_REVIEW_STEPS).reverse()) }).catch(() => undefined)
    workflowService.theses.submissions(thesisId).then(async rows => {
      const latest = [...rows].reverse().find(r => r.step_key === stepKey) ?? null
      if (!active) return
      setSub(latest)
      if (latest?.attachment_url?.startsWith('/api/theses/')) {
        objectUrl = await workflowService.theses.attachmentBlobUrl(latest.attachment_url)
        if (active) setPdfUrl(objectUrl); else URL.revokeObjectURL(objectUrl)
      }
    }).catch(err => { if (active) { setSub(null); setError(friendlyError(err, 'Không tải được báo cáo. Vui lòng thử lại.')) } })
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [thesisId, stepKey])
  return { sub, pdfUrl, error, feedback }
}

interface Props {
  task: Task | null
  stepKey: string
  decision: boolean | undefined
  onDecision: (value: boolean) => void
  comment: string
  onComment: (value: string) => void
  onClose: () => void
  onClaim: () => void
  onComplete: () => void
  canClaim: boolean
  completeDisabled: boolean
}

/** Lecturer's view of a student report: info on the left, the PDF in the middle, the feedback form on the right (both sides can be hidden). */
export function ReportReviewModal({ task, stepKey, decision, onDecision, comment, onComment, onClose, onClaim, onComplete, canClaim, completeDisabled }: Props) {
  const [infoOpen, setInfoOpen] = useState(true)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const { sub, pdfUrl, error, feedback } = useSubmittedReport(task?.thesisId, stepKey)
  useEffect(() => { if (task) { setInfoOpen(true); setFeedbackOpen(false) } }, [task?.id])
  const note = sub && !sub.content.startsWith(AUTO_NOTE) ? sub.content.trim() : ''
  const isFile = !!sub?.attachment_url?.startsWith('/api/theses/')

  return (
    <Modal open={!!task} onCancel={onClose} footer={null} width="min(98vw, 1600px)" centered destroyOnHidden
      styles={{ container: { padding: 0, overflow: 'hidden', background: '#eef0f3' }, header: { padding: '12px 20px', margin: 0, background: '#fff' } }}
      title={<div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingRight: 40 }}>
        <FileTextOutlined /><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task?.name}{task?.studentName ? ` · ${task.studentName}` : ''}</span>
        <Space>
          <Button size="small" icon={<ExportOutlined />} disabled={!pdfUrl} onClick={() => window.open(`${pdfUrl}${PDF_VIEW}`, '_blank')}>Mở trong tab mới</Button>
          <Button size="small" type={infoOpen ? 'primary' : 'default'} icon={<InfoCircleOutlined />} aria-pressed={infoOpen} onClick={() => setInfoOpen(v => !v)}>{infoOpen ? 'Ẩn thông tin' : 'Hiện thông tin'}</Button>
          <Button size="small" type={feedbackOpen ? 'primary' : 'default'} icon={<EditOutlined />} aria-pressed={feedbackOpen} onClick={() => setFeedbackOpen(v => !v)}>{feedbackOpen ? 'Ẩn phản hồi' : 'Hiện phản hồi'}</Button>
        </Space>
      </div>}>
      <div style={{ display: 'flex', height: 'calc(100vh - 140px)', minHeight: 420 }}>
        {infoOpen && <aside aria-label="Thông tin báo cáo" style={{ width: 320, flex: 'none', overflow: 'auto', padding: 16, background: '#fff', borderRight: '1px solid #e5e7eb' }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Thông tin</div>
          <Descriptions column={1} size="small" items={task ? [
            { key: 'thesis', label: 'Đề tài', children: task.thesisTitle || '—' },
            { key: 'student', label: 'Sinh viên', children: task.studentName || '—' },
            { key: 'step', label: 'Việc cần làm', children: task.name },
            { key: 'assignee', label: 'Người xử lý', children: task.assigneeName || 'Chưa có người nhận' },
            { key: 'due', label: 'Hạn xử lý', children: dateText(task.dueDate) },
          ] : []} />
          <div style={{ fontWeight: 600, margin: '16px 0 8px' }}>Bài nộp của sinh viên</div>
          {sub === undefined && !error ? <Skeleton active paragraph={{ rows: 3 }} /> : <>
            {error && <Alert type="error" showIcon title={error} />}
            {sub === null && !error && <Alert type="warning" showIcon title="Sinh viên chưa có lần nộp nào cho bước này." />}
            {sub && <>
              <div style={{ color: '#8a94a6', marginBottom: 8 }}>{sub.submitted_by} · {dateText(sub.submitted_at)}</div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Ghi chú của sinh viên</div>
              <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{note || <span style={{ color: '#8a94a6' }}>Không có ghi chú.</span>}</div>
              {sub.attachment_url && !isFile && <div style={{ marginTop: 12, overflowWrap: 'anywhere' }}><b>Liên kết: </b><a href={sub.attachment_url} target="_blank" rel="noreferrer">{sub.attachment_url}</a></div>}
            </>}
          </>}
          {feedback.length > 0 && <>
            <Divider style={{ margin: '16px 0 12px' }} />
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Nhận xét trước đó ({feedback.length})</div>
            {feedback.map(item => <div key={item.id} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid #f0f0f0' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Tag color={item.approved ? 'green' : 'orange'} style={{ margin: 0 }}>{item.approved ? passLabel(item.step_key) : 'Cần chỉnh sửa'}</Tag>
                <b>{item.step_name || item.step_key}</b>
              </div>
              <div style={{ color: '#8a94a6', margin: '4px 0' }}>{item.reviewer} · {dateText(item.reviewed_at)}</div>
              {item.comment?.trim() ? <RichTextView html={item.comment} /> : <span style={{ color: '#8a94a6' }}>Không có nhận xét.</span>}
            </div>)}
          </>}
        </aside>}

        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {isFile && pdfUrl
            ? <iframe title="Báo cáo PDF" src={`${pdfUrl}${PDF_VIEW}`} style={{ flex: 1, width: '100%', border: 0, background: '#525659' }} />
            : <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24 }}>
              {isFile ? <Skeleton active style={{ width: 360 }} />
                : <Empty description={sub === undefined && !error ? 'Đang tải báo cáo...' : 'Không có file PDF để hiển thị'} />}
            </div>}
        </main>

        {feedbackOpen && <aside aria-label="Phản hồi" style={{ width: 400, flex: 'none', overflow: 'auto', padding: 16, background: '#fff', borderLeft: '1px solid #e5e7eb' }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Phản hồi báo cáo</div>
          {task && <Tag style={{ marginBottom: 12 }}>{task.name}</Tag>}
          <label htmlFor="report-decision" style={{ display: 'block', marginBottom: 6 }}>Kết quả đánh giá</label>
          <Select id="report-decision" style={{ width: '100%', marginBottom: 16 }} value={decision} placeholder="Chọn kết quả" onChange={onDecision}
            options={[{ value: true, label: passLabel(task?.taskDefinitionKey) }, { value: false, label: 'Cần chỉnh sửa' }]} />
          <label style={{ display: 'block', marginBottom: 6 }}>Nhận xét</label>
          <RichTextEditor value={comment} onChange={onComment} placeholder="Nhận xét theo từng ý, có thể dùng danh sách và bảng..." />
          <Space style={{ marginTop: 16 }}>
            {canClaim && <Button onClick={onClaim}>Nhận tác vụ</Button>}
            <Button type="primary" disabled={completeDisabled} onClick={onComplete}>Hoàn thành</Button>
          </Space>
        </aside>}
      </div>
    </Modal>
  )
}
