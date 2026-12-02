import { useEffect, useMemo, useState } from 'react'
import { Collapse } from '@/components/ui'
import { ContentColumns, Alert, Button, Card, Descriptions, Space, Steps, Tag, Timeline } from '@/components/ui'
import { FileTextOutlined } from '@ant-design/icons'
import { ProposalReader, RichTextView, type ProposalVersion } from '@/components/ui'
import { loadLatestSubmission, loadProposalVersions } from './ProposalWorkspace'
import { exportThesisDocument, previewThesisDocument } from './documentExport'
import { workflowService, type Activity, type Feedback, type Thesis, type ThesisMember, type Round, type StepWindow, type WorkflowStep } from '@/services/api/workflowService'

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

/** The 15 workflow steps grouped into the few stages a student actually thinks in. */
const PHASES = [
  { key: 'proposal', label: 'Đề cương', steps: ['submitProposal', 'reviewProposal', 'reviseProposal', 'advisorSignature', 'submitSignedProposal', 'facultyFinalApproval'] },
  { key: 'guidance', label: 'Xác nhận hướng dẫn', steps: ['registerThesis', 'confirmGuidance'] },
  { key: 'midterm', label: 'Giữa kỳ', steps: ['midtermReport', 'reviewMidterm'] },
  { key: 'final', label: 'Cuối kỳ', steps: ['finalReport', 'advisorFinalReview'] },
  { key: 'defense', label: 'Bảo vệ', steps: ['submitFaculty', 'plagiarismCheck', 'reviseFinalReport', 'submitCouncil', 'councilAccept', 'scheduleDefense'] },
]

const ROLE_LABELS: Record<WorkflowStep['assignee_role'], string> = { STUDENT: 'sinh viên', LECTURER: 'giảng viên hướng dẫn', FACULTY_STAFF: 'Khoa', COMMITTEE: 'Hội đồng' }

export function RegistrationOverview({ thesis, roundName, roundActive, members = [], viewerRoles = ['STUDENT'], lastFeedback, steps = [], proposalPanelBelow = false }: { thesis: Thesis; roundName?: string; roundActive?: boolean; members?: ThesisMember[]; decisions?: Feedback[]; lastFeedback?: Feedback; steps?: WorkflowStep[]; proposalPanelBelow?: boolean; viewerRoles?: string[] }) {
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
  const [activities, setActivities] = useState<Activity[] | null>(null)
  const [windows, setWindows] = useState<StepWindow[]>([])
  useEffect(() => {
    if (!thesis.phaseId) return
    let active = true
    void workflowService.core.windows(thesis.phaseId).then(items => { if (active) setWindows(items) }).catch(() => { if (active) setWindows([]) })
    return () => { active = false }
  }, [thesis.phaseId])
  const rejected = thesis.currentStatus === 'GUIDANCE_REJECTED'
  const started = !!thesis.processInstanceId
  const completed = thesis.currentStatus === 'COMPLETED'
  const currentIndex = steps.findIndex(step => step.step_key === thesis.currentStatus)
  const currentStep = currentIndex >= 0 ? steps[currentIndex] : undefined
  // The first proposal submission is not bound to the step window on the server, so it is never flagged.
  const closesAt = currentStep && currentStep.step_key !== 'submitProposal' ? windows.find(w => w.step_key === currentStep.step_key)?.closes_at : undefined
  const overdue = started && !completed && !rejected && !!closesAt && new Date(closesAt).getTime() < Date.now()
  const phaseOf = (key?: string) => PHASES.findIndex(phase => phase.steps.includes(key ?? ''))
  // A workflow edited by Faculty may contain steps unknown to PHASES: place them by their position in the process.
  const phaseIndex = completed ? PHASES.length : !started ? -1 : phaseOf(thesis.currentStatus) >= 0 ? phaseOf(thesis.currentStatus)
    : Math.min(PHASES.length - 1, Math.floor(Math.max(0, currentIndex) / Math.max(1, steps.length) * PHASES.length))
  const stepLabels = useMemo(() => new Map(steps.map(step => [step.step_key, step.label])), [steps])
  // Real history when loaded (a step sent back appears again each time it was passed), otherwise the steps before the current one.
  const pastSteps = useMemo(() => activities
    ? activities.filter(a => a.endTime && stepLabels.has(a.activityId)).sort((a, b) => String(a.endTime).localeCompare(String(b.endTime)))
      .map(a => ({ key: `${a.activityId}-${a.endTime}`, label: stepLabels.get(a.activityId)!, at: a.endTime }))
    : steps.slice(0, completed ? steps.length : Math.max(0, currentIndex)).map(step => ({ key: step.step_key, label: step.label, at: undefined as string | undefined })),
  [activities, steps, stepLabels, completed, currentIndex])
  const loadActivities = () => { if (activities === null) void workflowService.theses.history(thesis.id).then(setActivities).catch(() => setActivities(null)) }
  // The wording speaks to whoever is looking: "your turn" only when the current step belongs to the viewer's role.
  const viewerIsStudent = viewerRoles.includes('STUDENT')
  const myTurn = !!currentStep && viewerRoles.includes(currentStep.assignee_role)
  const waitingFor = currentStep ? ROLE_LABELS[currentStep.assignee_role] : undefined
  // The latest review sent the work back: the process is at a student step again because of that feedback.
  const sentBack = !!lastFeedback && !lastFeedback.approved && currentStep?.assignee_role === 'STUDENT' && currentStep.kind === 'SUBMIT'
  const alertType = rejected ? 'error' : overdue ? 'error' : sentBack ? (viewerIsStudent ? 'warning' : 'info') : completed ? 'success' : myTurn ? 'warning' : 'info'
  const alertTitle = rejected ? 'Giảng viên đã từ chối nhận hướng dẫn'
    : completed ? 'Đồ án đã hoàn thành'
      : sentBack ? `${lastFeedback.step_name || 'Bước duyệt'}: cần chỉnh sửa`
        : currentStep ? (myTurn ? `Việc cần làm: ${currentStep.label}` : `Đang chờ ${waitingFor}: ${currentStep.label}`)
          : thesisStatusLabel(thesis)
  const alertText = rejected ? (thesis.guidanceComment ? <RichTextView html={thesis.guidanceComment} /> : 'Xem phản hồi bên dưới để biết lý do.')
    : completed ? 'Hồ sơ đã đi hết quy trình của học kỳ.'
      : sentBack ? (viewerIsStudent ? `${lastFeedback.reviewer} yêu cầu chỉnh sửa. Đọc phản hồi rồi gửi lại ở mục bên dưới.` : `${lastFeedback.reviewer} đã yêu cầu chỉnh sửa. Đang chờ sinh viên gửi lại.`)
        : currentStep ? (myTurn ? 'Bạn cần hoàn thành bước này để hồ sơ đi tiếp.' : viewerIsStudent ? 'Bạn không cần làm gì thêm; trạng thái tự cập nhật khi có kết quả.' : 'Trạng thái tự cập nhật khi có kết quả.')
          : started ? 'Hồ sơ đang được xử lý theo quy trình của học kỳ.' : 'Đề cương chưa bắt đầu xử lý.'
  // Only the student page shows the proposal panel under the overview (with its own viewer); lecturers and Faculty need this button.
  const hasProposalPanel = proposalPanelBelow && started && ['submitProposal', 'reviseProposal', 'submitSignedProposal', 'reviewProposal', 'facultyFinalApproval', 'advisorSignature'].includes(thesis.currentStatus || '')
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <ContentColumns>
    <Card size="small" title="Tiến độ đồ án" extra={<Space size={4}>{overdue && <Tag color="red">Quá hạn</Tag>}<Tag color={thesisStatusColor(thesis)}>{currentStep && started && !completed && !rejected ? currentStep.label : thesisStatusLabel(thesis)}</Tag></Space>}>
      {steps.length > 0 && <Steps size="small" current={Math.max(0, phaseIndex)} status={rejected || sentBack ? 'error' : undefined}
        items={PHASES.map((phase, index) => ({ title: phase.label, status: phaseIndex < 0 ? 'wait' : undefined, disabled: index > phaseIndex }))} />}
      <Alert style={{ marginTop: 12 }} showIcon type={alertType} title={alertTitle} description={<>{alertText}{overdue && <div style={{ marginTop: 4, fontWeight: 600 }}>Bước này đã quá hạn từ {date(closesAt)}.</div>}</>} />
      {steps.length > 0 && started && pastSteps.length > 0 && <Collapse ghost size="small" style={{ marginTop: 8 }} onChange={loadActivities}
        items={[{ key: 'past', label: `Các bước đã qua (${pastSteps.length})`, children: <Timeline items={pastSteps.map(step => ({ color: 'green', children: <><b>{step.label}</b>{step.at && <div style={{ color: '#8a94a6' }}>{date(step.at)}</div>}</> }))} /> }]} />}
    </Card>
    <Card size="small" title="Thông tin đăng ký" extra={hasProposalPanel ? undefined : <Button type="primary" size="small" icon={<FileTextOutlined />} onClick={() => setViewing(true)}>Xem nội dung đề cương</Button>}>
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
    </ContentColumns>
    <ProposalReader open={viewing} onClose={() => setViewing(false)} title={`Đề cương: ${thesis.title}`} html={proposalHtml} explanation={proposalExplanation} versions={proposalVersions} onExport={(kind, format, version) => exportThesisDocument(thesis.id, kind, format, version?.id)} onPreview={version => previewThesisDocument(thesis.id, version?.id)} />
  </div>
}
