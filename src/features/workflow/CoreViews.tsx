import { ErrorState } from '@/components/ui'
import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Card, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Tag } from '@/components/ui'
import { FilterField, ManagementWorkspace, SimpleDataTable, singleRowSelection } from '@/components/ui'
import dayjs from 'dayjs'
import { workflowService, type AcademicYear, type OverdueTask, type Round, type RoundLecturer, type Semester, type StepWindow, type WorkflowStep, type WorkflowTemplate } from '@/services/api/workflowService'
import { RegistrationOverview, roundOptionLabel } from './RegistrationOverview'
import type { User } from '@/features/auth/types'

const err = (error: unknown) => (error as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const date = (value?: string) => value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'

export function OverdueView() {
  const [items, setItems] = useState<OverdueTask[]>([])
  const [error, setError] = useState('')
  const load = async () => { try { setItems(await workflowService.core.overdue()); setError('') } catch (e) { setError(err(e)) } }
  useEffect(() => { void load() }, [])
  return <ManagementWorkspace title="Hồ sơ trễ hạn" description="Các tác vụ Flowable đã quá hạn theo số ngày xử lý của phiên bản quy trình đang chạy." actions={[{ key: 'refresh', content: <Button action="refresh" onClick={() => void load()}>Làm mới</Button> }]}>{error && <ErrorState message={error} />}<SimpleDataTable<OverdueTask> rowKey="task_id" dataSource={items} columns={[{ title: 'Đề tài', dataIndex: 'title' }, { title: 'Sinh viên', dataIndex: 'student_name' }, { title: 'GVHD', dataIndex: 'lecturer_name' }, { title: 'Bước quá hạn', dataIndex: 'task_name' }, { title: 'Hạn xử lý', dataIndex: 'due_date', render: date }]} /></ManagementWorkspace>
}

export function RoundManagementView({ section = 'rounds' }: { section?: 'years' | 'semesters' | 'rounds' }) {
  const { message } = App.useApp()
  const [years, setYears] = useState<AcademicYear[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [rounds, setRounds] = useState<Round[]>([])
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([])
  const [selected, setSelected] = useState<Round | null>(null)
  const [lecturers, setLecturers] = useState<RoundLecturer[]>([])
  const [windows, setWindows] = useState<StepWindow[]>([])
  const [roundSteps, setRoundSteps] = useState<WorkflowStep[]>([])
  const [windowOpen, setWindowOpen] = useState(false)
  const [windowForm] = Form.useForm()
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
    const template = templates.find(t => t.process_definition_id === selected?.workflow_definition_id)
    if (!template) { setRoundSteps([]); return }
    void workflowService.core.steps(template.id).then(setRoundSteps).catch(e => message.error(err(e)))
  }, [selected?.workflow_definition_id, templates, message])
  const choose = async (round: Round) => { setSelected(round); try { const [l,w]=await Promise.all([workflowService.core.lecturers(round.id),workflowService.core.windows(round.id)]); setLecturers(l); setWindows(w) } catch (e) { message.error(err(e)) } }
  const open = (next: typeof mode, round?: Round) => {
    form.resetFields(); setMode(next); setEditingRoundId(next === 'round' && round ? round.id : null)
    if (round) form.setFieldsValue({ ...round, registrationOpensAt: round.registration_opens_at ? dayjs(round.registration_opens_at) : null, registrationClosesAt: round.registration_closes_at ? dayjs(round.registration_closes_at) : null, semesterId: round.semester_id })
  }
  const save = async (v: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (mode === 'year') await workflowService.core.addYear(String(v.code), Number(v.startYear))
      if (mode === 'semester') await workflowService.core.addSemester(String(v.academicYearId), Number(v.number))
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
  const assign = async (templateId: string) => {
    if (!selected) return
    try {
      await workflowService.core.assign(selected.id, templateId)
      const [updatedRounds, steps] = await Promise.all([workflowService.core.rounds(), workflowService.core.steps(templateId)])
      setRounds(updatedRounds)
      setSelected(updatedRounds.find(round => round.id === selected.id) || selected)
      setRoundSteps(steps)
      message.success('Đã áp dụng quy trình cho đợt')
    }
    catch (e) { message.error(err(e)) }
  }
  const saveWindow = async (v: { stepKey: string; opensAt: dayjs.Dayjs; closesAt: dayjs.Dayjs }) => {
    if (!selected) return
    try { await workflowService.core.saveWindow(selected.id, { stepKey: v.stepKey, opensAt: v.opensAt.toISOString(), closesAt: v.closesAt.toISOString() }); setWindows(await workflowService.core.windows(selected.id)); setWindowOpen(false); message.success('Đã lưu mốc thời gian') }
    catch (e) { message.error(err(e)) }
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
  const semesterOptions = semesters.map(s => ({ value: s.id, label: `${s.academic_year_code} - HK${s.number}`, disabled: rounds.some(r => r.semester_id === s.id && r.id !== editingRoundId) }))
  return <ManagementWorkspace title={section === 'years' ? 'Năm học' : section === 'semesters' ? 'Học kỳ' : 'Đợt ĐATN'} description="Mỗi học kỳ chỉ có một đợt ĐATN. Đóng đợt ngừng tiếp nhận đăng ký mới; hồ sơ đã đăng ký vẫn được xử lý." loading={loading} scrollBody actions={[
      { key: 'add', content: <Button action="add" type="primary" disabled={saving || loading} onClick={() => open(section === 'years' ? 'year' : section === 'semesters' ? 'semester' : 'round')}>Thêm mới</Button> },
      ...(section === 'rounds' ? [
        { key: 'edit', content: <Button action="edit" disabled={!selected || saving || loading} onClick={() => selected && open('round', selected)}>Chỉnh sửa</Button> },
        { key: 'status', content: <Popconfirm title={selected?.active ? 'Đóng đợt và ngừng tiếp nhận đăng ký mới?' : 'Mở lại đợt ĐATN?'} onConfirm={() => void toggleRound()}><Button action={selected?.active ? 'lock' : 'unlock'} disabled={!selected || saving || loading} loading={saving}>{selected?.active ? 'Đóng đợt' : 'Mở đợt'}</Button></Popconfirm> },
      ] : []),
    ]}>
    {error && <ErrorState message={error} />}
    {section === 'years' && <SimpleDataTable<AcademicYear> rowKey="id" dataSource={years} columns={[{ title: 'Năm học', dataIndex: 'code' }, { title: 'Bắt đầu', dataIndex: 'start_year' }, { title: 'Kết thúc', dataIndex: 'end_year' }]} />}
    {section === 'semesters' && <SimpleDataTable<Semester> rowKey="id" dataSource={semesters} columns={[{ title: 'Năm học', dataIndex: 'academic_year_code' }, { title: 'Học kỳ', dataIndex: 'number' }]} />}
    {section === 'rounds' && <>
      <SimpleDataTable<Round> rowKey="id" dataSource={rounds} {...singleRowSelection<Round>({ selectedKey: selected?.id, label: round => `Chọn đợt ${round.name}`, onSelect: round => void choose(round) })} columns={[{ title: 'Đợt', dataIndex: 'name' }, { title: 'Mã', dataIndex: 'code' }, { title: 'Năm học', dataIndex: 'academic_year_code' }, { title: 'Học kỳ', dataIndex: 'semester_number' }, { title: 'Mở đăng ký', dataIndex: 'registration_opens_at', render: date }, { title: 'Đóng đăng ký', dataIndex: 'registration_closes_at', render: date }, { title: 'Trạng thái', dataIndex: 'active', render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? 'Đang mở' : 'Đã đóng'}</Tag> }]} />
      {selected && <Card title={`Thiết lập đợt: ${selected.name}`} extra={<Space><Button action="edit" onClick={() => open('round', selected)}>Sửa đợt</Button><Button action="add" onClick={() => open('lecturer')}>Thêm giảng viên</Button></Space>}>
        <Space style={{ marginBottom: 16 }}>Quy trình: <Select style={{ minWidth: 300 }} placeholder="Chọn phiên bản đã công bố" value={templates.find(t => t.process_definition_id === selected.workflow_definition_id)?.id} options={templates.filter(t => t.status === 'PUBLISHED').map(t => ({ value: t.id, label: `${t.name} (v${t.version})` }))} onChange={id => void assign(id)} /></Space>
        {!selected.workflow_definition_id && <Alert type="info" showIcon title="Chọn một quy trình đã công bố ở trên để thiết lập mốc mở/đóng cho từng bước nộp." style={{ marginBottom: 16 }} />}
        <div style={{ height: 300 }}><SimpleDataTable<RoundLecturer> rowKey="id" dataSource={lecturers} columns={[{ title: 'Giảng viên', dataIndex: 'full_name' }, { title: 'Email liên hệ', dataIndex: 'email' }, { title: 'Điện thoại', dataIndex: 'phone', render: value => value || '—' }, { title: 'Định hướng đề tài', dataIndex: 'orientation' }, { title: 'Thao tác', render: (_, row) => <Popconfirm title="Bỏ giảng viên khỏi đợt?" onConfirm={async () => { try { await workflowService.core.removeLecturer(selected.id, row.lecturer_id); setLecturers(await workflowService.core.lecturers(selected.id)) } catch (e) { message.error(err(e)) } }}><Button action="delete" danger size="small">Bỏ</Button></Popconfirm> }]} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}><strong>Mốc mở/đóng từng bước nộp</strong><Button action="calendar" disabled={!selected.workflow_definition_id} onClick={() => { windowForm.resetFields(); setWindowOpen(true) }}>Thiết lập mốc</Button></div>
        <div style={{ height: 300 }}><SimpleDataTable<StepWindow> rowKey="id" dataSource={windows} columns={[{ title: 'Bước', dataIndex: 'step_key', render: key => roundSteps.find(s => s.step_key === key)?.label || key }, { title: 'Mở', dataIndex: 'opens_at', render: date }, { title: 'Đóng', dataIndex: 'closes_at', render: date }, { title: 'Thao tác', render: (_, row) => <Button action="edit" size="small" onClick={() => { windowForm.setFieldsValue({ stepKey: row.step_key, opensAt: dayjs(row.opens_at), closesAt: dayjs(row.closes_at) }); setWindowOpen(true) }}>Sửa</Button> }]} /></div>
      </Card>}
    </>}
    <Modal title={mode === 'year' ? 'Thêm năm học' : mode === 'semester' ? 'Thêm học kỳ' : mode === 'lecturer' ? 'Giảng viên tham gia' : 'Đợt ĐATN'} open={!!mode} confirmLoading={saving} onCancel={() => setMode(null)} onOk={() => void form.submit()} okText="Lưu" destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save}>
        {mode === 'year' && <><Form.Item name="code" label="Mã năm học (VD: 2026-2027)" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="startYear" label="Năm bắt đầu" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={2020} max={2100} /></Form.Item></>}
        {mode === 'semester' && <><Form.Item name="academicYearId" label="Năm học" rules={[{ required: true }]}><Select options={years.map(y => ({ value: y.id, label: y.code }))} /></Form.Item><Form.Item name="number" label="Học kỳ" rules={[{ required: true }]}><Select options={[1, 2, 3].map(n => ({ value: n, label: `Học kỳ ${n}` }))} /></Form.Item></>}
        {mode === 'round' && <><Form.Item name="code" label="Mã đợt" rules={[{ required: true }]}><Input disabled={!!editingRoundId} maxLength={100} /></Form.Item><Form.Item name="name" label="Tên đợt" rules={[{ required: true, whitespace: true }]}><Input maxLength={150} /></Form.Item><Form.Item name="semesterId" label="Học kỳ" extra="Học kỳ đã có đợt ĐATN sẽ không thể chọn để tạo thêm đợt." rules={[{ required: true }]}><Select options={semesterOptions} /></Form.Item><Form.Item name="registrationOpensAt" label="Mở đăng ký" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item><Form.Item name="registrationClosesAt" label="Đóng đăng ký" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item><Form.Item name="active" label="Trạng thái" initialValue={true}><Select options={[{ value: true, label: 'Đang mở' }, { value: false, label: 'Đã đóng' }]} /></Form.Item></>}
        {mode === 'lecturer' && <><Form.Item name="lecturerId" label="Giảng viên" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} — ${c.email}` }))} /></Form.Item><Form.Item name="orientation" label="Định hướng đề tài"><Input.TextArea rows={3} /></Form.Item></>}
      </Form>
    </Modal>
    <Modal title="Mốc thời gian bước nộp" open={windowOpen} onCancel={() => setWindowOpen(false)} onOk={() => void windowForm.submit()} okText="Lưu"><Form form={windowForm} layout="vertical" onFinish={saveWindow}><Form.Item name="stepKey" label="Bước nộp" rules={[{ required: true }]}><Select options={roundSteps.filter(s => s.kind === 'SUBMIT').map(s => ({ value: s.step_key, label: s.label }))} /></Form.Item><Form.Item name="opensAt" label="Mở từ" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item><Form.Item name="closesAt" label="Đóng lúc" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Form></Modal>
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
  const { message } = App.useApp()
  const [rounds, setRounds] = useState<Round[]>([])
  const [roundId, setRoundId] = useState<string>()
  const [lecturers, setLecturers] = useState<RoundLecturer[]>([])
  const [candidates, setCandidates] = useState<{ id: string; full_name: string; username: string }[]>([])
  const [registeredThesis, setRegisteredThesis] = useState<import('@/services/api/workflowService').Thesis>()
  const [members, setMembers] = useState<import('@/services/api/workflowService').ThesisMember[]>([])
  const [decisions, setDecisions] = useState<import('@/services/api/workflowService').Feedback[]>([])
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
        const openRounds = r.filter(x => x.active)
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
        const available = (await workflowService.core.rounds()).filter(r => r.active)
        if (active) { setRounds(available); setRoundId(available[0]?.id) }
      } catch (e) { if (active) setError(err(e)) }
    }
    void checkOpenRounds()
    const timer = window.setInterval(() => void checkOpenRounds(), 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [roundId, refreshKey])
  useEffect(() => {
    if (!roundId) return
    let active = true
    const refresh = async (showLoading = false) => {
      if (showLoading) setLoading(true)
      try {
        const [result, currentRounds] = await Promise.all([workflowService.theses.search({ phaseId: roundId, studentId: String(currentUser.id), page: 1, size: 20 }), workflowService.core.rounds()])
        if (!active) return
        const openRounds = currentRounds.filter(r => r.active)
        setRounds(openRounds)
        if (!openRounds.some(r => r.id === roundId)) {
          setRoundId(openRounds[0]?.id)
          setRegisteredThesis(undefined); setMembers([]); setDecisions([]); form.resetFields()
          return
        }
        const thesis = result.content[0]
        setRegisteredThesis(thesis)
        if (thesis) {
          const [group, feedback] = await Promise.all([workflowService.theses.members(thesis.id), workflowService.theses.feedback(thesis.id)])
          if (active) { setMembers(group); setDecisions(feedback.filter(d => d.step_key === 'confirmGuidance')) }
        } else { setMembers([]); setDecisions([]) }
        if (active) setError('')
      } catch (e) { if (active) setError(err(e)) }
      finally { if (active && showLoading) setLoading(false) }
    }
    void refresh(true)
    void Promise.all([workflowService.core.lecturers(roundId), workflowService.core.studentCandidates(roundId)])
      .then(([l, c]) => { if (active) { setLecturers(l); setCandidates(c) } }).catch(e => { if (active) setError(err(e)) })
    const onFocus = () => void refresh()
    const timer = window.setInterval(() => { setNow(Date.now()); void refresh() }, 30_000)
    window.addEventListener('focus', onFocus)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [roundId, currentUser.id, refreshKey])
  const round = rounds.find(r => r.id === roundId)
  const registrationOpen = !!round?.active && !!round.registration_opens_at && !!round.registration_closes_at && now >= new Date(round.registration_opens_at).getTime() && now <= new Date(round.registration_closes_at).getTime()
  const rejected = registeredThesis?.currentStatus === 'GUIDANCE_REJECTED'
  const canRetry = rejected && registeredThesis.student?.id === String(currentUser.id)
  const submit = async (values: { title: string; lecturerId: string; partnerStudentId?: string }) => {
    if (!roundId) return
    setSaving(true)
    try {
      const thesis = canRetry && registeredThesis ? await workflowService.theses.retryRegistration(registeredThesis.id, values.title, values.lecturerId)
        : await workflowService.theses.create({ ...values, studentId: String(currentUser.id), phaseId: roundId })
      setRegisteredThesis(thesis); message.success('Đã gửi đăng ký, chờ giảng viên xác nhận'); form.resetFields(); setRefreshKey(k => k + 1)
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  return <ManagementWorkspace title="Đăng ký đề tài" loading={loading} scrollBody
    filters={<FilterField label="Đợt ĐATN" htmlFor="proposal-round"><Select id="proposal-round" value={roundId} options={rounds.map(r => ({ value: r.id, label: roundOptionLabel(r) }))} onChange={id => { setRoundId(id); setRegisteredThesis(undefined); setLecturers([]); setCandidates([]); form.resetFields() }} /></FilterField>}
    actions={[{ key: 'refresh', content: <Button action="refresh" onClick={() => setRefreshKey(k => k + 1)}>Cập nhật trạng thái</Button> }]}>
    {error && <ErrorState message={error} />}
    {!round && !loading && <Alert type="info" showIcon title="Hiện chưa có đợt ĐATN đang mở" description="Bạn có thể đăng ký khi admin mở đợt. Hồ sơ đã đăng ký trước đây được lưu tại Hồ sơ đồ án của tôi." />}
    {round && <Alert showIcon type={round.active ? 'info' : 'warning'} title={round.active ? 'Đợt ĐATN đang mở' : 'Đợt ĐATN đã đóng'} description={round.active ? `Thời gian đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}. ${registrationOpen ? 'Đang tiếp nhận đăng ký.' : 'Hiện ngoài thời gian tiếp nhận đăng ký.'}` : 'Ngừng tiếp nhận đăng ký mới. Bạn vẫn xem được hồ sơ và theo dõi xử lý đăng ký đã gửi.'} />}
    {registeredThesis && <RegistrationOverview thesis={registeredThesis} roundName={round?.name} roundActive={round?.active} members={members} decisions={decisions} />}
    {round && (!registeredThesis || canRetry) && <Card title={canRetry ? 'Gửi lại đăng ký' : 'Thông tin đăng ký'}>
      {round && <Alert type={registrationOpen ? 'info' : 'warning'} showIcon title={registrationOpen ? `Đang mở đăng ký đến ${date(round.registration_closes_at)}` : `Mốc đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}`} style={{ marginBottom: 16 }} />}
      {canRetry && <p>Bạn có thể chọn lại giảng viên và tên đề tài. Thành viên nhóm được giữ theo đăng ký ban đầu.</p>}
      <Form form={form} layout="vertical" onFinish={submit} style={{ maxWidth: 700 }}>
        <Form.Item name="lecturerId" label="Giảng viên hướng dẫn" rules={[{ required: true }]}><Select disabled={!registrationOpen} options={lecturers.filter(l => l.active).map(l => ({ value: l.lecturer_id, label: `${l.full_name} — ${l.orientation || 'Chưa có định hướng'}` }))} /></Form.Item>
        {!canRetry && <Form.Item name="partnerStudentId" label="Sinh viên cùng nhóm (không bắt buộc)"><Select allowClear showSearch optionFilterProp="label" disabled={!registrationOpen} placeholder="Chọn thêm tối đa 1 sinh viên" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} (${c.username})` }))} /></Form.Item>}
        <Form.Item name="title" label="Tên đề tài" rules={[{ required: true, whitespace: true }]}><Input disabled={!registrationOpen} maxLength={255} /></Form.Item>
        <Button action="send" type="primary" htmlType="submit" disabled={!registrationOpen} loading={saving}>{canRetry ? 'Gửi lại đăng ký' : 'Gửi đăng ký'}</Button>
      </Form>
    </Card>}
  </ManagementWorkspace>
}

export function WorkflowEditorView() {
  const { message } = App.useApp()
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([])
  const [selected, setSelected] = useState<WorkflowTemplate>()
  const [steps, setSteps] = useState<WorkflowStep[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [form] = Form.useForm()
  const [error, setError] = useState('')
  const load = async () => { try { const t = await workflowService.core.templates(); setTemplates(t); setSelected(current => t.find(x => x.id === current?.id) || t[0]); setError('') } catch (e) { setError(err(e)) } }
  useEffect(() => { void load() }, [])
  const selectedId = selected?.id
  useEffect(() => { if (selectedId) void workflowService.core.steps(selectedId).then(setSteps).catch(e => setError(err(e))) }, [selectedId])
  const edit = (index: number | null) => { setEditing(index); setEditorOpen(true); form.setFieldsValue(index === null ? { step_key: '', label: '', kind: 'TASK', assignee_role: 'LECTURER' } : steps[index]) }
  const saveStep = (value: WorkflowStep) => {
    setSteps(old => { const next = [...old]; if (editing === null) next.push(value); else next[editing] = value; return next.map((s, i) => ({ ...s, sort_order: i + 1 })) }); setEditorOpen(false); form.resetFields()
  }
  const move = (index: number, delta: number) => setSteps(old => { const next = [...old]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; return next.map((s, i) => ({ ...s, sort_order: i + 1 })) })
  const clone = async () => { try { const id = await workflowService.core.draft(`Bản sao ${selected?.name || 'quy trình'}`, selected?.id); await load(); setSelected((await workflowService.core.templates()).find(t => t.id === id)); message.success('Đã tạo bản nháp') } catch (e) { message.error(err(e)) } }
  const save = async () => { if (!selected) return; try { await workflowService.core.saveSteps(selected.id, steps); message.success('Đã lưu bước quy trình') } catch (e) { message.error(err(e)) } }
  const publish = async () => { if (!selected) return; try { await workflowService.core.saveSteps(selected.id, steps); await workflowService.core.publish(selected.id); message.success('Đã công bố phiên bản Flowable'); await load() } catch (e) { message.error(err(e)) } }
  const draft = selected?.status === 'DRAFT'
  return <ManagementWorkspace title="Cấu hình quy trình" description="Thêm, bỏ hoặc sắp xếp bước trong bản nháp. Công bố sẽ tạo phiên bản Flowable mới; hồ sơ đang chạy giữ nguyên phiên bản cũ." scrollBody filters={<FilterField label="Phiên bản quy trình" htmlFor="workflow-template"><Select id="workflow-template" value={selected?.id} options={templates.map(t => ({ value: t.id, label: `${t.name} (v${t.version}, ${t.status})` }))} onChange={id => setSelected(templates.find(t => t.id === id))} /></FilterField>} actions={[{ key: 'clone', content: <Button action="copy" onClick={() => void clone()}>Tạo bản nháp từ phiên bản này</Button> }, ...(draft ? [{ key: 'add', content: <Button action="add" onClick={() => edit(null)}>Thêm bước</Button> }, { key: 'save', content: <Button action="save" onClick={() => void save()}>Lưu thay đổi</Button> }, { key: 'publish', content: <Popconfirm title="Công bố phiên bản quy trình này?" onConfirm={() => void publish()}><Button action="publish" type="primary">Công bố</Button></Popconfirm> }] : [])]}>
    {error && <ErrorState message={error} />}
    <SimpleDataTable<WorkflowStep> rowKey="step_key" dataSource={steps} columns={[{ title: 'Thứ tự', dataIndex: 'sort_order', width: 75 }, { title: 'Bước', dataIndex: 'label' }, { title: 'Loại', dataIndex: 'kind' }, { title: 'Người xử lý', dataIndex: 'assignee_role' }, { title: 'Số ngày xử lý', dataIndex: 'due_days', render: v => v ?? '—' }, { title: 'Thao tác', render: (_, row, i) => draft && <Space><Button size="small" disabled={i === 0} onClick={() => move(i, -1)}>↑</Button><Button size="small" disabled={i === steps.length - 1} onClick={() => move(i, 1)}>↓</Button><Button action="edit" size="small" onClick={() => edit(i)}>Sửa</Button><Button action="delete" size="small" danger disabled={i < 2} onClick={() => setSteps(steps.filter(s => s !== row).map((s, n) => ({ ...s, sort_order: n + 1 })))}>Bỏ</Button></Space> }]} />
    <Modal title={editing === null ? 'Bước mới' : 'Sửa bước'} open={editorOpen} onCancel={() => setEditorOpen(false)} onOk={() => void form.submit()} okText="Áp dụng"><Form form={form} layout="vertical" onFinish={saveStep}><Form.Item name="step_key" label="Mã bước" rules={[{ required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{1,59}$/ }]}><Input disabled={editing === 0 || editing === 1} /></Form.Item><Form.Item name="label" label="Tên bước" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="kind" label="Loại bước" rules={[{ required: true }]}><Select options={['SUBMIT', 'REVIEW', 'TASK'].map(x => ({ value: x, label: x }))} /></Form.Item><Form.Item name="assignee_role" label="Người xử lý" rules={[{ required: true }]}><Select options={['STUDENT', 'LECTURER', 'FACULTY_STAFF', 'COMMITTEE'].map(x => ({ value: x, label: x }))} /></Form.Item><Form.Item name="due_days" label="Số ngày xử lý"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Form></Modal>
  </ManagementWorkspace>
}
