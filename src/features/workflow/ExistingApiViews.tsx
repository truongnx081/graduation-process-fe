import { departmentPermissions } from '@/features/workflow/Department.permissions'
import { taskPermissions } from '@/features/workflow/Task.permissions'
import { thesisPermissions } from '@/features/workflow/Thesis.permissions'
import { auditPermissions } from '@/features/workflow/AuditLog.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { ErrorState } from '@/components/ui'
import { useCallback, useEffect, useId, useState } from 'react'
import { Alert, App, Button, Card, DatePicker, Descriptions, Form, Input, Modal, Popconfirm, Select, Tabs, Tag, Timeline } from '@/components/ui'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { EntityCell, FilterField, FormModal, ManagementWorkspace, SimpleDataTable, singleRowSelection } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Activity, type AuditLog, type DefenseSchedule, type Department, type Feedback, type Page, type Submission, type Task, type Thesis, type ThesisMember, type Round, type WorkflowStep } from '@/services/api/workflowService'
import { RegistrationOverview, isPendingGuidance, thesisStatusColor, thesisStatusLabel } from './RegistrationOverview'
import type { User } from '@/features/auth/types'

const errorText = (error: unknown) => friendlyError(error, 'Không thực hiện được yêu cầu. Vui lòng thử lại.')
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'
const emptyPage = <T,>(): Page<T> => ({ content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 })

type ThesisForm = { title: string; description: string; lecturerId: string }

export function ThesisView({ currentUser, title = 'Đề tài', pendingOnly = false }: { currentUser: User; title?: string; pendingOnly?: boolean }) {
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
  const [tasks, setTasks] = useState<Task[]>([])
  const [history, setHistory] = useState<Activity[]>([])
  const [members, setMembers] = useState<ThesisMember[]>([])
  const [logs, setLogs] = useState<Page<AuditLog>>(emptyPage())
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [feedbackItems, setFeedbackItems] = useState<Feedback[]>([])
  const [defenseSchedule, setDefenseSchedule] = useState<DefenseSchedule[]>([])
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Thesis | null>(null)
  const [loading, setLoading] = useState(false)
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
      setData(await workflowService.theses.search({ keyword: applied || undefined, page, size: 10, status: pendingOnly ? 'confirmGuidance' : undefined, ...scope }))
    } catch (err) { setError(errorText(err)) }
    finally { setLoading(false) }
  }, [applied, page, currentUser.userType, userId, pendingOnly])
  useEffect(() => { void load() }, [load])

  const loadDetail = async (id: string) => {
    setGuidanceComment('')
    setLoading(true)
    setError('')
    try {
      const [item, taskItems, activityItems, memberItems, auditItems, submissionItems, reviews, currentRounds, schedule] = await Promise.all([
        workflowService.theses.get(id), workflowService.theses.tasks(id), workflowService.theses.history(id),
        workflowService.theses.members(id), workflowService.theses.auditLogs(id), workflowService.theses.submissions(id), workflowService.theses.feedback(id),
        workflowService.core.rounds(), workflowService.theses.defenseSchedule(id),
      ])
      setSelected(item); setDetail(item); setTasks(taskItems); setHistory(activityItems); setMembers(memberItems); setLogs(auditItems); setSubmissions(submissionItems); setFeedbackItems(reviews)
      setRounds(currentRounds)
      setDefenseSchedule(schedule)
      setWorkflowSteps(await workflowService.core.roundSteps(item.phaseId))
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
  const openEditor = (item: Thesis | null) => {
    setEditing(item)
    form.setFieldsValue(item ? { title: item.title, description: item.description, lecturerId: item.lecturer?.id || '' } : { title: '', description: '', lecturerId: '' })
    setEditorOpen(true)
  }
  const save = async (values: ThesisForm) => {
    setSaving(true)
    try {
      if (!editing) return
      const result = await workflowService.theses.update(editing.id, { title: values.title, description: values.description, lecturerId: values.lecturerId })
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
    {!detail && <ManagementWorkspace title={title} breadcrumb={['Đồ án tốt nghiệp', title]} loading={loading} selectionLabel={selected?.title} filters={<FilterField label="Tìm đề tài" htmlFor="thesis-query"><Input id="thesis-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tên hoặc mô tả đề tài" allowClear /></FilterField>} onSearch={() => { setPage(1); setApplied(query.trim()) }} onReset={() => { setPage(1); setQuery(''); setApplied('') }} actions={[
      ...(currentUser.userType === 'STUDENT' ? [{ key: 'add', content: <Button permission={thesisPermissions.create} type="primary" icon={<PlusOutlined />} onClick={() => { window.history.pushState({}, '', '/student/proposal'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Đăng ký đề tài</Button> }] : []),
      { key: 'edit', content: <Button icon={<EditOutlined />} disabled={!selected || !canChange} onClick={() => selected && openEditor(selected)}>Chỉnh sửa</Button> },
      { key: 'delete', content: <Popconfirm disabled={!can(thesisPermissions.delete)} title="Xóa đề tài này?" description="Quy trình đang chạy cũng sẽ dừng." onConfirm={remove} okText="Xóa" cancelText="Hủy"><Button danger icon={<DeleteOutlined />} disabled={!selected || !can(thesisPermissions.delete) || saving}>Xóa</Button></Popconfirm> },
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
      { key: 'back', content: <Button action="back" onClick={() => setDetail(null)}>Quay lại danh sách</Button> },
      { key: 'refresh', content: <Button action="refresh" onClick={() => void loadDetail(detail.id)}>Cập nhật trạng thái</Button> },
    ]}>
      {error && <ErrorState message={error} />}
      <RegistrationOverview thesis={detail} roundName={rounds.find(r => r.id === detail.phaseId)?.name} roundActive={rounds.find(r => r.id === detail.phaseId)?.active} members={members} decisions={feedbackItems.filter(f => f.step_key === 'confirmGuidance')} steps={workflowSteps} />
      {isPendingGuidance(detail) && currentUser.userType === 'LECTURER' && detail.lecturer?.id === userId && <Card size="small" title="Xác nhận nhận hướng dẫn">
        <p>Kiểm tra thông tin đề tài và nhóm sinh viên trước khi xác nhận. Đồng ý sẽ mở quy trình thực hiện đồ án cho nhóm.</p>
        <Input.TextArea aria-label="Nhận xét hoặc lý do từ chối" rows={3} maxLength={2000} showCount value={guidanceComment} onChange={e => setGuidanceComment(e.target.value)} placeholder="Nhận xét (bắt buộc khi từ chối)" />
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <Popconfirm disabled={!can(taskPermissions.approve) || !can(taskPermissions.update)} title="Đồng ý nhận hướng dẫn nhóm này?" onConfirm={() => void confirmGuidance(true)}><Button permission={taskPermissions.approve} action="confirm" type="primary" loading={saving} disabled={loading || saving || !can(taskPermissions.update)}>Đồng ý hướng dẫn</Button></Popconfirm>
          <Popconfirm disabled={!can(taskPermissions.approve) || !can(taskPermissions.update)} title="Từ chối nhận hướng dẫn?" onConfirm={() => void confirmGuidance(false)}><Button permission={taskPermissions.approve} action="cancel" danger loading={saving} disabled={loading || saving || !can(taskPermissions.update) || !guidanceComment.trim()}>Từ chối</Button></Popconfirm>
        </div>
      </Card>}
      {detail.processInstanceId && <>
      <Tabs items={[
        { key: 'submissions', label: `Lần nộp (${submissions.length})`, children: <div style={{ height: 300 }}><SimpleDataTable<Submission> rowKey="id" dataSource={submissions} columns={[{ title: 'Bước', dataIndex: 'step_name', render: (_, row) => row.step_name || 'Bước không còn trong quy trình' }, { title: 'Nội dung', dataIndex: 'content' }, { title: 'Người nộp', dataIndex: 'submitted_by' }, { title: 'Thời gian', dataIndex: 'submitted_at', render: dateText }]} /></div> },
        { key: 'feedback', label: `Phản hồi (${feedbackItems.length})`, children: <div style={{ height: 300 }}><SimpleDataTable<Feedback> rowKey="id" dataSource={feedbackItems} columns={[{ title: 'Bước', dataIndex: 'step_name', render: (_, row) => row.step_name || 'Bước không còn trong quy trình' }, { title: 'Kết quả', dataIndex: 'approved', render: (v: boolean) => v ? 'Đạt' : 'Cần sửa' }, { title: 'Nhận xét', dataIndex: 'comment' }, { title: 'Người duyệt', dataIndex: 'reviewer' }, { title: 'Thời gian', dataIndex: 'reviewed_at', render: dateText }]} /></div> },
        { key: 'tasks', label: `Tác vụ (${tasks.length})`, children: <div style={{ height: 300 }}><SimpleDataTable<Task> rowKey="id" dataSource={tasks} columns={[{ title: 'Việc cần làm', dataIndex: 'name' }, { title: 'Người xử lý', dataIndex: 'assigneeName', render: (_, row) => row.assigneeName || 'Chưa có người nhận' }, { title: 'Hạn xử lý', dataIndex: 'dueDate', render: dateText }, { title: 'Ngày tạo', dataIndex: 'createTime', render: dateText }]} /></div> },
        { key: 'history', label: 'Lịch sử quy trình', children: <Timeline items={history.map(item => ({ children: <><strong>{item.activityName || item.activityId}</strong><div>{dateText(item.startTime)} → {dateText(item.endTime)}</div></> }))} /> },
        { key: 'defense', label: 'Lịch bảo vệ', children: defenseSchedule.length ? <Descriptions column={1} items={[{ key: 'at', label: 'Thời gian', children: dateText(defenseSchedule[0].defense_at) }, { key: 'room', label: 'Phòng', children: defenseSchedule[0].room }, { key: 'council', label: 'Hội đồng', children: defenseSchedule[0].council_name }, { key: 'notes', label: 'Ghi chú', children: defenseSchedule[0].notes || '—' }]} /> : <Alert type="info" showIcon title="Chưa công bố lịch bảo vệ" /> },
        { key: 'members', label: `Thành viên (${members.length})`, children: <div style={{ height: 300 }}><SimpleDataTable<ThesisMember> rowKey="userId" dataSource={members} columns={[{ title: 'Sinh viên trong nhóm', render: (_, item) => item.user?.fullName || item.userId }]} /></div> },
        { key: 'audit', label: 'Nhật ký', children: <div style={{ height: 300 }}><SimpleDataTable<AuditLog> rowKey="id" dataSource={logs.content} remotePagination totalCount={logs.totalElements} pagination={{ current: logs.page, pageSize: logs.size, total: logs.totalElements, onChange: async p => setLogs(await workflowService.theses.auditLogs(detail.id, p)) }} columns={[{ title: 'Thời gian', dataIndex: 'executionTime', render: dateText }, { title: 'Thao tác', dataIndex: 'actionName' }, { title: 'Bước', dataIndex: 'stepName' }]} /></div> },
      ]} /></>}
    </ManagementWorkspace>}
    <FormModal saveDisabled={!can(thesisPermissions.update)} open={editorOpen} formId={formId} title={editing ? 'Chỉnh sửa đề tài' : 'Tạo đề tài'} saving={saving} onCancel={() => setEditorOpen(false)}>
      <Form id={formId} form={form} layout="vertical" onFinish={save}>
        <Form.Item name="title" label="Tên đề tài" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="description" label="Mô tả"><Input.TextArea rows={4} /></Form.Item>
        <Form.Item name="lecturerId" label="Giảng viên hướng dẫn"><Select showSearch optionFilterProp="label" options={lecturerOptions.map(item => ({ value: item.id, label: `${item.full_name} — ${item.email}` }))} /></Form.Item>
        <Form.Item label="Đợt ĐATN"><Input value={rounds.find(item => item.id === editing?.phaseId)?.name || '—'} disabled /></Form.Item>
      </Form>
    </FormModal>
  </>
}

export function TaskView({ currentUser }: { currentUser: User }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const userId = String(currentUser.id)
  const defaultFilter = currentUser.roles?.includes('FACULTY_STAFF') ? { assignee: '', candidateGroup: 'FACULTY_STAFF' } : currentUser.roles?.includes('COMMITTEE') ? { assignee: '', candidateGroup: 'COMMITTEE' } : currentUser.userType === 'ADMIN' || currentUser.userType === 'STUDENT' ? { assignee: '', candidateGroup: '' } : { assignee: userId, candidateGroup: '' }
  const [assignee, setAssignee] = useState(defaultFilter.assignee)
  const [group, setGroup] = useState(defaultFilter.candidateGroup)
  const [applied, setApplied] = useState(defaultFilter)
  const [items, setItems] = useState<Task[]>([])
  const [selected, setSelected] = useState<Task | null>(null)
  const [detail, setDetail] = useState<Task | null>(null)
  const [decision, setDecision] = useState<boolean | undefined>(undefined)
  const [feedback, setFeedback] = useState('')
  const [defenseAt, setDefenseAt] = useState<string>()
  const [defenseRoom, setDefenseRoom] = useState('')
  const [councilName, setCouncilName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setItems(await workflowService.tasks.search({ assignee: applied.assignee || undefined, candidateGroup: applied.candidateGroup || undefined })) }
    catch (err) { setError(errorText(err)) }
    finally { setLoading(false) }
  }, [applied, currentUser.permissions])
  useEffect(() => { void load() }, [load])
  const claim = async () => {
    if (!selected) return
    try { const item = await workflowService.tasks.claim(selected.id, userId); setSelected(item); setDetail(item); message.success('Đã nhận tác vụ'); await load() }
    catch (err) { message.error(errorText(err)) }
  }
  const complete = async () => {
    if (!selected) return
    const decisionKey = selected.kind ? null : selected.taskDefinitionKey === 'facultyReviewProposal' ? 'proposalApproved' : selected.taskDefinitionKey === 'plagiarismCheck' ? 'plagiarismPassed' : null
    if ((decisionKey || selected.kind === 'REVIEW') && decision === undefined) { message.error('Vui lòng chọn kết quả đánh giá.'); return }
    if (selected.kind === 'SUBMIT' && !feedback.trim()) { message.error('Vui lòng nhập nội dung nộp.'); return }
    const values: Record<string, unknown> = selected.taskDefinitionKey === 'scheduleDefense'
      ? { defenseAt, room: defenseRoom.trim(), councilName: councilName.trim(), notes: feedback.trim() }
      : selected.kind === 'REVIEW' ? { approved: decision, comment: feedback.trim() } : selected.kind === 'SUBMIT' ? { content: feedback.trim() } : decisionKey ? { [decisionKey]: decision, feedback: feedback.trim() } : {}
    try { await workflowService.tasks.complete(selected.id, values); message.success('Đã hoàn thành tác vụ'); setSelected(null); setDetail(null); await load() }
    catch (err) { message.error(errorText(err)) }
  }
  return <><ManagementWorkspace title="Tác vụ quy trình" breadcrumb={['Đồ án tốt nghiệp', 'Tác vụ']} loading={loading} selectionLabel={selected?.name} filters={<><FilterField label="Người nhận" htmlFor="task-assignee"><Input id="task-assignee" value={assignee} onChange={e => setAssignee(e.target.value)} placeholder="Mã người dùng" /></FilterField><FilterField label="Nhóm xử lý" htmlFor="task-group"><Select id="task-group" value={group} onChange={setGroup} options={[{ value: '', label: 'Tất cả' }, { value: 'FACULTY_STAFF', label: 'Khoa' }, { value: 'COMMITTEE', label: 'Hội đồng' }]} /></FilterField></>} onSearch={() => setApplied({ assignee, candidateGroup: group })} onReset={() => { setAssignee(defaultFilter.assignee); setGroup(defaultFilter.candidateGroup); setApplied(defaultFilter) }} actions={[{ key: 'refresh', content: <Button icon={<ReloadOutlined />} onClick={() => void load()}>Làm mới</Button> }, { key: 'claim', content: <Button action="assign" disabled={!selected?.canClaim || !can(taskPermissions.update)} onClick={() => void claim()}>Nhận tác vụ</Button> }, { key: 'complete', content: <Button action="confirm" type="primary" disabled={!selected?.canComplete || !can(taskPermissions.update) || (selected.kind === 'REVIEW' && !can(taskPermissions.approve))} onClick={() => { setDecision(undefined); setFeedback(''); setDetail(selected) }}>Hoàn thành</Button> }]}>
    {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
    <SimpleDataTable<Task> rowKey="id" dataSource={items} {...singleRowSelection<Task>({ selectedKey: selected?.id, label: item => `Chọn tác vụ ${item.name}`, onSelect: setSelected })} columns={[{ title: 'Việc cần làm', dataIndex: 'name', render: (value: string, item) => <Button action="view" type="link" onClick={async () => { try { const task = await workflowService.tasks.get(item.id); setSelected(task); setDetail(task) } catch (err) { message.error(errorText(err)) } }}>{value}</Button> }, { title: 'Đề tài', dataIndex: 'thesisTitle' }, { title: 'Sinh viên', dataIndex: 'studentName' }, { title: 'Người xử lý', dataIndex: 'assigneeName', render: (_, row) => row.assigneeName || 'Chưa có người nhận' }, { title: 'Hạn xử lý', dataIndex: 'dueDate', render: dateText }]} />
  </ManagementWorkspace><Modal title={detail?.name || 'Tác vụ'} open={!!detail} onCancel={() => setDetail(null)} onOk={() => void complete()} okText="Hoàn thành" okButtonProps={{ disabled: !detail?.canComplete || !can(taskPermissions.update) || (detail.kind === 'REVIEW' && !can(taskPermissions.approve)) }}><Descriptions column={1} items={detail ? [{ key: 'thesis', label: 'Đề tài', children: detail.thesisTitle || '—' }, { key: 'student', label: 'Sinh viên', children: detail.studentName || '—' }, { key: 'step', label: 'Việc cần làm', children: detail.name }, { key: 'assignee', label: 'Người xử lý', children: detail.assigneeName || 'Chưa có người nhận' }, { key: 'due', label: 'Hạn xử lý', children: dateText(detail.dueDate) }] : []} />{detail?.taskDefinitionKey === 'scheduleDefense' && <><label htmlFor="defense-at">Thời gian bảo vệ</label><DatePicker id="defense-at" showTime style={{ width: '100%', marginBottom: 12 }} onChange={value => setDefenseAt(value?.toISOString())} /><label htmlFor="defense-room">Phòng</label><Input id="defense-room" value={defenseRoom} onChange={e => setDefenseRoom(e.target.value)} /><label htmlFor="defense-council">Tên Hội đồng</label><Input id="defense-council" value={councilName} onChange={e => setCouncilName(e.target.value)} /><label htmlFor="defense-notes">Ghi chú</label><Input.TextArea id="defense-notes" value={feedback} onChange={e => setFeedback(e.target.value)} /></>}{detail && (detail.kind === 'REVIEW' || ['facultyReviewProposal', 'plagiarismCheck'].includes(detail.taskDefinitionKey)) && <><label htmlFor="task-decision">Kết quả đánh giá</label><Select id="task-decision" style={{ display: 'block', margin: '8px 0 16px', width: '100%' }} value={decision} placeholder="Chọn kết quả" onChange={setDecision} options={[{ value: true, label: 'Đạt' }, { value: false, label: 'Cần chỉnh sửa' }]} /></>}{detail && (detail.kind === 'SUBMIT' || detail.kind === 'REVIEW' || ['facultyReviewProposal', 'plagiarismCheck'].includes(detail.taskDefinitionKey)) && <><label htmlFor="task-feedback">{detail.kind === 'SUBMIT' ? 'Nội dung / liên kết hồ sơ nộp' : 'Nhận xét'}</label><Input.TextArea id="task-feedback" rows={3} value={feedback} onChange={e => setFeedback(e.target.value)} /></>}</Modal></>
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
  return <><ManagementWorkspace title="Khoa / Bộ môn" breadcrumb={['Danh mục hệ thống', 'Khoa / Bộ môn']} loading={loading} selectionLabel={selected?.deptName} filters={<FilterField label="Tìm kiếm" htmlFor="dept-query"><Input id="dept-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Mã hoặc tên" /></FilterField>} onSearch={() => { setPage(1); setApplied(query.trim()) }} onReset={() => { setPage(1); setQuery(''); setApplied('') }} actions={[{ key: 'add', content: <Button type="primary" icon={<PlusOutlined />} permission={departmentPermissions.create} onClick={() => openEditor(null)}>Thêm</Button> }, { key: 'edit', content: <Button permission={departmentPermissions.update} icon={<EditOutlined />} disabled={!selected} onClick={async () => { if (selected) { try { openEditor(await workflowService.departments.get(selected.id)) } catch (err) { message.error(errorText(err)) } } }}>Sửa</Button> }, { key: 'delete', content: <Popconfirm disabled={!can(departmentPermissions.delete)} title="Xóa khoa/bộ môn?" onConfirm={remove}><Button permission={departmentPermissions.delete} danger icon={<DeleteOutlined />} disabled={!selected}>Xóa</Button></Popconfirm> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<Department> rowKey="id" dataSource={data.content} remotePagination totalCount={data.totalElements} {...singleRowSelection<Department>({ selectedKey: selected?.id, label: item => `Chọn khoa ${item.deptName}`, onSelect: setSelected })} pagination={{ current: data.page, pageSize: data.size, total: data.totalElements, showSizeChanger: false, onChange: setPage }} columns={[{ title: 'Mã khoa', dataIndex: 'deptCode' }, { title: 'Tên khoa / bộ môn', dataIndex: 'deptName', render: (value: string) => <EntityCell name={value} /> }]} /></ManagementWorkspace><FormModal saveDisabled={!can(editing ? departmentPermissions.update : departmentPermissions.create)} open={open} title={editing ? 'Sửa khoa/bộ môn' : 'Thêm khoa/bộ môn'} formId={formId} onCancel={() => setOpen(false)}><Form id={formId} form={form} layout="vertical" onFinish={save}><Form.Item name="deptCode" label="Mã khoa" rules={[{ required: true, whitespace: true }]}><Input maxLength={50} /></Form.Item><Form.Item name="deptName" label="Tên khoa / bộ môn" rules={[{ required: true, whitespace: true }]}><Input maxLength={100} /></Form.Item></Form></FormModal></>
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
  return <><ManagementWorkspace title="Nhật ký thao tác" breadcrumb={['Cài đặt hệ thống', 'Nhật ký thao tác']} loading={loading} filters={<><FilterField label="Mã quy trình" htmlFor="audit-process"><Input id="audit-process" value={processId} onChange={e => setProcessId(e.target.value)} /></FilterField><FilterField label="Thao tác" htmlFor="audit-action"><Input id="audit-action" value={action} onChange={e => setAction(e.target.value)} /></FilterField></>} onSearch={() => { setPage(1); setApplied({ processInstanceId: processId, actionName: action }) }} onReset={() => { setPage(1); setProcessId(''); setAction(''); setApplied({ processInstanceId: '', actionName: '' }) }} actions={[{ key: 'add', content: <Button permission={auditPermissions.create} icon={<PlusOutlined />} onClick={() => { form.setFieldsValue({ actorId: String(currentUser.id) }); setOpen(true) }}>Ghi nhật ký thủ công</Button> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<AuditLog> rowKey="id" dataSource={data.content} remotePagination totalCount={data.totalElements} pagination={{ current: data.page, pageSize: data.size, total: data.totalElements, showSizeChanger: false, onChange: setPage }} columns={[{ title: 'Thời gian', dataIndex: 'executionTime', render: dateText }, { title: 'Người thao tác', render: (_, item) => item.actor?.fullName || '—' }, { title: 'Thao tác', dataIndex: 'actionName' }, { title: 'Bước', dataIndex: 'stepName' }, { title: 'Chi tiết', render: (_, item) => <Button action="view" type="link" onClick={async () => { try { setSelected(await workflowService.auditLogs.get(item.id)) } catch (err) { message.error(errorText(err)) } }}>Xem</Button> }]} /></ManagementWorkspace><Modal title="Chi tiết nhật ký" open={!!selected} onCancel={() => setSelected(null)} footer={<Button action="cancel" onClick={() => setSelected(null)}>Đóng</Button>}><Descriptions column={1} items={selected ? [{ key: 'process', label: 'Quy trình', children: selected.processInstanceId }, { key: 'actor', label: 'Người thao tác', children: selected.actor?.fullName || '—' }, { key: 'action', label: 'Thao tác', children: selected.actionName }, { key: 'step', label: 'Bước', children: selected.stepName }, { key: 'payload', label: 'Dữ liệu', children: <pre style={{ whiteSpace: 'pre-wrap' }}>{selected.payload || '—'}</pre> }] : []} /></Modal><FormModal saveDisabled={!can(auditPermissions.create)} open={open} formId={formId} title="Ghi nhật ký thủ công" onCancel={() => setOpen(false)}><Form id={formId} form={form} layout="vertical" onFinish={save}><Form.Item name="processInstanceId" label="Mã quy trình" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="actorId" label="Mã người thao tác" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="actionName" label="Tên thao tác" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="stepName" label="Bước" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="payload" label="Dữ liệu JSON"><Input.TextArea rows={4} /></Form.Item></Form></FormModal></>
}

