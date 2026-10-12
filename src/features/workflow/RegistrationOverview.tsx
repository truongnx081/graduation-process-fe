import { useEffect, useState } from 'react'
import { Alert, Button, Card, Descriptions, Space, Steps, Tag, Timeline } from '@/components/ui'
import { FileTextOutlined } from '@ant-design/icons'
import { ProposalReader, RichTextView, type ProposalVersion } from '@/components/ui'
import { loadLatestSubmission, loadProposalVersions } from './ProposalWorkspace'
import { exportThesisDocument } from './documentExport'
import type { Feedback, Thesis, ThesisMember, Round, WorkflowStep } from '@/services/api/workflowService'

export const roundOptionLabel = (round: Round) => `${round.active ? 'Đang mở' : 'Đã đóng'} · ${round.name} · HK${round.semester_number}, ${round.academic_year_code}`

export const isPendingGuidance = (thesis: Thesis) => thesis.currentStatus === 'confirmGuidance' || !thesis.processInstanceId && ['REGISTERED', 'PENDING_SUPERVISOR'].includes(thesis.currentStatus || '')
const labels: Record<string, string> = {
  REGISTERED: 'Chờ giảng viên xác nhận', PENDING_SUPERVISOR: 'Chờ giảng viên xác nhận', GUIDANCE_REJECTED: 'Giảng viên từ chối hướng dẫn',
  COMPLETED: 'Đã hoàn thành',
}
export const thesisStatusLabel = (thesis: Thesis) => thesis.currentStatusLabel || labels[thesis.currentStatus || ''] || (thesis.processInstanceId ? 'Đang thực hiện đồ án' : 'Chưa bắt đầu')
/** Statuses where the proposal is still being prepared or approved, shown in gold instead of green. */
const IN_PROGRESS = ['submitProposal', 'reviewProposal', 'reviseProposal', 'advisorSignature', 'submitSignedProposal', 'facultyFinalApproval', 'registerThesis', 'confirmGuidance']
export const thesisStatusColor = (thesis: Thesis) => isPendingGuidance(thesis) || IN_PROGRESS.includes(thesis.currentStatus || '') ? 'gold' : thesis.currentStatus === 'GUIDANCE_REJECTED' ? 'red' : 'green'
const date = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

const ROLE_LABELS: Record<WorkflowStep['assignee_role'], string> = { STUDENT: 'bạn', LECTURER: 'giảng viên hướng dẫn', FACULTY_STAFF: 'Khoa', COMMITTEE: 'Hội đồng' }

export function RegistrationOverview({ thesis, roundName, roundActive, members = [], decisions = [], lastFeedback, steps = [], proposalPanelBelow = false }: { thesis: Thesis; roundName?: string; roundActive?: boolean; members?: ThesisMember[]; decisions?: Feedback[]; lastFeedback?: Feedback; steps?: WorkflowStep[]; proposalPanelBelow?: boolean }) {
  const [viewing, setViewing] = useState(false)
  const [proposalHtml, setProposalHtml] = useState(thesis.description)
  const [proposalExplanation, setProposalExplanation] = useState<string>()
  const [proposalVersions, setProposalVersions] = useState<ProposalVersion[]>([])
  useEffect(() => {
    if (!viewing) return
    let active = true
    void Promise.all([loadLatestSubmission(thesis), loadProposalVersions(thesis)]).then(([latest, history]) => { if (active) { setProposalHtml(latest.content); setProposalExplanation(latest.explanation); setProposalVersions(history) } })
    return () => { active = false }
  }, [viewing, thesis])
  const pending = isPendingGuidance(thesis)
  const rejected = thesis.currentStatus === 'GUIDANCE_REJECTED'
  const started = !!thesis.processInstanceId
  const completed = thesis.currentStatus === 'COMPLETED'
  const currentIndex = steps.findIndex(step => step.step_key === thesis.currentStatus)
  const currentStep = currentIndex >= 0 ? steps[currentIndex] : undefined
  const waitingFor = currentStep ? ROLE_LABELS[currentStep.assignee_role] : undefined
  // The latest review sent the work back: the process is at a student step again because of that feedback.
  const sentBack = !!lastFeedback && !lastFeedback.approved && currentStep?.assignee_role === 'STUDENT' && currentStep.kind === 'SUBMIT'
  const alertType = rejected ? 'error' : sentBack ? 'warning' : completed ? 'success' : currentStep?.assignee_role === 'STUDENT' ? 'warning' : 'info'
  const alertTitle = rejected ? 'Giảng viên đã từ chối nhận hướng dẫn'
    : completed ? 'Đồ án đã hoàn thành'
      : sentBack ? `${lastFeedback.step_name || 'Bước duyệt'}: cần chỉnh sửa`
        : currentStep ? (currentStep.assignee_role === 'STUDENT' ? `Đến lượt bạn: ${currentStep.label}` : `Đang chờ ${waitingFor}: ${currentStep.label}`)
          : thesisStatusLabel(thesis)
  const alertText = rejected ? (thesis.guidanceComment ? <RichTextView html={thesis.guidanceComment} /> : 'Xem phản hồi bên dưới để biết lý do.')
    : completed ? 'Hồ sơ đã đi hết quy trình của học kỳ.'
      : sentBack ? `${lastFeedback.reviewer} đã xem xét và yêu cầu chỉnh sửa. Đọc phản hồi rồi gửi lại ở mục bên dưới; quy trình sẽ chạy tiếp sau khi bạn gửi.`
        : currentStep ? (currentStep.assignee_role === 'STUDENT' ? 'Bạn cần hoàn thành bước này để hồ sơ đi tiếp.' : 'Bạn không cần làm gì thêm; trạng thái tự cập nhật khi có kết quả.')
          : started ? 'Hồ sơ đang được xử lý theo quy trình của học kỳ.' : 'Đề cương chưa bắt đầu xử lý.'
  // Only the student page shows the proposal panel under the overview (with its own viewer); lecturers and Faculty need this button.
  const hasProposalPanel = proposalPanelBelow && started && ['submitProposal', 'reviseProposal', 'submitSignedProposal', 'reviewProposal', 'facultyFinalApproval', 'advisorSignature'].includes(thesis.currentStatus || '')
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <Card size="small" title="Trạng thái đăng ký" extra={<Tag color={thesisStatusColor(thesis)}>{thesisStatusLabel(thesis)}</Tag>}>
      {steps.length > 0 && <Steps orientation="vertical" size="small" current={completed ? steps.length : Math.max(0, currentIndex)} status={rejected || sentBack ? 'error' : undefined}
        items={steps.map(step => ({ title: step.label, description: step.step_key === thesis.currentStatus ? (sentBack ? 'Cần chỉnh sửa theo phản hồi' : step.assignee_role === 'STUDENT' ? 'Đến lượt bạn' : `Đang chờ ${ROLE_LABELS[step.assignee_role]}`) : undefined }))} />}
      <Alert style={{ marginTop: 20 }} showIcon type={alertType} title={alertTitle} description={alertText} />
    </Card>
    <Card size="small" title="Thông tin đăng ký" extra={hasProposalPanel ? undefined : <Button size="small" icon={<FileTextOutlined />} onClick={() => setViewing(true)}>Xem nội dung đề cương</Button>}>
      <Descriptions column={{ xs: 1, sm: 2 }} items={[
        { key: 'title', label: 'Đề tài', children: thesis.title, span: 2 },
        ...(thesis.titleEn ? [{ key: 'titleEn', label: 'Đề tài (tiếng Anh)', children: thesis.titleEn, span: 2 }] : []),
        { key: 'lecturer', label: 'Giảng viên hướng dẫn', children: thesis.lecturer?.fullName || '—' },
        { key: 'round', label: 'Đợt ĐATN', children: <Space wrap>{roundName || 'Đang tải tên đợt…'}{roundActive !== undefined && <Tag color={roundActive ? 'green' : 'default'}>{roundActive ? 'Đang mở' : 'Đã đóng'}</Tag>}</Space> },
        { key: 'student', label: 'Sinh viên đăng ký', children: thesis.student?.fullName || '—' },
        { key: 'date', label: 'Ngày phản hồi', children: date(thesis.guidanceRespondedAt) },
        { key: 'members', label: 'Thành viên nhóm', span: 2, children: <Space wrap>{(members.length ? members.map(m => m.user) : [thesis.student]).filter(Boolean).map(person => <Tag key={person!.id}>{person!.fullName} ({person!.username})</Tag>)}</Space> },
      ]} />
    </Card>
    {decisions.length > 0 && <Card size="small" title="Lịch sử xác nhận hướng dẫn"><Timeline items={decisions.map(d => ({ color: d.approved ? 'green' : 'red', children: <><strong>{d.reviewer} — {d.approved ? 'Đồng ý hướng dẫn' : 'Từ chối hướng dẫn'}</strong><RichTextView html={d.comment} /><small>{date(d.reviewed_at)}</small></> }))} /></Card>}
    <ProposalReader open={viewing} onClose={() => setViewing(false)} title={`Đề cương: ${thesis.title}`} html={proposalHtml} explanation={proposalExplanation} versions={proposalVersions} onExport={(kind, format, version) => exportThesisDocument(thesis.id, kind, format, version?.id)} />
  </div>
}
