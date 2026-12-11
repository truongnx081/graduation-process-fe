import { useEffect, useState } from 'react'
import { Alert, Button, Descriptions, Divider, Empty, DocumentReviewModal, Skeleton, Space, Tag } from '@/components/ui'
import { EditOutlined, ExportOutlined, InfoCircleOutlined } from '@ant-design/icons'
import { RichTextEditor, RichTextView, ReviewLayout, DeadlineIndicator, SignaturePad } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Feedback, type Submission, type Task } from '@/services/api/workflowService'
import { SimilarityResultForm, SimilarityHistory } from './SimilarityResultPanel'
import { passLabel } from './ProposalWorkspace'
import { FormDataView } from './DynamicStepForm'
import { parseStepConfig } from './stepConfigParse'
import { variablesOf, type StepVariable } from './stepVariables'
import { VariableList } from './VariableList'
import './ReportReviewModal.scss'

/** Built-in PDF viewer options: open at 100% instead of "fit page". */
const PDF_VIEW = '#view=FitH&navpanes=0'
/** Review step -> the student SUBMIT step whose report it reviews (the review's reject target). */
export const REPORT_REVIEW_STEPS: Record<string, string> = { reviewMidterm: 'midtermReport', advisorFinalReview: 'finalReport', councilAccept: 'submitCouncil', plagiarismCheck: 'submitFaculty' }
const AUTO_NOTE = 'Đã nộp file đính kèm:'
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

/** The student's latest submission for a report step, with the attached PDF as a blob URL the iframe can show. */
function useSubmittedReport(thesisId: string | undefined, stepKey: string | undefined) {
  const [sub, setSub] = useState<Submission | null | undefined>(undefined)
  const [pdfUrl, setPdfUrl] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [variables, setVariables] = useState<StepVariable[]>([])
  useEffect(() => {
    if (!thesisId || !stepKey) return
    let active = true
    let objectUrl = ''
    setSub(undefined); setPdfUrl(''); setError(''); setFeedback([]); setVariables([])
    workflowService.theses.feedback(thesisId).then(rows => { if (active) setFeedback(rows.filter(row => row.step_key in REPORT_REVIEW_STEPS).reverse()) }).catch(() => undefined)
    workflowService.theses.submissions(thesisId).then(async rows => {
      if (active) setVariables(variablesOf(rows))
      const latest = [...rows].reverse().find(r => (r.step_key === stepKey || (stepKey === 'submitFaculty' && r.step_key === 'reviseFinalReport'))) ?? null
      if (!active) return
      setSub(latest)
      if (latest?.attachment_url?.startsWith('/api/theses/')) {
        objectUrl = await workflowService.theses.attachmentBlobUrl(latest.attachment_url)
        if (active) setPdfUrl(objectUrl); else URL.revokeObjectURL(objectUrl)
      }
    }).catch(err => { if (active) { setSub(null); setError(friendlyError(err, 'Không tải được báo cáo. Vui lòng thử lại.')) } })
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [thesisId, stepKey])
  return { sub, pdfUrl, error, feedback, variables }
}

/** Whether the step's settings ask the reviewer to sign when approving. */
export const reviewNeedsSignature = (task?: Task | null) => { const mode = parseStepConfig(task?.stepConfig)?.signatureMode; return !!mode && mode !== 'NONE' }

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
  onResultSaved: () => void
  canClaim: boolean
  completeDisabled: boolean
  signature: string
  onSignature: (value: string) => void
}

/** Lecturer's view of a student report: info on the left, the PDF in the middle, the feedback form on the right (both sides can be hidden). */
export function ReportReviewModal({ task, stepKey, decision, onDecision, comment, onComment, onClose, onClaim, onComplete, onResultSaved, canClaim, completeDisabled, signature, onSignature }: Props) {
  const [similaritySaving, setSimilaritySaving] = useState(false)
  const isSimilarity = task?.taskDefinitionKey === 'plagiarismCheck'
  const [infoOpen, setInfoOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(true)
  const { sub, pdfUrl, error, feedback, variables } = useSubmittedReport(task?.thesisId, stepKey)
  useEffect(() => { if (task) { setInfoOpen(false); setFeedbackOpen(true) } }, [task?.id])
  const note = sub && !sub.content.startsWith(AUTO_NOTE) ? sub.content.trim() : ''
  const isFile = !!sub?.attachment_url?.startsWith('/api/theses/')
  const commentField = parseStepConfig(task?.stepConfig)?.fields?.find(field => field.tag === 'comment')
  const needsSignature = reviewNeedsSignature(task)

  return (
    <DocumentReviewModal className="report-review-modal" open={!!task} onClose={() => { if (!similaritySaving) onClose() }} title={task?.thesisTitle || task?.name || 'Báo cáo'} tools={
        <Space wrap className="report-review-tools">
          <Button size="small" icon={<ExportOutlined />} disabled={!pdfUrl} onClick={() => window.open(`${pdfUrl}${PDF_VIEW}`, '_blank', 'noopener,noreferrer')}>Mở PDF</Button>
          <Button size="small" type={infoOpen ? 'primary' : 'default'} icon={<InfoCircleOutlined />} aria-pressed={infoOpen} onClick={() => setInfoOpen(v => !v)}>Thông tin hồ sơ</Button>
          <Button size="small" type={feedbackOpen ? 'primary' : 'default'} icon={<EditOutlined />} aria-pressed={feedbackOpen} disabled={similaritySaving} onClick={() => setFeedbackOpen(v => !v)}>{isSimilarity ? 'Nhập kết quả' : 'Đánh giá'}</Button>
        </Space>}>

      <ReviewLayout
        information={infoOpen && <>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Thông tin</div>
          <Descriptions column={1} size="small" items={task ? [
            { key: 'thesis', label: 'Đề tài', children: task.thesisTitle || '—' },
            { key: 'student', label: 'Sinh viên', children: task.studentName || '—' },
            { key: 'step', label: 'Việc cần làm', children: task.name },
            { key: 'assignee', label: 'Người xử lý', children: task.assigneeName || 'Chưa có người nhận' },
            { key: 'due', label: 'Hạn xử lý', children: <DeadlineIndicator value={task.dueDate} /> },
          ] : []} />
          <div style={{ fontWeight: 600, margin: '16px 0 8px' }}>Bài nộp của sinh viên</div>
          {sub === undefined && !error ? <Skeleton active paragraph={{ rows: 3 }} /> : <>
            {error && <Alert type="error" showIcon title={error} />}
            {sub === null && !error && <Alert type="warning" showIcon title="Sinh viên chưa có lần nộp nào cho bước này." />}
            {sub && <>
              <div style={{ color: '#8a94a6', marginBottom: 8 }}>{sub.submitted_by} · {dateText(sub.submitted_at)}</div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Ghi chú của sinh viên</div>
              <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{note || <span style={{ color: '#8a94a6' }}>Không có ghi chú.</span>}</div>
              {sub.form_data && <div style={{ marginTop: 12 }}><div style={{ fontWeight: 600, marginBottom: 6 }}>Nội dung biểu mẫu</div><FormDataView data={sub.form_data} config={sub.form_config} /></div>}
              {sub.attachment_url && !isFile && <div style={{ marginTop: 12, overflowWrap: 'anywhere' }}><b>Liên kết: </b><a href={sub.attachment_url} target="_blank" rel="noreferrer">{sub.attachment_url}</a></div>}
            </>}
          </>}
          {variables.filter(variable => variable.stepKey !== stepKey && variable.reviewerView !== false).length > 0 && <>
            <Divider style={{ margin: '16px 0 12px' }} />
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Thông tin đã nhập ở các bước khác</div>
            <VariableList variables={variables.filter(variable => variable.stepKey !== stepKey && variable.reviewerView !== false)} />
          </>}
          {isSimilarity && task?.thesisId && <SimilarityHistory thesisId={task.thesisId} />}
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
        </>}
        feedback={feedbackOpen && (isSimilarity && task ? <SimilarityResultForm key={task.id} task={task} canClaim={canClaim} disabled={completeDisabled}
          onClaim={onClaim} onSaved={onResultSaved} onBusy={setSimilaritySaving} /> : <>
          <div className="report-review-panel-title">Đánh giá báo cáo</div><p className="report-review-panel-hint">Đọc tài liệu và ghi nhận kết quả xử lý.</p>
          {task && <Tag style={{ marginBottom: 12 }}>{task.name}</Tag>}
          <label style={{ display: 'block', marginBottom: 6 }}>Kết quả đánh giá</label>
          <div className="report-review-decisions" role="group" aria-label="Kết quả đánh giá">
            <Button type={decision === true ? 'primary' : 'default'} aria-pressed={decision === true} onClick={() => onDecision(true)}>{passLabel(task?.taskDefinitionKey)}</Button>
            <Button danger={decision === false} type={decision === false ? 'primary' : 'default'} aria-pressed={decision === false} onClick={() => onDecision(false)}>Cần chỉnh sửa</Button>
          </div>
          <label style={{ display: 'block', marginBottom: 6 }}>{commentField?.label || 'Nhận xét'}{commentField?.required && <span style={{ color: '#ff4d4f' }}> *</span>}</label>
          {commentField?.hint && <small style={{ display: 'block', marginBottom: 6, color: '#536579' }}>{commentField.hint}</small>}
          <RichTextEditor value={comment} onChange={onComment} placeholder="Nhận xét theo từng ý, có thể dùng danh sách và bảng..." />
          {decision === true && needsSignature && <div style={{ margin: '16px 0' }}>
            <div style={{ marginBottom: 6 }}>Chữ ký xác nhận <span style={{ color: '#ff4d4f' }}>*</span></div>
            <SignaturePad value={signature} onChange={onSignature} />
          </div>}
          <div className="report-review-submit">
            {canClaim && <Button block onClick={onClaim}>Nhận tác vụ để đánh giá</Button>}
            <Button block type="primary" disabled={completeDisabled || decision === undefined || (decision === true && needsSignature && !signature) || (decision === false && !comment.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim())} onClick={onComplete}>Lưu kết quả đánh giá</Button>
            <span>{decision === false ? 'Ghi rõ nội dung sinh viên cần chỉnh sửa.' : 'Kết quả được áp dụng khi bạn bấm lưu.'}</span>
          </div>
        </>)}
      >
          {isFile && pdfUrl
            ? <iframe title="Báo cáo PDF" src={`${pdfUrl}${PDF_VIEW}`} style={{ flex: 1, width: '100%', border: 0, background: '#525659' }} />
            : <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24 }}>
              {isFile ? <Skeleton active style={{ width: 360 }} />
                : <Empty description={sub === undefined && !error ? 'Đang tải báo cáo...' : 'Không có file PDF để hiển thị'} />}
            </div>}
      </ReviewLayout>
    </DocumentReviewModal>
  )
}
