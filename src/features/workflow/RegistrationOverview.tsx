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

export function RegistrationOverview({ thesis, roundName, roundActive, members = [], decisions = [], steps = [] }: { thesis: Thesis; roundName?: string; roundActive?: boolean; members?: ThesisMember[]; decisions?: Feedback[]; steps?: WorkflowStep[] }) {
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
  const currentStep = steps.findIndex(step => step.step_key === thesis.currentStatus)
  // During the proposal stage the proposal panel under the overview already offers its own viewer.
  const hasProposalPanel = started && ['submitProposal', 'reviseProposal', 'submitSignedProposal', 'reviewProposal', 'facultyFinalApproval', 'advisorSignature'].includes(thesis.currentStatus || '')
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <Card size="small" title="Trạng thái đăng ký" extra={<Tag color={thesisStatusColor(thesis)}>{thesisStatusLabel(thesis)}</Tag>}>
      {steps.length > 0 && <Steps direction="vertical" size="small" current={thesis.currentStatus === 'COMPLETED' ? steps.length : Math.max(0,currentStep)} status={rejected ? 'error' : undefined} items={steps.map(step => ({ title: step.label, description: step.step_key === thesis.currentStatus ? 'Đang chờ xử lý' : undefined }))} />}
      <Alert style={{ marginTop: 20 }} showIcon type={rejected ? 'error' : pending ? 'info' : 'success'}
        title={rejected ? 'Giảng viên đã từ chối nhận hướng dẫn' : thesisStatusLabel(thesis)}
        description={rejected ? (thesis.guidanceComment ? <RichTextView html={thesis.guidanceComment} /> : 'Xem phản hồi bên dưới để biết lý do.') : started ? 'Hồ sơ đang được xử lý theo quy trình của học kỳ.' : 'Đề cương chưa bắt đầu xử lý.'} />
    </Card>
    <Card size="small" title="Thông tin đăng ký" extra={hasProposalPanel ? undefined : <Button size="small" icon={<FileTextOutlined />} onClick={() => setViewing(true)}>Xem nội dung đề cương</Button>}>
      <Descriptions column={{ xs: 1, sm: 2 }} items={[
        { key: 'title', label: 'Đề tài', children: thesis.title, span: 2 },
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
