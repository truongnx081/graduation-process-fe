import { warmProposalPdf } from './documentExport'
import { workflowPermissions } from './WorkflowEditor.permissions'
import { thesisPermissions } from './Thesis.permissions'
import { taskPermissions } from './Task.permissions'
import { calendarPermissions } from '@/features/workflow/AcademicCalendar.permissions'
import { roundPermissions } from '@/features/workflow/RoundManagement.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { ErrorState } from '@/components/ui'
import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Card, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Steps, Switch, Tag } from '@/components/ui'
import { FormGrid, DeadlineIndicator, FilterField, ManagementWorkspace, RichTextEditor, SimpleDataTable, singleRowSelection } from '@/components/ui'
import dayjs from 'dayjs'
import { workflowService, type AcademicYear, type OverdueTask, type Round, type RoundLecturer, type Semester, type WorkflowStep, type WorkflowTemplate } from '@/services/api/workflowService'
import { ProposalWorkspace } from './ProposalWorkspace'
import { outsideCalendarDay, validateCalendarTime } from './calendarDateRange'
import { RegistrationOverview, roundOptionLabel } from './RegistrationOverview'
import type { User } from '@/features/auth/types'

const err = (error: unknown) => (error as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const date = (value?: string) => value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'
const stepKinds: Record<string,string> = { SUBMIT: 'Nộp hồ sơ', REVIEW: 'Duyệt / phản hồi', TASK: 'Thực hiện' }
const stepRoles: Record<string,string> = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', FACULTY_STAFF: 'Khoa', COMMITTEE: 'Hội đồng' }

export function OverdueView() {
  const [items, setItems] = useState<OverdueTask[]>([])
  const [error, setError] = useState('')
  const load = async () => { try { setItems(await workflowService.core.overdue()); setError('') } catch (e) { setError(err(e)) } }
  useEffect(() => { void load() }, [])
  return <ManagementWorkspace title="Hồ sơ trễ hạn" description="Các tác vụ Flowable đã quá hạn theo số ngày xử lý của phiên bản quy trình đang chạy." actions={[{ key: 'refresh', content: <Button action="refresh" onClick={() => void load()}>Làm mới</Button> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<OverdueTask> rowKey="task_id" dataSource={items} columns={[{ title: 'Đề tài', dataIndex: 'title' }, { title: 'Sinh viên', dataIndex: 'student_name' }, { title: 'GVHD', dataIndex: 'lecturer_name' }, { title: 'Bước quá hạn', dataIndex: 'task_name' }, { title: 'Hạn xử lý', dataIndex: 'due_date', render: value => <DeadlineIndicator value={value} /> }]} /></ManagementWorkspace>
}

export function RoundManagementView({ section = 'rounds' }: { section?: 'years' | 'semesters' | 'rounds' }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const [years, setYears] = useState<AcademicYear[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [rounds, setRounds] = useState<Round[]>([])
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([])
  const [selected, setSelected] = useState<Round | null>(null)
  const [pendingWorkflow, setPendingWorkflow] = useState<{ roundId: string; templateId: string } | null>(null)
  const appliedTemplateId = templates.find(t => t.process_definition_id === selected?.workflow_definition_id)?.id
  const pendingTemplateId = pendingWorkflow?.roundId === selected?.id ? pendingWorkflow?.templateId : undefined
  const workflowChanged = !!pendingTemplateId && pendingTemplateId !== appliedTemplateId
  const [lecturers, setLecturers] = useState<RoundLecturer[]>([])
  const [candidates, setCandidates] = useState<{ id: string; full_name: string; email: string }[]>([])
  const [mode, setMode] = useState<'year' | 'semester' | 'round' | 'lecturer' | null>(null)
  const [form] = Form.useForm()
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setError('')
      if (section === 'years') {
        setYears(await workflowService.core.years())
        return
      }
      if (section === 'semesters') {
        const [s, y] = await Promise.allSettled([workflowService.core.semesters(), workflowService.core.years()])
        if (s.status === 'rejected') throw s.reason
        setSemesters(s.value)
        if (y.status === 'fulfilled') setYears(y.value)
        else setError('Đã tải học kỳ nhưng chưa tải được danh sách năm học để thêm mới.')
        return
      }
      const r = await workflowService.core.rounds()
      setRounds(r)
      setSelected(current => current ? r.find(round => round.id === current.id) || null : null)
      const [y, s, t, c] = await Promise.allSettled([workflowService.core.years(), workflowService.core.semesters(), workflowService.core.templates(), workflowService.core.lecturerCandidates()])
      if (y.status === 'fulfilled') setYears(y.value)
      if (s.status === 'fulfilled') setSemesters(s.value)
      if (t.status === 'fulfilled') setTemplates(t.value)
      if (c.status === 'fulfilled') setCandidates(c.value)
      if ([y, s, t, c].some(result => result.status === 'rejected')) setError('Đã tải các đợt ĐATN nhưng một phần dữ liệu thiết lập chưa tải được. Vui lòng thử lại.')
    } catch (e) { setError(err(e)) } finally { setLoading(false) }
  }, [section])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    let active = true
    setLecturers([])
    if (selected?.id) {
      void workflowService.core.lecturers(selected.id)
        .then(items => { if (active) setLecturers(items) })
        .catch(e => { if (active) message.error(err(e)) })
    }
    return () => { active = false }
  }, [selected?.id, message])
  const choose = (round: Round) => {
    if (saving) return
    if (round.id !== selected?.id) setPendingWorkflow(null)
    setSelected(round)
  }
  const open = (next: typeof mode, round?: Round) => {
    form.resetFields(); setMode(next); setEditingRoundId(next === 'round' && round ? round.id : null)
    if (next === 'year') {
      const year = new Date().getFullYear()
      form.setFieldsValue({ startsOn: dayjs(`${year}-09-01`), endsOn: dayjs(`${year + 1}-08-31`) })
    }
    if (next === 'semester') form.setFieldsValue({ startsOn: dayjs(`${new Date().getFullYear()}-09-01`), endsOn: dayjs(`${new Date().getFullYear() + 1}-08-31`) })
    if (round) form.setFieldsValue({ ...round, registrationOpensAt: round.registration_opens_at ? dayjs(round.registration_opens_at) : null, registrationClosesAt: round.registration_closes_at ? dayjs(round.registration_closes_at) : null, semesterId: round.semester_id })
  }
  const save = async (v: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (mode === 'year') {
        const startsOn = v.startsOn as dayjs.Dayjs
        const endsOn = v.endsOn as dayjs.Dayjs
        await workflowService.core.addYear(`${startsOn.year()}-${startsOn.year() + 1}`, startsOn.year(), startsOn.format('YYYY-MM-DD'), endsOn.format('YYYY-MM-DD'))
      }
      if (mode === 'semester') await workflowService.core.addSemester(String(v.academicYearId), Number(v.number), (v.startsOn as dayjs.Dayjs).format('YYYY-MM-DD'), (v.endsOn as dayjs.Dayjs).format('YYYY-MM-DD'))
      if (mode === 'round') {
        const payload = { code: v.code, name: v.name, semesterId: v.semesterId, active: v.active ?? true, registrationOpensAt: (v.registrationOpensAt as dayjs.Dayjs).toISOString(), registrationClosesAt: (v.registrationClosesAt as dayjs.Dayjs).toISOString() }
        if (editingRoundId) await workflowService.core.updateRound(editingRoundId, payload)
        else await workflowService.core.addRound(payload)
      }
      if (mode === 'lecturer' && selected) await workflowService.core.addLecturer(selected.id, v)
      setMode(null); message.success('Đã lưu'); await load()
      if (selected) setLecturers(await workflowService.core.lecturers(selected.id))
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  const assign = async () => {
    if (!selected || !pendingTemplateId || !workflowChanged || saving || !can(roundPermissions.update)) return
    const template = templates.find(t => t.id === pendingTemplateId)
    if (!template?.process_definition_id) return
    const roundId = selected.id
    setSaving(true)
    try {
      await workflowService.core.assign(roundId, template.id)
      const definitionId = template.process_definition_id
      setRounds(current => current.map(round => round.id === roundId ? { ...round, workflow_definition_id: definitionId } : round))
      setSelected(current => current?.id === roundId ? { ...current, workflow_definition_id: definitionId } : current)
      setPendingWorkflow(null)
      message.success('Đã áp dụng quy trình cho đợt')
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  const toggleRound = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await workflowService.core.updateRound(selected.id, {
        name: selected.name, semesterId: selected.semester_id, active: !selected.active,
        registrationOpensAt: selected.registration_opens_at, registrationClosesAt: selected.registration_closes_at,
      })
      message.success(selected.active ? 'Đã đóng đợt ĐATN' : 'Đã mở đợt ĐATN')
      await load()
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  const watchedSemesterId = Form.useWatch('semesterId', form)
  const selectedSemester = semesters.find(item => item.id === watchedSemesterId)
  const semesterOptions = semesters.map(s => ({ value: s.id, label: `${s.academic_year_code} - HK${s.number}`, disabled: rounds.some(r => r.semester_id === s.id && r.id !== editingRoundId) }))
  return <ManagementWorkspace title={section === 'years' ? 'Năm học' : section === 'semesters' ? 'Học kỳ' : 'Danh sách đợt'} description="Mỗi học kỳ chỉ có một đợt ĐATN. Đóng đợt ngừng tiếp nhận đăng ký mới; hồ sơ đã đăng ký vẫn được xử lý." loading={loading} scrollBody actions={[
      { key: 'add', content: <Button permission={section === 'rounds' ? roundPermissions.create : calendarPermissions.create} action="add" type="primary" disabled={saving || loading} onClick={() => open(section === 'years' ? 'year' : section === 'semesters' ? 'semester' : 'round')}>Thêm mới</Button> },
      ...(section === 'rounds' ? [
        { key: 'edit', content: <Button permission={roundPermissions.update} action="edit" disabled={!selected || saving || loading} onClick={() => selected && open('round', selected)}>Chỉnh sửa</Button> },
        { key: 'status', content: <Popconfirm disabled={!can(roundPermissions.update)} title={selected?.active ? 'Đóng đợt và ngừng tiếp nhận đăng ký mới?' : 'Mở lại đợt ĐATN?'} onConfirm={() => void toggleRound()}><Button permission={roundPermissions.update} action={selected?.active ? 'lock' : 'unlock'} disabled={!selected || saving || loading} loading={saving}>{selected?.active ? 'Đóng đợt' : 'Mở đợt'}</Button></Popconfirm> },
      ] : []),
    ]}>
    {error && <ErrorState message={error} />}
    {section === 'years' && <SimpleDataTable<AcademicYear> rowKey="id" dataSource={years} columns={[{ title: 'Năm học', dataIndex: 'code' }, { title: 'Bắt đầu', dataIndex: 'start_year' }, { title: 'Kết thúc', dataIndex: 'end_year' }]} />}
    {section === 'semesters' && <SimpleDataTable<Semester> rowKey="id" dataSource={semesters} columns={[{ title: 'Năm học', dataIndex: 'academic_year_code' }, { title: 'Học kỳ', dataIndex: 'number' }]} />}
    {section === 'rounds' && <>
      <SimpleDataTable<Round> rowKey="id" dataSource={rounds} {...singleRowSelection<Round>({ selectedKey: selected?.id, label: round => `Chọn đợt ${round.name}`, onSelect: round => void choose(round) })} columns={[{ title: 'Đợt', dataIndex: 'name' }, { title: 'Mã', dataIndex: 'code' }, { title: 'Năm học', dataIndex: 'academic_year_code' }, { title: 'Học kỳ', dataIndex: 'semester_number' }, { title: 'Mở đăng ký', dataIndex: 'registration_opens_at', render: date }, { title: 'Đóng đăng ký', dataIndex: 'registration_closes_at', render: date }, { title: 'Trạng thái', dataIndex: 'active', render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? 'Đang mở' : 'Đã đóng'}</Tag> }]} />
      {selected && <Card title={`Thiết lập đợt: ${selected.name}`} extra={<Space><Button permission={roundPermissions.update} action="edit" onClick={() => open('round', selected)}>Sửa đợt</Button><Button permission={roundPermissions.create} action="add" type="primary" onClick={() => open('lecturer')}>Thêm giảng viên</Button></Space>}>
        <Space style={{ marginBottom: 16 }}>Quy trình: <Select aria-label="Quy trình áp dụng cho đợt" disabled={!can(roundPermissions.update) || saving || loading} style={{ minWidth: 300 }} placeholder="Chọn phiên bản đã công bố" value={pendingTemplateId ?? appliedTemplateId} options={templates.filter(t => t.status === 'PUBLISHED').map(t => ({ value: t.id, label: `${t.name} (v${t.version})` }))} onChange={id => setPendingWorkflow({ roundId: selected.id, templateId: id })} /><Button permission={roundPermissions.update} action="save" type="primary" disabled={!workflowChanged || saving || loading} loading={saving} onClick={() => void assign()}>Lưu quy trình</Button>{workflowChanged && <><Button disabled={saving || loading} onClick={() => setPendingWorkflow(null)}>Hủy thay đổi</Button><Tag color="warning">Chưa lưu</Tag></>}</Space>
        {!selected.workflow_definition_id && <Alert type="info" showIcon title="Chọn quy trình đã công bố để áp dụng cho hồ sơ trong đợt." style={{ marginBottom: 16 }} />}
        <div style={{ height: 300 }}><SimpleDataTable<RoundLecturer> rowKey="id" dataSource={lecturers} columns={[{ title: 'Giảng viên', dataIndex: 'full_name' }, { title: 'Email liên hệ', dataIndex: 'email' }, { title: 'Điện thoại', dataIndex: 'phone', render: value => value || '—' }, { title: 'Định hướng đề tài', dataIndex: 'orientation' }, { title: 'Thao tác', render: (_, row) => <Popconfirm disabled={!can(roundPermissions.delete)} title="Bỏ giảng viên khỏi đợt?" onConfirm={async () => { try { await workflowService.core.removeLecturer(selected.id, row.lecturer_id); setLecturers(await workflowService.core.lecturers(selected.id)) } catch (e) { message.error(err(e)) } }}><Button permission={roundPermissions.delete} action="delete" danger size="small">Bỏ</Button></Popconfirm> }]} /></div>
      </Card>}
    </>}
    <Modal title={mode === 'year' ? 'Thêm năm học' : mode === 'semester' ? 'Thêm học kỳ' : mode === 'lecturer' ? 'Giảng viên tham gia' : 'Đợt ĐATN'} open={!!mode} okButtonProps={{ disabled: !can(mode === 'year' || mode === 'semester' ? calendarPermissions.create : editingRoundId ? roundPermissions.update : roundPermissions.create) }} confirmLoading={saving} onCancel={() => setMode(null)} onOk={() => void form.submit()} okText="Lưu" destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save}>
        {mode === 'year' && <><Form.Item name="startsOn" label="Ngày bắt đầu" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item><Form.Item name="endsOn" label="Ngày kết thúc" dependencies={['startsOn']} rules={[{ required: true }, { validator: (_, value) => !value || !form.getFieldValue('startsOn') || (form.getFieldValue('startsOn') as dayjs.Dayjs).isBefore(value, 'day') ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu')) }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></>}
        {mode === 'semester' && <><Form.Item name="academicYearId" label="Năm học" rules={[{ required: true }]}><Select options={years.map(y => ({ value: y.id, label: y.code }))} /></Form.Item><Form.Item name="number" label="Học kỳ" rules={[{ required: true }]}><Select options={[1, 2, 3].map(n => ({ value: n, label: `Học kỳ ${n}` }))} /></Form.Item><Form.Item name="startsOn" label="Ngày bắt đầu" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item><Form.Item name="endsOn" label="Ngày kết thúc" dependencies={['startsOn']} rules={[{ required: true }, { validator: (_, value) => !value || !form.getFieldValue('startsOn') || (form.getFieldValue('startsOn') as dayjs.Dayjs).isBefore(value, 'day') ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu')) }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></>}
        {mode === 'round' && <><Form.Item name="code" label="Mã đợt" rules={[{ required: true }]}><Input disabled={!!editingRoundId} maxLength={100} /></Form.Item><Form.Item name="name" label="Tên đợt" rules={[{ required: true, whitespace: true }]}><Input maxLength={150} /></Form.Item><Form.Item name="semesterId" label="Học kỳ" extra="Học kỳ đã có đợt ĐATN sẽ không thể chọn để tạo thêm đợt." rules={[{ required: true }]}><Select options={semesterOptions} /></Form.Item><Form.Item name="registrationOpensAt" label="Mở đăng ký" dependencies={['semesterId']} rules={[{ required: true }, { validator: (_, value) => validateCalendarTime(value, selectedSemester?.starts_on, selectedSemester?.ends_on) }]}><DatePicker showTime disabled={!selectedSemester} disabledDate={value => outsideCalendarDay(value, selectedSemester?.starts_on, selectedSemester?.ends_on)} style={{ width: '100%' }} /></Form.Item><Form.Item name="registrationClosesAt" label="Đóng đăng ký" dependencies={['semesterId', 'registrationOpensAt']} rules={[{ required: true }, { validator: (_, value) => validateCalendarTime(value, selectedSemester?.starts_on, selectedSemester?.ends_on) }, { validator: (_, value) => !value || !form.getFieldValue('registrationOpensAt') || value.isAfter(form.getFieldValue('registrationOpensAt')) ? Promise.resolve() : Promise.reject(new Error('Ngày giờ đóng phải sau ngày giờ mở')) }]}><DatePicker showTime disabled={!selectedSemester} disabledDate={value => outsideCalendarDay(value, selectedSemester?.starts_on, selectedSemester?.ends_on)} style={{ width: '100%' }} /></Form.Item><Form.Item name="active" label="Trạng thái" initialValue={true}><Select options={[{ value: true, label: 'Đang mở' }, { value: false, label: 'Đã đóng' }]} /></Form.Item></>}
        {mode === 'lecturer' && <><Form.Item name="lecturerId" label="Giảng viên" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} — ${c.email}` }))} /></Form.Item><Form.Item name="orientation" label="Định hướng đề tài"><Input.TextArea rows={3} /></Form.Item></>}
      </Form>
    </Modal>
  </ManagementWorkspace>
}

export function LecturerDirectoryView() {
  const [rounds, setRounds] = useState<Round[]>([])
  const [roundId, setRoundId] = useState<string>()
  const [lecturers, setLecturers] = useState<RoundLecturer[]>([])
  const [error, setError] = useState('')
  useEffect(() => { void workflowService.core.rounds().then(r => { const open = r.filter(x => x.active); setRounds(open); setRoundId(open[0]?.id) }).catch(e => setError(err(e))) }, [])
  useEffect(() => { if (roundId) void workflowService.core.lecturers(roundId).then(setLecturers).catch(e => setError(err(e))) }, [roundId])
  return <ManagementWorkspace title="Giảng viên tham gia ĐATN" description="Xem thông tin liên hệ và định hướng đề tài để chủ động trao đổi với giảng viên trước khi đăng ký." filters={<FilterField label="Đợt ĐATN" htmlFor="lecturer-round"><Select id="lecturer-round" value={roundId} placeholder="Chọn đợt ĐATN" options={rounds.map(r => ({ value: r.id, label: roundOptionLabel(r) }))} onChange={setRoundId} /></FilterField>}>{error && <ErrorState message={error} />}{!roundId && !error && <Alert type="info" showIcon title="Hiện chưa có đợt ĐATN đang mở" />}<SimpleDataTable<RoundLecturer> rowKey="id" dataSource={lecturers.filter(l => l.active)} columns={[{ title: 'Giảng viên', dataIndex: 'full_name' }, { title: 'Định hướng đề tài', dataIndex: 'orientation' }, { title: 'Email', render: (_, row) => <a href={`mailto:${row.email}`}>{row.email}</a> }, { title: 'Điện thoại', dataIndex: 'phone', render: value => value || '—' }]} /></ManagementWorkspace>
}

export function StudentProposalView({ currentUser }: { currentUser: User }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const [rounds, setRounds] = useState<Round[]>([])
  const [roundId, setRoundId] = useState<string>()
  const [lecturers, setLecturers] = useState<RoundLecturer[]>([])
  const [candidates, setCandidates] = useState<{ id: string; full_name: string; username: string }[]>([])
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([])
  const [registeredThesis, setRegisteredThesis] = useState<import('@/services/api/workflowService').Thesis>()
  const [members, setMembers] = useState<import('@/services/api/workflowService').ThesisMember[]>([])
  const [decisions, setDecisions] = useState<import('@/services/api/workflowService').Feedback[]>([])
  const [lastFeedback, setLastFeedback] = useState<import('@/services/api/workflowService').Feedback>()
  const [form] = Form.useForm()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let active = true
    void Promise.all([workflowService.core.rounds(), workflowService.theses.search({ studentId: String(currentUser.id), page: 1, size: 1 })])
      .then(([r, registrations]) => {
        if (!active) return
        const openRounds = r.filter(x => x.active || registrations.content.some(item => item.phaseId === x.id))
        setRounds(openRounds)
        const registeredRound = registrations.content[0]?.phaseId
        setRoundId(openRounds.find(x => x.id === registeredRound)?.id || openRounds[0]?.id)
      }).catch(e => { if (active) setError(err(e)) })
    return () => { active = false }
  }, [currentUser.id])
  useEffect(() => {
    if (roundId) return
    let active = true
    const checkOpenRounds = async () => {
      try {
        const existing = await workflowService.theses.search({ studentId: String(currentUser.id), page: 1, size: 100 })
        const available = (await workflowService.core.rounds()).filter(r => r.active || existing.content.some(item => item.phaseId === r.id))
        if (active) { setRounds(available); setRoundId(available[0]?.id) }
      } catch (e) { if (active) setError(err(e)) }
    }
    void checkOpenRounds()
    const timer = window.setInterval(() => void checkOpenRounds(), 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [roundId, refreshKey, currentUser.id])
  useEffect(() => {
    if (!roundId) return
    let active = true
    const refresh = async (showLoading = false) => {
      if (showLoading) setLoading(true)
      try {
        const [result, currentRounds] = await Promise.all([workflowService.theses.search({ phaseId: roundId, studentId: String(currentUser.id), page: 1, size: 20 }), workflowService.core.rounds()])
        if (!active) return
        const openRounds = currentRounds.filter(r => r.active || r.id === roundId && result.content.length > 0)
        setRounds(openRounds)
        if (!openRounds.some(r => r.id === roundId)) {
          setRoundId(openRounds[0]?.id)
          setRegisteredThesis(undefined); setMembers([]); setDecisions([]); setLastFeedback(undefined); form.resetFields()
          return
        }
        const thesis = result.content[0]
        setRegisteredThesis(thesis)
        if (thesis?.currentStatus === 'registerThesis') form.setFieldsValue({
          title: form.getFieldValue('title') || thesis.title,
          lecturerId: form.getFieldValue('lecturerId') || thesis.lecturer?.id,
        })
        if (thesis) {
          const [group, feedback] = await Promise.all([workflowService.theses.members(thesis.id), workflowService.theses.feedback(thesis.id)])
          if (active) { setMembers(group); setDecisions(feedback.filter(d => d.step_key === 'confirmGuidance')); setLastFeedback(feedback[feedback.length - 1]) }
        } else { setMembers([]); setDecisions([]); setLastFeedback(undefined) }
        if (active) setError('')
      } catch (e) { if (active) setError(err(e)) }
      finally { if (active && showLoading) setLoading(false) }
    }
    void refresh(true)
    void Promise.all([workflowService.core.lecturers(roundId), workflowService.core.studentCandidates(roundId), workflowService.core.roundSteps(roundId)])
      .then(([l, c, steps]) => { if (active) { setLecturers(l); setCandidates(c); setWorkflowSteps(steps) } }).catch(e => { if (active) setError(err(e)) })
    const onFocus = () => void refresh()
    const timer = window.setInterval(() => { setNow(Date.now()); void refresh() }, 30_000)
    window.addEventListener('focus', onFocus)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [roundId, currentUser.id, refreshKey])
  const round = rounds.find(r => r.id === roundId)
  const registrationOpen = !!round?.active && !!round.registration_opens_at && !!round.registration_closes_at && now >= new Date(round.registration_opens_at).getTime() && now <= new Date(round.registration_closes_at).getTime()
  const canRetry = registeredThesis?.currentStatus === 'registerThesis'
    && registeredThesis.student?.id === String(currentUser.id)
  const canSubmit = (canRetry || registrationOpen) && can(canRetry ? taskPermissions.update : thesisPermissions.create)
  const [step, setStep] = useState<0 | 1>(0)
  const [proposalForm] = Form.useForm<{ proposalContent: string }>()
  const submit = async (values: { title: string; titleEn?: string; lecturerId: string; partnerStudentId?: string }, proposalContent = '') => {
    if (!roundId) return
    setSaving(true)
    try {
      const thesis = canRetry && registeredThesis ? await workflowService.theses.retryRegistration(registeredThesis.id)
        : await workflowService.theses.create({ ...values, proposalContent, studentId: String(currentUser.id), phaseId: roundId })
      warmProposalPdf(thesis.id)
      setRegisteredThesis(thesis); message.success(canRetry ? 'Đã xác nhận đăng ký giảng viên hướng dẫn' : 'Đã nộp đề cương, chờ Khoa kiểm tra'); form.resetFields(); proposalForm.resetFields(); setStep(0); setRefreshKey(k => k + 1)
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  const nextStep = (values: { title: string; titleEn?: string; lecturerId: string; partnerStudentId?: string }) => { if (canRetry) void submit(values); else setStep(1) }
  return <ManagementWorkspace title="Nộp đề cương đồ án" loading={loading} scrollBody>
    {error && <ErrorState message={error} />}
    {!round && !loading && <Alert type="info" showIcon title="Hiện chưa có đợt ĐATN đang mở" description="Bạn có thể đăng ký khi admin mở đợt. Hồ sơ đã đăng ký trước đây được lưu tại Hồ sơ đồ án của tôi." />}
    {rounds.length > 1 && <Form layout="vertical" style={{ maxWidth: 400 }}><Form.Item label="Đợt ĐATN"><Select value={roundId} options={rounds.map(r => ({ value: r.id, label: roundOptionLabel(r) }))} onChange={id => { setRoundId(id); setRegisteredThesis(undefined); setLecturers([]); setCandidates([]); form.resetFields(); proposalForm.resetFields(); setStep(0) }} /></Form.Item></Form>}
    {round && <Alert showIcon type={round.active ? 'info' : 'warning'} title={round.active ? 'Đợt ĐATN đang mở' : 'Đợt ĐATN đã đóng'} description={round.active ? `Thời gian đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}. ${registrationOpen ? 'Đang tiếp nhận đăng ký.' : 'Hiện ngoài thời gian tiếp nhận đăng ký.'}` : 'Ngừng tiếp nhận đăng ký mới. Bạn vẫn xem được hồ sơ và theo dõi xử lý đăng ký đã gửi.'} />}
    {registeredThesis && <RegistrationOverview thesis={registeredThesis} roundName={round?.name} roundActive={round?.active} members={members} decisions={decisions} lastFeedback={lastFeedback} steps={workflowSteps} proposalPanelBelow />}
    {registeredThesis && registeredThesis.processInstanceId && <ProposalWorkspace thesis={registeredThesis} userId={String(currentUser.id)} onChanged={() => setRefreshKey(k => k + 1)} />}
    {round && (!registeredThesis || canRetry) && <Card title={canRetry ? 'Xác nhận đăng ký giảng viên hướng dẫn' : 'Thông tin đăng ký'}>
      {round && <Alert type={registrationOpen ? 'info' : 'warning'} showIcon title={registrationOpen ? `Đang mở đăng ký đến ${date(round.registration_closes_at)}` : `Mốc đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}`} style={{ marginBottom: 16 }} />}
      {canRetry && <>
        <p>Đề cương đã được duyệt. Kiểm tra thông tin bên dưới và xác nhận đăng ký giảng viên hướng dẫn. Tên đề tài, giảng viên và thành viên nhóm được giữ như hồ sơ đã duyệt, không thể thay đổi ở bước này.</p>
        <Descriptions column={1} bordered size="small" style={{ maxWidth: 700, marginBottom: 16 }} items={[{ key: 'title', label: 'Tên đề tài', children: registeredThesis?.title || '—' }, { key: 'lecturer', label: 'Giảng viên hướng dẫn', children: registeredThesis?.lecturer?.fullName || '—' }]} />
        <Button action="send" type="primary" disabled={!canSubmit} loading={saving} onClick={() => void submit({ title: registeredThesis?.title ?? '', lecturerId: registeredThesis?.lecturer?.id ?? '' })}>Xác nhận đăng ký giảng viên hướng dẫn</Button>
      </>}
      {!canRetry && <Steps size="small" current={step} items={[{ title: 'Thông tin đăng ký' }, { title: 'Nội dung đề cương' }]} style={{ marginBottom: 24 }} />}
      {!canRetry && <Form form={form} layout="vertical" onFinish={nextStep} style={{ display: step === 0 ? undefined : 'none' }}>
        <FormGrid>
        <Form.Item name="lecturerId" label="Giảng viên hướng dẫn" rules={[{ required: true }]}><Select disabled={!canSubmit} options={lecturers.filter(l => l.active).map(l => ({ value: l.lecturer_id, label: `${l.full_name} — ${l.orientation || 'Chưa có định hướng'}` }))} /></Form.Item>
        {!canRetry && <Form.Item name="partnerStudentId" label="Sinh viên cùng nhóm (không bắt buộc)"><Select allowClear showSearch optionFilterProp="label" disabled={!registrationOpen} placeholder="Chọn thêm tối đa 1 sinh viên" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} (${c.username})` }))} /></Form.Item>}
        <Form.Item name="title" label="Tên đề tài (tiếng Việt)" rules={[{ required: true, whitespace: true }]}><Input disabled={!canSubmit} maxLength={255} /></Form.Item>
        {!canRetry && <Form.Item name="titleEn" label="Tên đề tài (tiếng Anh)" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên đề tài tiếng Anh' }]}><Input disabled={!canSubmit} maxLength={255} /></Form.Item>}
        </FormGrid>
        <Button action="send" type="primary" htmlType="submit" disabled={!canSubmit} loading={saving}>Tiếp tục</Button>
      </Form>}
      {!canRetry && step === 1 && <Form form={proposalForm} layout="vertical" onFinish={v => submit(form.getFieldsValue(), v.proposalContent)} style={{ width: '100%' }}>
        <Alert type="info" showIcon style={{ marginBottom: 16 }} title={`Đề tài: ${form.getFieldValue('title') ?? ''}`} description={form.getFieldValue('titleEn') ? `Tiếng Anh: ${form.getFieldValue('titleEn')}` : undefined} />
        <Form.Item name="proposalContent" label="Nội dung đề cương" rules={[{ required: true, message: 'Vui lòng nhập nội dung đề cương' }]}><RichTextEditor disabled={!canSubmit} placeholder="Mô tả mục tiêu, phạm vi, công nghệ, kế hoạch thực hiện... Có thể dùng danh sách và bảng." /></Form.Item>
        <Space><Button onClick={() => setStep(0)}>Quay lại</Button><Button action="send" type="primary" htmlType="submit" disabled={!canSubmit} loading={saving}>Nộp đề cương</Button></Space>
      </Form>}
    </Card>}
  </ManagementWorkspace>
}

export function WorkflowEditorView() {
  const can = usePermissions()
  const { message } = App.useApp()
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([])
  const [selected, setSelected] = useState<WorkflowTemplate>()
  const [steps, setSteps] = useState<WorkflowStep[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createSourceId, setCreateSourceId] = useState<string>()
  const [creating, setCreating] = useState(false)
  const [createForm] = Form.useForm<{ name: string }>()
  const [form] = Form.useForm()
  const [error, setError] = useState('')
  const load = async () => { try { const t = await workflowService.core.templates(); setTemplates(t); setSelected(current => t.find(x => x.id === current?.id) || t[0]); setError('') } catch (e) { setError(err(e)) } }
  useEffect(() => { void load() }, [])
  const [loadedId, setLoadedId] = useState<string>()
  const [saving, setSaving] = useState(false)
  const selectedId = selected?.id
  const ready = !!selectedId && loadedId === selectedId && !saving
  useEffect(() => {
    let active = true
    setLoadedId(undefined); setSteps([]); setEditorOpen(false); setError('')
    if (selectedId) void workflowService.core.steps(selectedId)
      .then(items => { if (active) { setSteps(items); setLoadedId(selectedId) } })
      .catch(e => { if (active) setError(err(e)) })
    return () => { active = false }
  }, [selectedId])
  const edit = (index: number | null) => { if (!ready) return; form.resetFields(); setEditing(index); setEditorOpen(true); form.setFieldsValue(index === null ? { step_key: steps.length === 0 ? 'submitProposal' : '', label: steps.length === 0 ? 'Sinh viên nộp đề cương' : '', kind: steps.length === 0 ? 'SUBMIT' : 'TASK', assignee_role: steps.length === 0 ? 'STUDENT' : 'LECTURER', email_enabled: true } : { ...steps[index], email_enabled: steps[index].email_enabled ?? true }) }
  const saveStep = (value: WorkflowStep) => {
    if (!ready) return
    value = { ...value, reject_key: value.kind === 'REVIEW' ? value.reject_key : undefined }
    const oldKey = editing === null ? undefined : steps[editing]?.step_key
    setSteps(old => { const next: WorkflowStep[] = old.map(s => ({ ...s, next_key: oldKey && s.next_key === oldKey ? value.step_key : s.next_key, reject_key: oldKey && s.reject_key === oldKey ? value.step_key : s.reject_key })); if (editing === null) next.push(value); else next[editing] = value; return next.map((s, i) => ({ ...s, sort_order: i + 1 })) }); setEditorOpen(false); form.resetFields()
  }
  const move = (index: number, delta: number) => setSteps(old => { const next = [...old]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; return next.map((s, i) => ({ ...s, sort_order: i + 1 })) })
  const openCreate = (fromExisting: boolean) => {
    createForm.resetFields()
    setCreateSourceId(fromExisting ? selected?.id : undefined)
    createForm.setFieldsValue({ name: fromExisting ? `Bản sao ${selected?.name || 'quy trình'}` : '' })
    setCreateOpen(true)
  }
  const createDraft = async ({ name }: { name: string }) => {
    if (creating || !can(workflowPermissions.create)) return
    setCreating(true)
    try {
      const id = await workflowService.core.draft(name.trim(), createSourceId)
      setCreateOpen(false)
      createForm.resetFields()
      const items = await workflowService.core.templates()
      setTemplates(items)
      setSelected(items.find(t => t.id === id))
      message.success('Đã tạo bản nháp')
    } catch (e) { message.error(err(e)) } finally { setCreating(false) }
  }
  const save = async () => { if (!selected || !ready) return; setSaving(true); try { await workflowService.core.saveSteps(selected.id, steps); message.success('Đã lưu bước quy trình') } catch (e) { message.error(err(e)) } finally { setSaving(false) } }
  const publish = async () => { if (!selected || !ready) return; setSaving(true); try { await workflowService.core.saveSteps(selected.id, steps); await workflowService.core.publish(selected.id); message.success('Đã công bố. Chọn phiên bản này tại thiết lập đợt để áp dụng cho học kỳ.'); await load() } catch (e) { message.error(err(e)) } finally { setSaving(false) } }
  const draft = selected?.status === 'DRAFT' && ready
  return <ManagementWorkspace title="Cấu hình quy trình" description="Quy trình đã công bố được giữ nguyên. Tạo mới từ đầu hoặc sao chép thành bản nháp để chỉnh bước và nhánh; hồ sơ đang chạy giữ phiên bản cũ." scrollBody filters={<FilterField label="Phiên bản quy trình" htmlFor="workflow-template"><Select id="workflow-template" disabled={saving} value={selected?.id} options={templates.map(t => ({ value: t.id, label: `${t.name} (v${t.version}, ${t.status})` }))} onChange={id => setSelected(templates.find(t => t.id === id))} /></FilterField>} actions={[{ key: 'new', content: <Button permission={workflowPermissions.create} action="add" disabled onClick={() => openCreate(false)}>Tạo quy trình mới</Button> }, ...(selected?.status === 'PUBLISHED' ? [{ key: 'clone', content: <Button permission={workflowPermissions.create} action="copy" disabled={!ready || creating} onClick={() => openCreate(true)}>Sao chép để tạo mới</Button> }] : []), ...(draft ? [{ key: 'add', content: <Button permission={workflowPermissions.update} action="add" disabled onClick={() => edit(null)}>Thêm bước</Button> }, { key: 'save', content: <Button permission={workflowPermissions.update} action="save" onClick={() => void save()}>Lưu thay đổi</Button> }, { key: 'publish', content: <Popconfirm disabled={!can(workflowPermissions.approve) || !can(workflowPermissions.update)} title="Công bố phiên bản quy trình này?" onConfirm={() => void publish()}><Button permission={workflowPermissions.approve} disabled={!can(workflowPermissions.update)} action="publish" type="primary">Công bố</Button></Popconfirm> }] : [])]}>
    {error && <ErrorState message={error} />}
    <SimpleDataTable<WorkflowStep> rowKey="step_key" dataSource={steps} columns={[{ title: 'Thứ tự', dataIndex: 'sort_order', width: 75 }, { title: 'Bước', dataIndex: 'label' }, { title: 'Loại', dataIndex: 'kind', render: value => stepKinds[value] || value }, { title: 'Người xử lý', dataIndex: 'assignee_role', render: value => stepRoles[value] || value }, { title: 'Sau khi hoàn thành', dataIndex: 'next_key', render: (_, row, i) => row.next_key === 'end' ? 'Kết thúc' : row.next_key ? steps.find(s => s.step_key === row.next_key)?.label || 'Bước không tồn tại' : steps[i + 1]?.label || 'Kết thúc' }, { title: 'Nếu yêu cầu sửa', dataIndex: 'reject_key', render: (_, row) => row.kind === 'REVIEW' ? steps.find(s => s.step_key === row.reject_key)?.label || 'Chưa chọn' : '—' }, { title: 'Email tự động', dataIndex: 'email_enabled', render: value => <Tag color={value === false ? 'default' : 'green'}>{value === false ? 'Tắt' : 'Bật'}</Tag> }, { title: 'Thao tác', render: (_, row, i) => draft && <Space><Button permission={workflowPermissions.update} size="small" disabled={i <= 1} onClick={() => move(i, -1)}>↑</Button><Button permission={workflowPermissions.update} size="small" disabled={i === 0 || i === steps.length - 1} onClick={() => move(i, 1)}>↓</Button><Button permission={workflowPermissions.update} action="edit" size="small" onClick={() => edit(i)}>Sửa</Button><Button permission={workflowPermissions.update} action="delete" size="small" danger disabled={i === 0} onClick={() => setSteps(steps.filter(s => s !== row).map((s, n) => ({ ...s, sort_order: n + 1 })))}>Bỏ</Button></Space> }]} />
    <Modal title={createSourceId ? 'Sao chép quy trình' : 'Tạo quy trình mới'} open={createOpen} confirmLoading={creating} closable={!creating} maskClosable={!creating} keyboard={!creating} cancelButtonProps={{ disabled: creating }} okButtonProps={{ disabled: !can(workflowPermissions.create) }} onCancel={() => { if (!creating) setCreateOpen(false) }} onOk={() => createForm.submit()} okText="Tạo bản nháp" cancelText="Hủy">
      <Form form={createForm} layout="vertical" onFinish={createDraft}>
        <Form.Item name="name" label="Tên quy trình" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên quy trình' }]}>
          <Input autoFocus disabled={creating} placeholder="Nhập tên quy trình" />
        </Form.Item>
      </Form>
    </Modal>
    <Modal title={editing === null ? 'Bước mới' : 'Sửa bước'} open={editorOpen} okButtonProps={{ disabled: !ready || !can(workflowPermissions.update) }} onCancel={() => setEditorOpen(false)} onOk={() => void form.submit()} okText="Áp dụng"><Form form={form} layout="vertical" onFinish={saveStep}><Form.Item name="step_key" label="Mã bước" rules={[{ required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{1,59}$/ }]}><Input disabled={editing === 0} /></Form.Item><Form.Item name="label" label="Tên bước" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="kind" label="Loại bước" rules={[{ required: true }]}><Select options={Object.entries(stepKinds).map(([value,label]) => ({ value, label }))} /></Form.Item><Form.Item name="assignee_role" label="Người xử lý" rules={[{ required: true }]}><Select options={Object.entries(stepRoles).map(([value,label]) => ({ value, label }))} /></Form.Item><Form.Item name="next_key" label="Sau khi hoàn thành" extra="Để trống để chuyển sang bước tiếp theo trong danh sách"><Select allowClear options={[...steps.filter(s => s.step_key !== steps[editing ?? -1]?.step_key).map(s => ({ value: s.step_key, label: s.label })), { value: 'end', label: 'Kết thúc' }]} /></Form.Item><Form.Item name="reject_key" label="Nếu yêu cầu sửa (chỉ cho bước duyệt)"><Select allowClear options={steps.map(s => ({ value: s.step_key, label: s.label }))} /></Form.Item><Form.Item name="email_enabled" label="Gửi email thông báo" valuePropName="checked" extra="Áp dụng cho email giao việc, phản hồi và nhắc hạn của bước này. Thông báo trong ứng dụng vẫn hoạt động."><Switch checkedChildren="Bật" unCheckedChildren="Tắt" /></Form.Item><Form.Item name="due_days" label="Số ngày xử lý"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Form></Modal>
  </ManagementWorkspace>
}
