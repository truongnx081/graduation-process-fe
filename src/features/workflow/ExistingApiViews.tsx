import './StudentThesisHistory.scss'
import { departmentPermissions } from '@/features/workflow/Department.permissions'
import { taskPermissions } from '@/features/workflow/Task.permissions'
import { thesisPermissions } from '@/features/workflow/Thesis.permissions'
import { auditPermissions } from '@/features/workflow/AuditLog.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { ErrorState } from '@/components/ui'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Alert, App, Button, Card, DatePicker, Descriptions, Empty, Form, Input, Modal, Popconfirm, Select, Skeleton, Space, Tabs, Tag, Upload } from '@/components/ui'
import { DeleteOutlined, EditOutlined, FileTextOutlined, PlusOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons'
import { DeadlineIndicator, EntityCell, FilterField, FormDrawer, ManagementWorkspace, ProposalReader, RichTextEditor, RichTextView, SignaturePad, SimpleDataTable, singleRowSelection, type ProposalSignature, type ProposalVersion } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Activity, type AuditLog, type DefenseSchedule, type Department, type Feedback, type Page, type ReviewRecord, type Submission, type Task, type Thesis, type ThesisMember, type Round, type WorkflowStep } from '@/services/api/workflowService'
import { ProposalWorkspace, loadLatestSubmission, loadProposalVersions, loadSignatures, passLabel } from './ProposalWorkspace'
import { exportThesisDocument, previewThesisDocument, warmProposalPdf } from './documentExport'
import { ActivityTimeline } from './ActivityTimeline'
import { SimilarityHistory } from './SimilarityResultPanel'
import { REPORT_REVIEW_STEPS, ReportReviewModal, reviewNeedsSignature } from './ReportReviewModal'
import { DynamicStepForm } from './DynamicStepForm'
import { ThesisDocumentsTab } from './ThesisDocuments'
import { useReviewerSide } from './reviewerSide'
import { RegistrationOverview, isPendingGuidance, thesisStatusColor, thesisStatusLabel } from './RegistrationOverview'
import type { User } from '@/features/auth/types'

const errorText = (error: unknown) => friendlyError(error, 'Không thực hiện được yêu cầu. Vui lòng thử lại.')
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'
const emptyPage = <T,>(): Page<T> => ({ content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 })

type ThesisForm = { title: string; titleEn?: string; description: string; lecturerId: string }

/** Proposal steps carry the proposal text itself (no files); everything else with an attachment is a document the group pushed. */
const PROPOSAL_STEP_KEYS = ['submitProposal', 'reviseProposal', 'submitSignedProposal']
/** Everything up to (and including) the supervisor's guidance confirmation; after it the thesis moves to "Đề tài hướng dẫn". */
/** After these steps the proposal is approved and can only be read. */
const PROPOSAL_EDITABLE_STATUSES = [...PROPOSAL_STEP_KEYS, 'reviewProposal', 'advisorSignature', 'facultyFinalApproval']
const attachmentName = (url: string) => url.startsWith('/api/theses/') ? url.split('/').pop()?.slice(37) || 'báo cáo.pdf' : url

/** `current` opens the student's active thesis straight away; `completed` lists all of the student's theses as cards. */
import { takeQueuedOptions, takeQueuedThesis, type ThesisOpenOptions } from '@/features/dashboard/pendingThesis'
import { ThesisMessagesPanel } from './ThesisMessagesPanel'

export function ThesisView({ currentUser, title = 'Đề tài', pendingOnly = false, view = 'default' }: { currentUser: User; title?: string; pendingOnly?: boolean; view?: 'default' | 'current' | 'completed' | 'preGuidance' | 'postGuidance' }) {
  const { message } = App.useApp()
  const formId = useId()
  const [form] = Form.useForm<ThesisForm>()
  const [rounds, setRounds] = useState<Round[]>([])
  const [lecturerOptions, setLecturerOptions] = useState<{ id: string; full_name: string; email: string }[]>([])
  const [guidanceComment, setGuidanceComment] = useState('')
  useEffect(() => { void workflowService.core.rounds().then(setRounds).catch(() => {}) }, [])
  const [query, setQuery] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page<Thesis>>(emptyPage())
  const [selected, setSelected] = useState<Thesis | null>(null)
  const [detail, setDetail] = useState<Thesis | null>(null)
  const [, setHistory] = useState<Activity[]>([])
  const [members, setMembers] = useState<ThesisMember[]>([])
  const [logs, setLogs] = useState<Page<AuditLog>>(emptyPage())
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [feedbackItems, setFeedbackItems] = useState<Feedback[]>([])
  const [defenseSchedule, setDefenseSchedule] = useState<DefenseSchedule[]>([])
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([])
  // Report reviews (midterm / final) waiting for the viewer, handled right from the thesis detail.
  const [reviewTasks, setReviewTasks] = useState<Task[]>([])
  const [submitTasks, setSubmitTasks] = useState<Task[]>([])
  const [submitTask, setSubmitTask] = useState<Task | null>(null)
  const [reviewTask, setReviewTask] = useState<Task | null>(null)
  const [reviewDecision, setReviewDecision] = useState<boolean | undefined>(undefined)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSignature, setReviewSignature] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Thesis | null>(null)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const autoOpened = useRef(false)
  const [queuedOpts, setQueuedOpts] = useState<ThesisOpenOptions | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const userId = String(currentUser.id)
  const can = usePermissions()
  const canChange = can(thesisPermissions.update)
  useEffect(() => { if (canChange) void workflowService.core.lecturerCandidates().then(setLecturerOptions).catch(() => {}) }, [canChange])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const scope = currentUser.userType === 'STUDENT' ? { studentId: userId } : currentUser.userType === 'LECTURER' ? { lecturerId: userId } : {}
      setData(await workflowService.theses.search({ keyword: applied || undefined, page, size: 10, status: pendingOnly && view !== 'preGuidance' && view !== 'postGuidance' ? 'confirmGuidance' : undefined, stage: view === 'preGuidance' ? 'APPROVAL' : view === 'postGuidance' ? 'EXECUTION' : undefined, ...scope }))
    } catch (err) { setError(errorText(err)) }
    finally { setLoading(false); setLoaded(true) }
  }, [applied, page, currentUser.userType, userId, pendingOnly, view])
  useEffect(() => { void load() }, [load])
  // The "in progress" page has no list to pick from: it goes straight into the thesis that is still running.
  useEffect(() => {
    if (view !== 'current' || detail || autoOpened.current || !loaded) return
    const active = data.content.find(item => item.currentStatus !== 'COMPLETED' && item.currentStatus !== 'GUIDANCE_REJECTED')
    if (active) { autoOpened.current = true; void loadDetail(active.id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, detail, loaded, data.content])

  useEffect(() => {
    const queued = takeQueuedThesis()
    if (queued) { autoOpened.current = true; setQueuedOpts(takeQueuedOptions()); void loadDetail(queued) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const changeLeader = async (member: ThesisMember) => {
    if (!detail) return
    try { setMembers(await workflowService.theses.changeLeader(detail.id, member.userId)); message.success('Đã đổi trưởng nhóm'); await loadDetail(detail.id) }
    catch (err) { message.error(errorText(err)) }
  }
  const loadDetail = async (id: string) => {
    setGuidanceComment('')
    setLoading(true)
    setError('')
    try {
      const [item, activityItems, memberItems, auditItems, submissionItems, reviews, currentRounds, schedule] = await Promise.all([
        workflowService.theses.get(id), workflowService.theses.history(id),
        workflowService.theses.members(id), workflowService.theses.auditLogs(id), workflowService.theses.submissions(id), workflowService.theses.feedback(id),
        workflowService.core.rounds(), workflowService.theses.defenseSchedule(id),
      ])
      setSelected(item); setDetail(item); setHistory(activityItems); setMembers(memberItems); setLogs(auditItems); setSubmissions(submissionItems); setFeedbackItems(reviews)
      setRounds(currentRounds)
      setDefenseSchedule(schedule)
      setWorkflowSteps(await workflowService.core.roundSteps(item.phaseId))
      const openTasks = await workflowService.theses.tasks(id).catch(() => [] as Task[])
      setReviewTasks(openTasks.filter(task => !!REPORT_REVIEW_STEPS[task.taskDefinitionKey] && (task.canClaim || task.canComplete)))
      setSubmitTasks(currentUser.userType === 'STUDENT' ? openTasks.filter(task => task.kind === 'SUBMIT' && !PROPOSAL_STEP_KEYS.includes(task.taskDefinitionKey) && (view !== 'current' || task.phase !== 'APPROVAL')) : [])
    } catch (err) { setError(errorText(err)) }
    finally { setLoading(false) }
  }
  const confirmGuidance = async (approved: boolean) => {
    if (!detail) return
    setSaving(true)
    try {
      await workflowService.theses.confirmGuidance(detail.id, approved, guidanceComment.trim())
      message.success(approved ? 'Đã đồng ý nhận hướng dẫn' : 'Đã từ chối đăng ký')
      await loadDetail(detail.id); await load()
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }
  const claimReview = async () => {
    if (!reviewTask) return
    try { setReviewTask(await workflowService.tasks.claim(reviewTask.id, userId)) }
    catch (err) { message.error(errorText(err)) }
  }
  const completeReview = async () => {
    if (!reviewTask) return
    if (reviewDecision === undefined) { message.error('Vui lòng chọn kết quả đánh giá.'); return }
    if (!reviewDecision && !reviewComment.trim()) { message.error('Vui lòng ghi rõ nội dung cần chỉnh sửa.'); return }
    const signed = reviewDecision && reviewNeedsSignature(reviewTask)
    if (signed && !reviewSignature) { message.error('Vui lòng ký xác nhận trước khi hoàn thành.'); return }
    try {
      await workflowService.tasks.complete(reviewTask.id, { approved: reviewDecision, comment: reviewComment.trim(), ...(signed ? { signature: reviewSignature } : {}) })
      message.success('Đã gửi phản hồi'); setReviewTask(null); setReviewDecision(undefined); setReviewComment(''); setReviewSignature('')
      if (detail) await loadDetail(detail.id)
      await load()
    } catch (err) { message.error(errorText(err)) }
  }
  const openEditor = (item: Thesis | null) => {
    setEditing(item)
    form.setFieldsValue(item ? { title: item.title, titleEn: item.titleEn || '', description: item.description, lecturerId: item.lecturer?.id || '' } : { title: '', description: '', lecturerId: '' })
    setEditorOpen(true)
  }
  const save = async (values: ThesisForm) => {
    setSaving(true)
    try {
      if (!editing) return
      const result = await workflowService.theses.update(editing.id, { title: values.title, titleEn: values.titleEn ?? '', description: values.description, lecturerId: values.lecturerId })
      setEditorOpen(false); message.success(editing ? 'Đã cập nhật đề tài' : 'Đã tạo đề tài')
      await load(); await loadDetail(result.id)
    } catch (err) { message.error(errorText(err)) }
    finally { setSaving(false) }
  }
  const remove = async () => {
    if (!selected) return
    setSaving(true)
    try { await workflowService.theses.remove(selected.id); setSelected(null); setDetail(null); message.success('Đã xóa đề tài'); await load() }
    catch (err) { message.error(errorText(err)) }
    finally { setSaving(false) }
  }
  return <>
    {!detail && view === 'current' && <ManagementWorkspace title={title} breadcrumb={['Đồ án tốt nghiệp', title]} loading={loading}>
      {error && <ErrorState message={error} />}
      {loaded && !loading && !error && <Empty description="Bạn chưa có đồ án đang thực hiện"><Space>
        <Button type="primary" onClick={() => { window.history.pushState({}, '', '/student/proposal'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Đăng ký đề tài</Button>
        <Button onClick={() => { window.history.pushState({}, '', '/student/history'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Xem đồ án đã thực hiện</Button>
      </Space></Empty>}
    </ManagementWorkspace>}
    {!detail && view === 'completed' && <ManagementWorkspace title={title} breadcrumb={['Đồ án tốt nghiệp', title]} loading={loading}>
      {error && <ErrorState message={error} />}
      {loaded && !loading && !error && data.content.length === 0 && <Empty description="Bạn chưa có đồ án nào" />}
      {data.content.length > 0 && <>
        <div className="student-thesis-summary"><div><span className="student-thesis-eyebrow">HỒ SƠ ĐỒ ÁN</span><h2>Đồ án của bạn</h2><p>Theo dõi trạng thái và xem lại thông tin các đề tài đã đăng ký.</p></div><Tag color="blue">{data.totalElements} đề tài</Tag></div>
        <div className="student-thesis-grid">
          {data.content.map(item => <Card key={item.id} className="student-thesis-card">
            <div className="student-thesis-card-top"><span className="student-thesis-document"><FileTextOutlined /></span><Tag color={thesisStatusColor(item)}>{thesisStatusLabel(item)}</Tag></div>
            <h3>{item.title}</h3>
            {item.titleEn && <p className="student-thesis-english">{item.titleEn}</p>}
            <div className="student-thesis-metadata">
              <div><span>GIẢNG VIÊN HƯỚNG DẪN</span><strong>{item.lecturer?.fullName || 'Chưa phân công'}</strong></div>
              <div><span>ĐỢT ĐỒ ÁN</span><strong>{rounds.find(r => r.id === item.phaseId)?.name || '—'}</strong></div>
              <div><span>SINH VIÊN ĐĂNG KÝ</span><strong>{item.student?.fullName || '—'}</strong></div>
            </div>
            <div className="student-thesis-card-footer"><span>{item.currentStatus === 'COMPLETED' ? 'Đã hoàn thành' : 'Đang thực hiện'}</span><Button type="primary" icon={<FileTextOutlined />} onClick={() => void loadDetail(item.id)}>Xem chi tiết</Button></div>
          </Card>)}
        </div>
      </>}

    </ManagementWorkspace>}
    {!detail && (view === 'default' || view === 'preGuidance' || view === 'postGuidance') && <ManagementWorkspace title={title} breadcrumb={['Đồ án tốt nghiệp', title]} loading={loading} selectionLabel={selected?.title} filters={<FilterField label="Tìm đề tài" htmlFor="thesis-query"><Input id="thesis-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tên hoặc mô tả đề tài" allowClear /></FilterField>} onSearch={() => { setPage(1); setApplied(query.trim()) }} onReset={() => { setPage(1); setQuery(''); setApplied('') }} actions={[
      ...(currentUser.userType === 'STUDENT' ? [{ key: 'add', content: <Button permission={thesisPermissions.create} type="primary" icon={<PlusOutlined />} onClick={() => { window.history.pushState({}, '', '/student/proposal'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Đăng ký đề tài</Button> }] : []),
      { key: 'edit', content: <Button icon={<EditOutlined />} disabled={!selected || !canChange || !!selected.processInstanceId && !PROPOSAL_EDITABLE_STATUSES.includes(selected.currentStatus ?? '')} title={selected?.processInstanceId && !PROPOSAL_EDITABLE_STATUSES.includes(selected.currentStatus ?? '') ? 'Đề cương đã được duyệt, chỉ được xem' : undefined} onClick={() => selected && openEditor(selected)}>Chỉnh sửa</Button> },
      { key: 'delete', content: <Popconfirm destructive disabled={!can(thesisPermissions.delete)} title="Xóa đề tài này?" description="Quy trình đang chạy cũng sẽ dừng." onConfirm={remove} okText="Xóa" cancelText="Hủy"><Button danger icon={<DeleteOutlined />} disabled={!selected || !can(thesisPermissions.delete) || saving}>Xóa</Button></Popconfirm> },
    ]}>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <SimpleDataTable<Thesis> rowKey="id" dataSource={data.content} remotePagination totalCount={data.totalElements} {...singleRowSelection<Thesis>({ selectedKey: selected?.id, label: item => `Chọn đề tài ${item.title}`, onSelect: setSelected })} pagination={{ current: data.page, pageSize: data.size, total: data.totalElements, showSizeChanger: false, onChange: setPage }} columns={[
        { title: 'Đề tài', dataIndex: 'title', render: (value: string, item) => <Button action="view" type="link" onClick={() => void loadDetail(item.id)}>{value}</Button> },
        { title: 'Sinh viên', render: (_, item) => item.student?.fullName || '—' },
        { title: 'Giảng viên', render: (_, item) => item.lecturer?.fullName || '—' },
        { title: 'Đợt ĐATN', render: (_, item) => rounds.find(r => r.id === item.phaseId)?.name || '—' },
        { title: 'Trạng thái', render: (_, item) => <Tag color={thesisStatusColor(item)}>{thesisStatusLabel(item)}</Tag> },
      ]} />
    </ManagementWorkspace>}
    {detail && <ManagementWorkspace title="Chi tiết đăng ký đồ án" loading={loading} scrollBody actions={[
      ...(view === 'current' ? [] : [{ key: 'back', content: <Button action="back" onClick={() => setDetail(null)}>Quay lại danh sách</Button> }]),
      { key: 'refresh', content: <Button action="refresh" onClick={() => void loadDetail(detail.id)}>Cập nhật trạng thái</Button> },
    ]}>
      {error && <ErrorState message={error} />}
      <RegistrationOverview thesis={detail} roundName={rounds.find(r => r.id === detail.phaseId)?.name} roundActive={rounds.find(r => r.id === detail.phaseId)?.active} members={members} viewerRoles={[...(currentUser.userType === 'STUDENT' ? ['STUDENT'] : []), ...(detail.lecturer?.id === userId ? ['LECTURER'] : []), ...(currentUser.roles ?? []).filter(role => role === 'FACULTY_STAFF' || role === 'COMMITTEE')]} decisions={feedbackItems.filter(f => f.step_key === 'confirmGuidance')} steps={workflowSteps} />
      {submitTasks.map(task => <Card key={task.id} size="small" title={task.name}>
        <Button type="primary" icon={<UploadOutlined />} onClick={() => setSubmitTask(task)}>Nộp báo cáo</Button>
      </Card>)}
      {reviewTasks.map(task => <Card key={task.id} size="small" title={`Việc cần xử lý - ${task.name}`}>
        <Button type="primary" onClick={() => { setReviewDecision(undefined); setReviewComment(''); setReviewSignature(''); setReviewTask(task) }}>{task.taskDefinitionKey === 'plagiarismCheck' ? 'Nhập kết quả trùng lặp' : 'Xem báo cáo & phản hồi'}</Button>
      </Card>)}
      {isPendingGuidance(detail) && currentUser.userType === 'LECTURER' && detail.lecturer?.id === userId && <Card size="small" title="Xác nhận nhận hướng dẫn">
        <p>Kiểm tra thông tin đề tài và nhóm sinh viên trước khi xác nhận. Đồng ý sẽ mở quy trình thực hiện đồ án cho nhóm.</p>
        <Input.TextArea aria-label="Nhận xét hoặc lý do từ chối" rows={3} maxLength={2000} showCount value={guidanceComment} onChange={e => setGuidanceComment(e.target.value)} placeholder="Nhận xét (bắt buộc khi từ chối)" />
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <Popconfirm disabled={!can(taskPermissions.approve) || !can(taskPermissions.update)} title="Đồng ý nhận hướng dẫn nhóm này?" onConfirm={() => void confirmGuidance(true)}><Button permission={taskPermissions.approve} action="confirm" type="primary" loading={saving} disabled={loading || saving || !can(taskPermissions.update)}>Đồng ý hướng dẫn</Button></Popconfirm>
          <Popconfirm destructive disabled={!can(taskPermissions.approve) || !can(taskPermissions.update)} title="Từ chối nhận hướng dẫn?" onConfirm={() => void confirmGuidance(false)}><Button permission={taskPermissions.approve} action="cancel" danger loading={saving} disabled={loading || saving || !can(taskPermissions.update) || !guidanceComment.trim()}>Từ chối</Button></Popconfirm>
        </div>
      </Card>}
      {detail.processInstanceId && <>
      <Tabs defaultActiveKey={queuedOpts?.tab} items={[
        { key: 'activity', label: 'Lịch sử hoạt động', children: <div style={{ maxHeight: 420, overflow: 'auto', padding: '8px 4px' }}><ActivityTimeline submissions={submissions} feedback={feedbackItems} actors={{ viewerId: userId, leaderId: detail.student?.id, lecturerId: detail.lecturer?.id, memberIds: members.map(member => member.userId), stepRoles: Object.fromEntries(workflowSteps.map(step => [step.step_key, step.assignee_role])) }} /></div> },
        { key: 'similarity', label: 'Kết quả trùng lặp', children: <SimilarityHistory thesisId={detail.id} /> },
        { key: 'files', label: `Tài liệu đã nộp (${submissions.filter(item => item.attachment_url && !PROPOSAL_STEP_KEYS.includes(item.step_key)).length})`, children: <div style={{ maxHeight: 420, overflow: 'auto' }}><SimpleDataTable<Submission> rowKey="id" dataSource={[...submissions].filter(item => item.attachment_url && !PROPOSAL_STEP_KEYS.includes(item.step_key)).reverse()} columns={[
          { title: 'Tên file', dataIndex: 'attachment_url', render: (url: string) => <><FileTextOutlined /> {attachmentName(url)}</> },
          { title: 'Bước', dataIndex: 'step_name', render: (_, row) => row.step_name || row.step_key },
          { title: 'Người nộp', dataIndex: 'submitted_by' },
          { title: 'Thời gian', dataIndex: 'submitted_at', render: dateText },
          { title: '', key: 'open', render: (_: unknown, row: Submission) => row.attachment_url?.startsWith('/api/theses/')
            ? <Button size="small" onClick={() => void workflowService.theses.openAttachment(row.attachment_url!).catch(err => message.error(errorText(err)))}>Xem</Button>
            : <a href={row.attachment_url} target="_blank" rel="noreferrer">Mở liên kết</a> },
        ]} /></div> },
        ...(defenseSchedule.length ? [{ key: 'defense', label: 'Lịch bảo vệ', children: <Descriptions column={1} items={[{ key: 'at', label: 'Thời gian', children: dateText(defenseSchedule[0].defense_at) }, { key: 'room', label: 'Phòng', children: defenseSchedule[0].room }, { key: 'council', label: 'Hội đồng', children: defenseSchedule[0].council_name }, { key: 'notes', label: 'Ghi chú', children: defenseSchedule[0].notes || '—' }]} /> }] : []),
        { key: 'notes', label: 'Ghi chú & trao đổi', children: <ThesisMessagesPanel key={detail.id} thesisId={detail.id} currentUserId={userId} initialAudience={queuedOpts?.audience} initialText={queuedOpts?.draft} viewerRoles={[...(currentUser.userType === 'STUDENT' ? ['STUDENT' as const] : []), ...(detail.lecturer?.id === userId ? ['LECTURER' as const] : []), ...(currentUser.userType === 'ADMIN' || currentUser.roles?.includes('FACULTY_STAFF') ? ['FACULTY' as const] : [])]} /> },
        { key: 'documents', label: 'Xuất tài liệu', children: <ThesisDocumentsTab thesis={detail} /> },
        { key: 'members', label: `Thành viên (${members.length})`, children: <div style={{ height: 300 }}><SimpleDataTable<ThesisMember> rowKey="userId" dataSource={members} columns={[{ title: 'Sinh viên trong nhóm', render: (_, item) => item.user?.fullName || item.userId }, { title: 'Vai trò', render: (_, item) => item.userId === detail.student?.id ? <Tag color="blue">Trưởng nhóm</Tag> : 'Thành viên' }, { title: 'Quyền nộp bài', render: (_, item) => item.locked ? <Tag color="red">Bị khóa nộp</Tag> : <Tag color="green">Được nộp</Tag> }, { title: '', key: 'actions', render: (_: unknown, item: ThesisMember) => item.userId === detail.student?.id ? null : <Space>{(String(currentUser.id) === detail.lecturer?.id || currentUser.userType === 'ADMIN' || currentUser.roles?.includes('FACULTY_STAFF')) && <Popconfirm title="Đặt sinh viên này làm trưởng nhóm?" onConfirm={() => void changeLeader(item)}><Button size="small">Đặt làm trưởng nhóm</Button></Popconfirm>}</Space> }]} /></div> },
        ...(currentUser.userType === 'STUDENT' ? [] : [{ key: 'audit', label: 'Nhật ký', children: <div style={{ height: 300 }}><SimpleDataTable<AuditLog> rowKey="id" dataSource={logs.content} remotePagination totalCount={logs.totalElements} pagination={{ current: logs.page, pageSize: logs.size, total: logs.totalElements, onChange: async p => setLogs(await workflowService.theses.auditLogs(detail.id, p)) }} columns={[{ title: 'Thời gian', dataIndex: 'executionTime', render: dateText }, { title: 'Thao tác', dataIndex: 'actionName' }, { title: 'Bước', dataIndex: 'stepName' }]} /></div> }]),
      ]} /></>}
    </ManagementWorkspace>}
    <Modal open={!!submitTask} title={submitTask?.name} width={640} footer={null} destroyOnHidden onCancel={() => setSubmitTask(null)}>
      {submitTask && <DynamicStepForm task={submitTask} userId={userId} onDone={() => { setSubmitTask(null); if (detail) void loadDetail(detail.id); void load() }} />}
    </Modal>
    <ReportReviewModal onResultSaved={() => { setReviewTask(null); if (detail) void loadDetail(detail.id); void load() }} task={reviewTask} stepKey={reviewTask ? REPORT_REVIEW_STEPS[reviewTask.taskDefinitionKey] ?? '' : ''} decision={reviewDecision} onDecision={setReviewDecision} comment={reviewComment} onComment={setReviewComment} onClose={() => setReviewTask(null)} onClaim={() => void claimReview()} onComplete={() => void completeReview()} canClaim={!!reviewTask?.canClaim && can(taskPermissions.update)} completeDisabled={!reviewTask?.canComplete || !can(taskPermissions.update) || !can(taskPermissions.approve)} signature={reviewSignature} onSignature={setReviewSignature} />
    <FormDrawer width={720} saveDisabled={!can(thesisPermissions.update)} open={editorOpen} formId={formId} title={editing ? 'Chỉnh sửa đề tài' : 'Tạo đề tài'} saving={saving} onCancel={() => setEditorOpen(false)}>
      <Form id={formId} form={form} layout="vertical" onFinish={save}>
        <Form.Item name="title" label="Tên đề tài (tiếng Việt)" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="titleEn" label="Tên đề tài (tiếng Anh)"><Input maxLength={255} /></Form.Item>
        <Form.Item name="description" label="Mô tả"><Input.TextArea rows={4} /></Form.Item>
        <Form.Item name="lecturerId" label="Giảng viên hướng dẫn"><Select showSearch optionFilterProp="label" options={lecturerOptions.map(item => ({ value: item.id, label: `${item.full_name} — ${item.email}` }))} /></Form.Item>
        <Form.Item label="Đợt ĐATN"><Input value={rounds.find(item => item.id === editing?.phaseId)?.name || '—'} disabled /></Form.Item>
      </Form>
    </FormDrawer>
  </>
}

const REVIEW_STEP_LABELS: Record<string, string> = { plagiarismCheck: 'Ghi nhận kết quả trùng lặp', reviewProposal: 'Khoa kiểm tra đề cương', facultyFinalApproval: 'Khoa duyệt chính thức', advisorSignature: 'Giảng viên xác nhận đề cương', confirmGuidance: 'Giảng viên xác nhận hướng dẫn' }

/** Proposals Faculty has already reviewed: who reviewed, the result and the written comment. */
function ReviewedProposals({ stepKeys }: { stepKeys: string[] }) {
  const { message } = App.useApp()
  const [rows, setRows] = useState<ReviewRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [viewing, setViewing] = useState<ReviewRecord | null>(null)
  const [reading, setReading] = useState<ReviewRecord | null>(null)
  const [proposal, setProposal] = useState<Thesis | null>(null)
  const [versions, setVersions] = useState<ProposalVersion[]>([])
  const [signatures, setSignatures] = useState<ProposalSignature[]>([])
  const reviewerSide = useReviewerSide(proposal, !!reading)
  const load = useCallback(async () => {
    setLoading(true)
    try { setRows(await workflowService.theses.reviews(stepKeys)) }
    catch (err) { message.error(errorText(err)) }
    finally { setLoading(false) }
  }, [stepKeys, message])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    setProposal(null); setVersions([]); setSignatures([])
    if (!reading) return
    let active = true
    workflowService.theses.get(reading.thesis_id).then(async t => { const [latest, history, lecturerSigns] = await Promise.all([loadLatestSubmission(t), loadProposalVersions(t), loadSignatures(t.id)]); if (active) { setSignatures(lecturerSigns); setProposal({ ...t, description: latest.content, explanation: latest.explanation }); setVersions(history) } }).catch(err => message.error(errorText(err)))
    return () => { active = false }
  }, [reading, message])
  return <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
    <SimpleDataTable<ReviewRecord> rowKey="id" loading={loading} dataSource={rows} columns={[
      { title: 'Đề tài', dataIndex: 'thesis_title' },
      { title: 'Sinh viên', dataIndex: 'student_name' },
      { title: 'Việc cần làm', dataIndex: 'step_key', render: (v: string, item) => <Button type="link" onClick={() => setViewing(item)}>{REVIEW_STEP_LABELS[v] || v}</Button> },
      { title: 'Người xử lý', dataIndex: 'reviewer' },
      { title: 'Trạng thái', dataIndex: 'approved', render: (v: boolean, item) => <Tag color={v ? 'green' : 'red'}>{v ? passLabel(item.step_key) : 'Cần chỉnh sửa'}</Tag> },
      { title: 'Thời gian xử lý', dataIndex: 'reviewed_at', render: dateText },
      { title: '', key: 'actions', render: (_: unknown, item) => <Button type="link" size="small" onClick={() => item.step_key === 'plagiarismCheck' ? setViewing(item) : setReading(item)}>{item.step_key === 'plagiarismCheck' ? 'Xem kết quả' : 'Đọc đề cương'}</Button> },
    ]} />
    <Modal open={!!viewing} title={viewing?.step_key === 'plagiarismCheck' ? 'Kết quả trùng lặp' : 'Nhận xét'} subtitle={viewing?.thesis_title} width={720} onCancel={() => setViewing(null)} footer={<Button onClick={() => setViewing(null)}>Đóng</Button>} destroyOnHidden>
      {viewing && <>
        <Descriptions column={1} size="small" items={[
          { key: 'student', label: 'Sinh viên', children: viewing.student_name },
          { key: 'step', label: 'Bước', children: REVIEW_STEP_LABELS[viewing.step_key] || viewing.step_key },
          { key: 'reviewer', label: viewing.step_key === 'plagiarismCheck' ? 'Người ghi nhận' : 'Người duyệt', children: viewing.reviewer },
          { key: 'result', label: 'Kết quả', children: <Tag color={viewing.approved ? 'green' : 'red'}>{viewing.approved ? passLabel(viewing.step_key) : 'Cần chỉnh sửa'}</Tag> },
          { key: 'time', label: 'Thời gian', children: dateText(viewing.reviewed_at) },
        ]} />
        <div style={{ marginTop: 12, padding: '8px 12px', border: '1px solid #e5e5e5', borderRadius: 4, maxHeight: '50vh', overflow: 'auto' }}><RichTextView html={viewing.comment} /></div>
        {viewing.step_key === 'plagiarismCheck' && <SimilarityHistory thesisId={viewing.thesis_id} />}
        {viewing.signature && <div style={{ marginTop: 12 }}><div style={{ fontWeight: 600, marginBottom: 4 }}>Chữ ký xác nhận</div><img src={viewing.signature} alt={`Chữ ký của ${viewing.reviewer}`} style={{ maxWidth: 280, border: '1px solid #e5e5e5', borderRadius: 4, background: '#fff' }} /></div>}
      </>}
    </Modal>
    <ProposalReader open={!!reading} onClose={() => setReading(null)} hideExplanation={reviewerSide.hideExplanation} sideInfo={reviewerSide.sideInfo} title={`Đề cương: ${reading?.thesis_title || ''}`} subtitle={reading ? `Sinh viên: ${reading.student_name}` : undefined} html={proposal?.description} explanation={proposal?.explanation} versions={versions} signatures={signatures} onExport={(kind, format, version) => exportThesisDocument(reading?.thesis_id ?? '', kind, format, version?.id)} onPreview={version => previewThesisDocument(reading?.thesis_id ?? '', version?.id)} />
  </div>
}


export function TaskView({ currentUser, title = 'Tác vụ quy trình', stepKeys, defaultGroup }: { currentUser: User; title?: string; stepKeys?: string[]; defaultGroup?: string }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const userId = String(currentUser.id)
  const defaultFilter = defaultGroup !== undefined ? { assignee: '', candidateGroup: defaultGroup } : currentUser.roles?.includes('FACULTY_STAFF') ? { assignee: '', candidateGroup: 'FACULTY_STAFF' } : currentUser.roles?.includes('COMMITTEE') ? { assignee: '', candidateGroup: 'COMMITTEE' } : { assignee: '', candidateGroup: '' }
  const applied = defaultFilter
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [items, setItems] = useState<Task[]>([])
  const [tab, setTab] = useState<'pending' | 'done'>('pending')
  const [selected, setSelected] = useState<Task | null>(null)
  const [detail, setDetail] = useState<Task | null>(null)
  const [decisionState, setDecision] = useState<boolean | undefined>(undefined)
  const decision = decisionState
  const [feedback, setFeedback] = useState('')
  const [pdf, setPdf] = useState<File | null>(null)
  const [defenseAt, setDefenseAt] = useState<string>()
  const [defenseRoom, setDefenseRoom] = useState('')
  const [councilName, setCouncilName] = useState('')
  const [proposal, setProposal] = useState<Thesis | null>(null)
  const [versions, setVersions] = useState<ProposalVersion[]>([])
  const [signatures, setSignatures] = useState<ProposalSignature[]>([])
  const [reading, setReading] = useState(false)
  const taskSide = useReviewerSide(proposal, reading)
  const [signature, setSignature] = useState('')
  useEffect(() => { setSignature('') }, [detail?.id])
  useEffect(() => { if (decision !== true) setSignature('') }, [decision])
  const guidanceStep = detail?.taskDefinitionKey === 'confirmGuidance'
  const reportStepKey = detail ? REPORT_REVIEW_STEPS[detail.taskDefinitionKey] : undefined
  const reviewInReader = detail?.kind === 'REVIEW' && !!detail.thesisId && ['reviewProposal', 'advisorSignature', 'facultyFinalApproval'].includes(detail.taskDefinitionKey)
  const proposalSubmit = detail?.kind === 'SUBMIT' && ['submitProposal', 'reviseProposal', 'submitSignedProposal'].includes(detail.taskDefinitionKey)
  const [submittedDocuments, setSubmittedDocuments] = useState<Submission[]>([])
  const [guidanceHistory, setGuidanceHistory] = useState<{ thesis: Thesis; feedback: Feedback[]; members: ThesisMember[]; steps: WorkflowStep[] } | null>(null)
  useEffect(() => {
    setGuidanceHistory(null)
    const thesisId = detail?.thesisId
    if (!guidanceStep || !thesisId) return
    let active = true
    void Promise.all([workflowService.theses.get(thesisId), workflowService.theses.feedback(thesisId), workflowService.theses.members(thesisId)])
      .then(async ([thesis, feedback, members]) => { const steps = await workflowService.core.roundSteps(thesis.phaseId).catch(() => [] as WorkflowStep[]); if (active) setGuidanceHistory({ thesis, feedback, members, steps }) })
      .catch(() => undefined)
    return () => { active = false }
  }, [detail?.thesisId, guidanceStep])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    setProposal(null); setVersions([]); setSignatures([]); setSubmittedDocuments([])
    const thesisId = detail?.thesisId
    if (!thesisId) return
    let active = true
    void workflowService.theses.submissions(thesisId).then(items => { if (active) setSubmittedDocuments(items) }).catch(e => { if (active) setError(errorText(e)) })
    workflowService.theses.get(thesisId).then(async t => { const [latest, history, lecturerSigns] = await Promise.all([loadLatestSubmission(t), loadProposalVersions(t), loadSignatures(t.id)]); if (active) { setSignatures(lecturerSigns); setProposal({ ...t, description: latest.content, explanation: latest.explanation }); setVersions(history) } }).catch(() => undefined)
    return () => { active = false }
  }, [detail?.thesisId, detail?.id])
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { const tasks = await workflowService.tasks.search({ assignee: applied.assignee || undefined, candidateGroup: applied.candidateGroup || undefined }); const byStep = stepKeys ? tasks.filter(t => stepKeys.includes(t.taskDefinitionKey)) : tasks; setItems(appliedKeyword ? byStep.filter(t => `${t.thesisTitle ?? ''} ${t.studentName ?? ''}`.toLowerCase().includes(appliedKeyword)) : byStep) }
    catch (err) { setError(errorText(err)) }
    finally { setLoading(false) }
  }, [applied.assignee, applied.candidateGroup, appliedKeyword, currentUser.permissions, stepKeys])
  useEffect(() => { void load() }, [load])
  const claim = async () => {
    if (!selected) return
    try { const item = await workflowService.tasks.claim(selected.id, userId); setSelected(item); setDetail(item); message.success('Đã nhận tác vụ'); await load() }
    catch (err) { message.error(errorText(err)) }
  }
  const complete = async (forced?: boolean) => {
    if (!selected) return
    const decision = forced ?? decisionState
    const decisionKey = selected.kind ? null : selected.taskDefinitionKey === 'facultyReviewProposal' ? 'proposalApproved' : selected.taskDefinitionKey === 'plagiarismCheck' ? 'plagiarismPassed' : null
    if ((decisionKey || selected.kind === 'REVIEW') && decision === undefined) { message.error('Vui lòng chọn kết quả đánh giá.'); return }
    const needsSignature = (selected.taskDefinitionKey === 'advisorSignature' || reviewNeedsSignature(selected)) && decision === true
    if (needsSignature && !signature) { message.error('Vui lòng ký xác nhận trước khi hoàn thành.'); return }
    if (selected.kind === 'SUBMIT' && !pdf) { message.error('Vui lòng đính kèm file PDF báo cáo.'); return }
    const values: Record<string, unknown> = selected.taskDefinitionKey === 'scheduleDefense'
      ? { defenseAt, room: defenseRoom.trim(), councilName: councilName.trim(), notes: feedback.trim() }
      : selected.kind === 'REVIEW' ? { approved: decision, comment: feedback.trim(), ...(needsSignature ? { signature } : {}) } : selected.kind === 'SUBMIT' ? { content: feedback.trim() || `Đã nộp file đính kèm: ${pdf?.name ?? ''}` } : decisionKey ? { [decisionKey]: decision, feedback: feedback.trim() } : {}
    try {
      if (selected.kind === 'SUBMIT' && pdf) { if (!selected.thesisId) throw new Error('Không xác định được đề tài'); values.attachmentUrl = (await workflowService.theses.uploadAttachment(selected.thesisId, pdf)).url }
      if (!selected.canComplete && selected.kind === 'SUBMIT' && selected.canClaim) await workflowService.tasks.claim(selected.id, userId)
      await workflowService.tasks.complete(selected.id, values); if (selected.thesisId && ['submitProposal', 'reviseProposal', 'submitSignedProposal', 'advisorSignature'].includes(selected.taskDefinitionKey)) warmProposalPdf(selected.thesisId); setPdf(null); message.success('Đã hoàn thành tác vụ'); setSelected(null); setDetail(null); await load() }
    catch (err) { message.error(errorText(err)) }
  }
  return <><ManagementWorkspace title={title} breadcrumb={['Đồ án tốt nghiệp', title]} loading={loading} selectionLabel={selected?.name} filters={<FilterField label="Tên đồ án" htmlFor="task-keyword"><Input id="task-keyword" allowClear value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Nhập tên đồ án hoặc sinh viên" /></FilterField>} onSearch={() => setAppliedKeyword(keyword.trim().toLowerCase())} onReset={() => { setKeyword(''); setAppliedKeyword('') }} actions={[{ key: 'refresh', content: <Button icon={<ReloadOutlined />} onClick={() => void load()}>Làm mới</Button> }, { key: 'claim', content: <Button action="assign" disabled={!selected?.canClaim || !can(taskPermissions.update)} onClick={() => void claim()}>Nhận tác vụ</Button> }, { key: 'complete', content: <Button action="confirm" type="primary" disabled={!(selected?.canComplete || (selected?.kind === 'SUBMIT' && selected.canClaim)) || !can(taskPermissions.update) || (selected.kind === 'REVIEW' && !can(taskPermissions.approve))} onClick={() => { setDecision(undefined); setFeedback(''); setPdf(null); setDetail(selected) }}>{selected?.taskDefinitionKey === 'plagiarismCheck' ? 'Nhập kết quả' : 'Hoàn thành'}</Button> }]}>
    {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
    {(() => { const pending = <SimpleDataTable<Task> rowKey="id" dataSource={items} {...singleRowSelection<Task>({ selectedKey: selected?.id, label: item => `Chọn tác vụ ${item.name}`, onSelect: setSelected })} columns={[{ title: 'Đề tài', dataIndex: 'thesisTitle', render: (value?: string) => value || '—' }, { title: 'Sinh viên', dataIndex: 'studentName', render: (value?: string) => value || '—' }, { title: 'Việc cần làm', dataIndex: 'name', render: (value: string, item) => <Button action="view" type="link" onClick={async () => { try { const task = await workflowService.tasks.get(item.id); setSelected(task); setDetail(task) } catch (err) { message.error(errorText(err)) } }}>{value}</Button> }, { title: 'Người xử lý', dataIndex: 'assigneeName', render: (_: unknown, row: Task) => row.assigneeName ? `${row.assigneeName}${row.assignee === userId ? ' (Bạn)' : ''}` : 'Chưa có người nhận' }, { title: 'Trạng thái', key: 'status', render: () => <Tag color="gold">Chưa xử lý</Tag> }, { title: 'Hạn xử lý', dataIndex: 'dueDate', render: value => <DeadlineIndicator value={value} /> }]} />; return stepKeys ? <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><Tabs activeKey={tab} onChange={key => setTab(key as 'pending' | 'done')} style={{ flex: 'none' }} items={[{ key: 'pending', label: `Chưa xử lý (${items.length})` }, { key: 'done', label: 'Đã xử lý' }]} /><div style={{ flex: 1, minHeight: 320, display: 'flex', flexDirection: 'column' }}>{tab === 'pending' ? pending : <ReviewedProposals stepKeys={stepKeys} />}</div></div> : pending })()}
  </ManagementWorkspace><ReportReviewModal onResultSaved={() => { setSelected(null); setDetail(null); void load() }} task={reportStepKey ? detail : null} stepKey={reportStepKey ?? ''} decision={decision} onDecision={setDecision} comment={feedback} onComment={setFeedback} onClose={() => setDetail(null)} onClaim={() => void claim()} onComplete={() => void complete()} canClaim={!!detail?.canClaim && can(taskPermissions.update)} completeDisabled={!detail?.canComplete || !can(taskPermissions.update) || !can(taskPermissions.approve)} signature={signature} onSignature={setSignature} /><Modal title={detail?.name || 'Tác vụ'} width={760} open={!!detail && !reportStepKey} onCancel={() => setDetail(null)} footer={proposalSubmit ? <Button onClick={() => setDetail(null)}>Đóng</Button> : guidanceStep ? <Space><Button onClick={() => setDetail(null)}>Hủy</Button><Button danger disabled={!detail?.canComplete || !can(taskPermissions.update) || !can(taskPermissions.approve)} onClick={() => void complete(false)}>Từ chối</Button><Button type="primary" disabled={!detail?.canComplete || !can(taskPermissions.update) || !can(taskPermissions.approve)} onClick={() => void complete(true)}>Xác nhận</Button></Space> : reviewInReader ? <Space><Button onClick={() => setDetail(null)}>Đóng</Button>{detail?.canClaim && can(taskPermissions.update) && <Button onClick={() => void claim()}>Nhận tác vụ</Button>}<Button type="primary" disabled={!proposal} onClick={() => setReading(true)}>Đọc đề cương & đánh giá</Button></Space> : undefined} onOk={() => reviewInReader ? setReading(true) : void complete()} okText={reviewInReader ? 'Đọc đề cương & đánh giá' : 'Hoàn thành'} okButtonProps={{ disabled: reviewInReader ? !proposal : !(detail?.canComplete || (detail?.kind === 'SUBMIT' && detail.canClaim)) || !can(taskPermissions.update) || (detail.kind === 'REVIEW' && !can(taskPermissions.approve)) }}><Descriptions column={1} items={detail ? [{ key: 'thesis', label: 'Đề tài', children: detail.thesisTitle || '—' }, { key: 'student', label: 'Sinh viên', children: detail.studentName || '—' }, { key: 'step', label: 'Việc cần làm', children: detail.name }, { key: 'assignee', label: 'Người xử lý', children: detail.assigneeName || 'Chưa có người nhận' }, { key: 'due', label: 'Hạn xử lý', children: dateText(detail.dueDate) }] : []} />{detail?.taskDefinitionKey === 'scheduleDefense' && <><label htmlFor="defense-at">Thời gian bảo vệ</label><DatePicker id="defense-at" showTime style={{ width: '100%', marginBottom: 12 }} onChange={value => setDefenseAt(value?.toISOString())} /><label htmlFor="defense-room">Phòng</label><Input id="defense-room" value={defenseRoom} onChange={e => setDefenseRoom(e.target.value)} /><label htmlFor="defense-council">Tên Hội đồng</label><Input id="defense-council" value={councilName} onChange={e => setCouncilName(e.target.value)} /><label htmlFor="defense-notes">Ghi chú</label><Input.TextArea id="defense-notes" value={feedback} onChange={e => setFeedback(e.target.value)} /></>}{proposal && !reviewInReader && detail?.kind !== 'SUBMIT' && <Button type="primary" ghost icon={<FileTextOutlined />} style={{ margin: '12px 0 16px' }} onClick={() => setReading(true)}>Đọc toàn bộ đề cương</Button>}{guidanceStep && <><div style={{ fontWeight: 600, margin: '16px 0 8px' }}>Lịch sử hoạt động</div>{guidanceHistory ? <div style={{ maxHeight: 320, overflow: 'auto', padding: '8px 4px' }}><ActivityTimeline submissions={submittedDocuments} feedback={guidanceHistory.feedback} actors={{ viewerId: userId, leaderId: guidanceHistory.thesis.student?.id, lecturerId: guidanceHistory.thesis.lecturer?.id, memberIds: guidanceHistory.members.map(member => member.userId), stepRoles: Object.fromEntries(guidanceHistory.steps.map(step => [step.step_key, step.assignee_role])) }} /></div> : <Skeleton active paragraph={{ rows: 3 }} />}</>}{detail && !reviewInReader && !guidanceStep && (detail.kind === 'REVIEW' || ['facultyReviewProposal', 'plagiarismCheck'].includes(detail.taskDefinitionKey)) && <><label htmlFor="task-decision">Kết quả đánh giá</label><Select id="task-decision" style={{ display: 'block', margin: '8px 0 16px', width: '100%' }} value={decision} placeholder="Chọn kết quả" onChange={setDecision} options={[{ value: true, label: passLabel(detail?.taskDefinitionKey) }, { value: false, label: 'Cần chỉnh sửa' }]} /></>}{detail?.lockedBy && <Alert type="warning" showIcon style={{ margin: '12px 0' }} title={`Bạn đang bị khóa nộp bởi ${detail.lockedBy}. Bạn vẫn xem được hồ sơ nhưng không thể nộp.`} />}{detail && !reviewInReader && !guidanceStep && detail.taskDefinitionKey !== 'scheduleDefense' && !proposalSubmit && (detail.kind === 'SUBMIT' || detail.kind === 'REVIEW' || ['facultyReviewProposal', 'plagiarismCheck'].includes(detail.taskDefinitionKey)) && <>{detail.kind !== 'SUBMIT' && <label htmlFor="task-feedback">Nhận xét</label>}{detail.kind === 'SUBMIT' ? <><div style={{ margin: '8px 0 16px' }}><div style={{ marginBottom: 6 }}>File PDF báo cáo <span style={{ color: '#ff4d4f' }}>*</span></div>{pdf ? <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '1px solid #d9d9d9', borderRadius: 8 }}><FileTextOutlined style={{ fontSize: 22, color: '#d4380d' }} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pdf.name}</div><small style={{ color: '#8a94a6' }}>{(pdf.size / 1024 / 1024).toFixed(2)} MB</small></div><Upload accept=".pdf,application/pdf" maxCount={1} showUploadList={false} beforeUpload={file => { if (file.size > 20 * 1024 * 1024) message.error('File tối đa 20MB'); else setPdf(file); return false }}><Button size="small">Đổi file</Button></Upload><Button size="small" danger onClick={() => setPdf(null)}>Xóa</Button></div> : <Upload.Dragger accept=".pdf,application/pdf" maxCount={1} multiple={false} showUploadList={false} beforeUpload={file => { if (file.size > 20 * 1024 * 1024) message.error('File tối đa 20MB'); else setPdf(file); return false }}><p className="ant-upload-drag-icon"><UploadOutlined /></p><p className="ant-upload-text">Kéo thả file PDF vào đây hoặc bấm để chọn</p><p className="ant-upload-hint">Chỉ nhận 1 file PDF, tối đa 20MB</p></Upload.Dragger>}</div><div><label htmlFor="task-feedback" style={{ display: 'block', marginBottom: 6 }}>Ghi chú gửi giảng viên <span style={{ color: '#8a94a6' }}>(không bắt buộc)</span></label><Input.TextArea id="task-feedback" rows={3} maxLength={2000} showCount value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Tóm tắt nội dung đã làm, những điểm cần giảng viên lưu ý..." /></div></> : <RichTextEditor value={feedback} onChange={setFeedback} placeholder="Nhận xét theo từng ý, có thể dùng danh sách và bảng..." />}</>}{proposalSubmit && proposal && <ProposalWorkspace key={detail?.id} thesis={{ ...proposal, currentStatus: detail!.taskDefinitionKey }} userId={userId} onChanged={() => { setDetail(null); setSelected(null); void load() }} />}{detail?.kind === 'REVIEW' && !reviewInReader && !guidanceStep && <Card title="Nội dung đã nộp" style={{ marginTop: 16 }}>{submittedDocuments.length === 0 ? <Alert type="info" title="Chưa có nội dung nộp trong hồ sơ" /> : [...submittedDocuments].reverse().map(document => <Card key={document.id} size="small" title={`${document.step_name || document.step_key} · ${dateText(document.submitted_at)}`}><RichTextView html={document.content} /></Card>)}</Card>}</Modal><ProposalReader open={reading} onClose={() => setReading(false)} hideExplanation={taskSide.hideExplanation} sideInfo={taskSide.sideInfo} title={`Đề cương: ${detail?.thesisTitle || proposal?.title || ''}`} subtitle={detail ? `Sinh viên: ${detail.studentName || '—'} · Bước: ${detail.name}` : undefined} html={proposal?.description} explanation={proposal?.explanation} versions={versions} signatures={signatures} onExport={(kind, format, version) => exportThesisDocument(detail?.thesisId ?? '', kind, format, version?.id)} onPreview={version => previewThesisDocument(detail?.thesisId ?? '', version?.id)} aside={detail && detail.kind === 'REVIEW' && !guidanceStep ? <><label htmlFor="reader-decision">Kết quả đánh giá</label><Select id="reader-decision" value={decision} placeholder="Chọn kết quả" onChange={setDecision} options={[{ value: true, label: passLabel(detail?.taskDefinitionKey) }, { value: false, label: 'Cần chỉnh sửa' }]} /><label>Nhận xét</label><RichTextEditor value={feedback} onChange={setFeedback} placeholder="Nhận xét theo từng ý, có thể dùng danh sách và bảng..." />{detail.taskDefinitionKey === 'advisorSignature' && decision === true && <><label>Chữ ký xác nhận của giảng viên <span style={{ color: '#ff4d4f' }}>*</span></label><SignaturePad value={signature} onChange={setSignature} /></>}<Button type="primary" disabled={!detail.canComplete || !can(taskPermissions.update) || !can(taskPermissions.approve)} onClick={() => { setReading(false); void complete() }}>Hoàn thành</Button>{detail.canClaim && can(taskPermissions.update) && <Button onClick={() => void claim()}>Nhận tác vụ để hoàn thành</Button>}{!detail.canClaim && !detail.canComplete && detail.assigneeName && <small style={{ color: '#8a94a6' }}>Tác vụ đã được {detail.assigneeName} nhận.</small>}</> : undefined} /></>
}

type DepartmentForm = { deptCode: string; deptName: string }
export function DepartmentView() {
  const can = usePermissions()
  const { message } = App.useApp()
  const formId = useId()
  const [form] = Form.useForm<DepartmentForm>()
  const [query, setQuery] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page<Department>>(emptyPage())
  const [selected, setSelected] = useState<Department | null>(null)
  const [editing, setEditing] = useState<Department | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => { setLoading(true); setError(''); try { setData(await workflowService.departments.search({ keyword: applied || undefined, page, size: 10 })) } catch (err) { setError(errorText(err)) } finally { setLoading(false) } }, [applied, page])
  useEffect(() => { void load() }, [load])
  const openEditor = (item: Department | null) => { setEditing(item); form.setFieldsValue({ deptCode: item?.deptCode || '', deptName: item?.deptName || '' }); setOpen(true) }
  const save = async (values: DepartmentForm) => { try { await (editing ? workflowService.departments.update(editing.id, values) : workflowService.departments.create(values)); setOpen(false); message.success('Đã lưu khoa/bộ môn'); await load() } catch (err) { message.error(errorText(err)) } }
  const remove = async () => { if (!selected) return; try { await workflowService.departments.remove(selected.id); setSelected(null); message.success('Đã xóa khoa/bộ môn'); await load() } catch (err) { message.error(errorText(err)) } }
  return <><ManagementWorkspace title="Khoa / Bộ môn" breadcrumb={['Danh mục hệ thống', 'Khoa / Bộ môn']} loading={loading} selectionLabel={selected?.deptName} filters={<FilterField label="Tìm kiếm" htmlFor="dept-query"><Input id="dept-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Mã hoặc tên" /></FilterField>} onSearch={() => { setPage(1); setApplied(query.trim()) }} onReset={() => { setPage(1); setQuery(''); setApplied('') }} actions={[{ key: 'add', content: <Button type="primary" icon={<PlusOutlined />} permission={departmentPermissions.create} onClick={() => openEditor(null)}>Thêm</Button> }, { key: 'edit', content: <Button permission={departmentPermissions.update} icon={<EditOutlined />} disabled={!selected} onClick={async () => { if (selected) { try { openEditor(await workflowService.departments.get(selected.id)) } catch (err) { message.error(errorText(err)) } } }}>Sửa</Button> }, { key: 'delete', content: <Popconfirm destructive disabled={!can(departmentPermissions.delete)} title="Xóa khoa/bộ môn?" onConfirm={remove}><Button permission={departmentPermissions.delete} danger icon={<DeleteOutlined />} disabled={!selected}>Xóa</Button></Popconfirm> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<Department> rowKey="id" dataSource={data.content} remotePagination totalCount={data.totalElements} {...singleRowSelection<Department>({ selectedKey: selected?.id, label: item => `Chọn khoa ${item.deptName}`, onSelect: setSelected })} pagination={{ current: data.page, pageSize: data.size, total: data.totalElements, showSizeChanger: false, onChange: setPage }} columns={[{ title: 'Mã khoa', dataIndex: 'deptCode' }, { title: 'Tên khoa / bộ môn', dataIndex: 'deptName', render: (value: string) => <EntityCell name={value} /> }]} /></ManagementWorkspace><FormDrawer saveDisabled={!can(editing ? departmentPermissions.update : departmentPermissions.create)} open={open} title={editing ? 'Sửa khoa/bộ môn' : 'Thêm khoa/bộ môn'} formId={formId} onCancel={() => setOpen(false)}><Form id={formId} form={form} layout="vertical" onFinish={save}><Form.Item name="deptCode" label="Mã khoa" rules={[{ required: true, whitespace: true }]}><Input maxLength={50} /></Form.Item><Form.Item name="deptName" label="Tên khoa / bộ môn" rules={[{ required: true, whitespace: true }]}><Input maxLength={100} /></Form.Item></Form></FormDrawer></>
}

type AuditForm = { processInstanceId: string; actorId: string; actionName: string; stepName: string; payload?: string }
export function AuditLogView({ currentUser }: { currentUser: User }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const formId = useId()
  const [form] = Form.useForm<AuditForm>()
  const [processId, setProcessId] = useState('')
  const [action, setAction] = useState('')
  const [applied, setApplied] = useState({ processInstanceId: '', actionName: '' })
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page<AuditLog>>(emptyPage())
  const [selected, setSelected] = useState<AuditLog | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => { setLoading(true); setError(''); try { setData(await workflowService.auditLogs.search({ processInstanceId: applied.processInstanceId || undefined, actionName: applied.actionName || undefined, page, size: 10 })) } catch (err) { setError(errorText(err)) } finally { setLoading(false) } }, [applied, page])
  useEffect(() => { void load() }, [load])
  const save = async (values: AuditForm) => {
    if (values.payload) {
      try { JSON.parse(values.payload) }
      catch { message.error('Dữ liệu bổ sung phải đúng định dạng JSON.'); return }
    }
    try { await workflowService.auditLogs.create(values); setOpen(false); message.success('Đã ghi nhật ký'); await load() }
    catch (err) { message.error(errorText(err)) }
  }
  return <><ManagementWorkspace title="Nhật ký thao tác" breadcrumb={['Cài đặt hệ thống', 'Nhật ký thao tác']} loading={loading} filters={<><FilterField label="Mã quy trình" htmlFor="audit-process"><Input id="audit-process" value={processId} onChange={e => setProcessId(e.target.value)} /></FilterField><FilterField label="Thao tác" htmlFor="audit-action"><Input id="audit-action" value={action} onChange={e => setAction(e.target.value)} /></FilterField></>} onSearch={() => { setPage(1); setApplied({ processInstanceId: processId, actionName: action }) }} onReset={() => { setPage(1); setProcessId(''); setAction(''); setApplied({ processInstanceId: '', actionName: '' }) }} actions={[{ key: 'add', content: <Button permission={auditPermissions.create} icon={<PlusOutlined />} onClick={() => { form.setFieldsValue({ actorId: String(currentUser.id) }); setOpen(true) }}>Ghi nhật ký thủ công</Button> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<AuditLog> rowKey="id" dataSource={data.content} remotePagination totalCount={data.totalElements} pagination={{ current: data.page, pageSize: data.size, total: data.totalElements, showSizeChanger: false, onChange: setPage }} columns={[{ title: 'Thời gian', dataIndex: 'executionTime', render: dateText }, { title: 'Người thao tác', render: (_, item) => item.actor?.fullName || '—' }, { title: 'Thao tác', dataIndex: 'actionName' }, { title: 'Bước', dataIndex: 'stepName' }, { title: 'Chi tiết', render: (_, item) => <Button action="view" type="link" onClick={async () => { try { setSelected(await workflowService.auditLogs.get(item.id)) } catch (err) { message.error(errorText(err)) } }}>Xem</Button> }]} /></ManagementWorkspace><Modal title="Chi tiết nhật ký" open={!!selected} onCancel={() => setSelected(null)} footer={<Button action="cancel" onClick={() => setSelected(null)}>Đóng</Button>}><Descriptions column={1} items={selected ? [{ key: 'process', label: 'Quy trình', children: selected.processInstanceId }, { key: 'actor', label: 'Người thao tác', children: selected.actor?.fullName || '—' }, { key: 'action', label: 'Thao tác', children: selected.actionName }, { key: 'step', label: 'Bước', children: selected.stepName }, { key: 'payload', label: 'Dữ liệu', children: <pre style={{ whiteSpace: 'pre-wrap' }}>{selected.payload || '—'}</pre> }] : []} /></Modal><FormDrawer saveDisabled={!can(auditPermissions.create)} open={open} formId={formId} title="Ghi nhật ký thủ công" onCancel={() => setOpen(false)}><Form id={formId} form={form} layout="vertical" onFinish={save}><Form.Item name="processInstanceId" label="Mã quy trình" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="actorId" label="Mã người thao tác" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="actionName" label="Tên thao tác" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="stepName" label="Bước" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="payload" label="Dữ liệu JSON"><Input.TextArea rows={4} /></Form.Item></Form></FormDrawer></>
}

