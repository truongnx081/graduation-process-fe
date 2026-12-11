import { warmProposalPdf } from './documentExport'
import { workflowPermissions } from './WorkflowEditor.permissions'
import { thesisPermissions } from './Thesis.permissions'
import { taskPermissions } from './Task.permissions'
import { calendarPermissions } from '@/features/workflow/AcademicCalendar.permissions'
import { roundPermissions } from '@/features/workflow/RoundManagement.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { ErrorState } from '@/components/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, App, Button, Card, Collapse, DatePicker, Descriptions, Form, FormDrawer, Input, InputNumber, Modal, Popconfirm, Radio, Select, Space, Steps, Switch, Tag } from '@/components/ui'
import { FormGrid, DeadlineIndicator, FilterField, ManagementWorkspace, RichTextEditor, SimpleDataTable, singleRowSelection } from '@/components/ui'
import dayjs from 'dayjs'
import { workflowService, type AcademicYear, type OverdueTask, type Round, type Task, type RoundLecturer, type Semester, type DocumentTemplate, type StepConfig, type StepField, type WorkflowStep, type WorkflowTemplate } from '@/services/api/workflowService'
import { ProposalWorkspace } from './ProposalWorkspace'
import { DynamicStepForm, FieldInput } from './DynamicStepForm'
import { TemplatePreviewModal } from './TemplatePreview'
import type { FlowDetail } from './WorkflowFlowChart'
import { WorkflowDiagram } from './WorkflowDiagram'
import { outsideCalendarDay, validateCalendarTime } from './calendarDateRange'
import { RegistrationOverview, roundOptionLabel } from './RegistrationOverview'
import type { User } from '@/features/auth/types'

const err = (error: unknown) => (error as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const date = (value?: string) => value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'
/** Optional step modules: each implies a step kind and a pass rule. Steps without a module keep the original behaviour. */
const stepModules: Record<string, { label: string; kind: 'SUBMIT' | 'REVIEW'; hint: string }> = {
  SUBMIT_FILE: { label: 'Nộp file PDF', kind: 'SUBMIT', hint: 'Sinh viên nộp file là qua bước. Bắt buộc có bước duyệt liền sau.' },
  REVIEW_FEEDBACK: { label: 'Không cần duyệt', kind: 'REVIEW', hint: 'Người xử lý chỉ cần phản hồi: nhấn là qua bước tiếp theo, kể cả khi yêu cầu sửa (không lùi lại).' },
  REVIEW_APPROVAL: { label: 'Phải duyệt', kind: 'REVIEW', hint: 'Phải đạt mới qua bước tiếp theo; nếu chưa đạt thì lùi về bước chọn ở ô "Nếu yêu cầu sửa".' },
}
/** The two stages of a process: getting the proposal approved, then doing the thesis. */
const stepPhases: Record<'APPROVAL' | 'EXECUTION', string> = { APPROVAL: 'Đăng ký đề tài', EXECUTION: 'Thực hiện đồ án' }
type StepPhase = keyof typeof stepPhases
/** Steps saved without a phase keep the original rule: everything up to the guidance confirmation is the approval stage. */
const phaseOf = (step: WorkflowStep, list: WorkflowStep[]): StepPhase => {
  if (step.phase) return step.phase
  const boundary = list.findIndex(item => item.step_key === 'confirmGuidance')
  return boundary >= 0 && list.indexOf(step) > boundary ? 'EXECUTION' : 'APPROVAL'
}
/** How a review step lets the flow go on. Steps saved before modules existed are read from their branches. */
const reviewModuleOf = (step: WorkflowStep, list: WorkflowStep[]): 'REVIEW_FEEDBACK' | 'REVIEW_APPROVAL' => {
  const configured = parseConfig(step.config).reviewMode
  if (configured) return configured === 'FEEDBACK' ? 'REVIEW_FEEDBACK' : 'REVIEW_APPROVAL'
  if (step.module_type === 'REVIEW_FEEDBACK' || step.module_type === 'REVIEW_APPROVAL') return step.module_type
  const index = list.indexOf(step)
  const next = step.next_key || list[index + 1]?.step_key || 'end'
  return step.reject_key && step.reject_key === next ? 'REVIEW_FEEDBACK' : 'REVIEW_APPROVAL'
}
/** The registration fields the proposal submit API understands: tag in the step settings -> form field. */
const REGISTRATION_FIELDS: Record<string, { name: keyof { title: string; titleEn: string; lecturerId: string; partnerStudentId: string; proposalContent: string }; alwaysRequired: boolean; text: boolean; optionalHint?: boolean; /** A default field of the first step: always present, cannot be removed or retyped. */ locked: boolean }> = {
  title: { name: 'title', alwaysRequired: true, text: true, locked: true },
  title_en: { name: 'titleEn', alwaysRequired: true, text: true, locked: true },
  supervisor: { name: 'lecturerId', alwaysRequired: true, text: false, locked: true },
  student2: { name: 'partnerStudentId', alwaysRequired: false, text: false, optionalHint: true, locked: true },
  // Optional and removable: the proposal text can be left out of the registration form entirely.
  content: { name: 'proposalContent', alwaysRequired: false, text: false, locked: false },
}
const fieldSources: Record<string, string> = { STATIC: 'Danh sách tự nhập', LECTURERS: 'Giảng viên tham gia đợt', STUDENTS: 'Sinh viên của đợt (chưa có nhóm)' }
/** Choices the registration form fills from the system itself, so their source is not changeable. */
const SYSTEM_SOURCED_TAGS = ['supervisor', 'student2']
const fieldTypes: Record<string, string> = { text: 'Một dòng', textarea: 'Nhiều dòng', richtext: 'Văn bản định dạng', table: 'Bảng', date: 'Ngày', select: 'Lựa chọn', file: 'File đính kèm' }
const parseConfig = (raw?: string | null): StepConfig => { try { return raw ? JSON.parse(raw) as StepConfig : {} } catch { return {} } }
/** What the built-in steps already do, shown as the starting point until a template saves its own settings for the step. */
const PROPOSAL_DOCUMENT_STEPS = ['submitProposal', 'reviewProposal', 'reviseProposal', 'advisorSignature', 'submitSignedProposal', 'facultyFinalApproval']
/** A readable tag from a label: no accents, lower case, letters/digits/underscore, never starting with a digit. */
const slugTag = (label?: string) => {
  const slug = (label ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return /^[0-9]/.test(slug) ? `f_${slug}` : slug
}
const TAG_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/
/** Older saved settings stored table columns as plain names; give them tags so the editor and templates agree. */
// Settings saved by older versions (or by hand through the API) may be incomplete, so never trust the shape.
const normalizeFields = (fields: StepField[] = []): StepField[] => fields.filter(field => field && typeof field === 'object').map(field => ({
  ...field,
  label: field.label ?? '',
  type: field.type ?? 'text',
  page: field.page,
  hint: field.hint,
  reviewerView: field.reviewerView,
  source: field.type === 'select' ? field.source ?? 'STATIC' : undefined,
  options: field.type === 'select' ? field.options ?? [] : undefined,
  tag: field.tag || slugTag(field.label),
  columns: Array.isArray(field.columns) ? field.columns.filter(Boolean).map(column => typeof column === 'string' ? { label: column, tag: slugTag(column) } : { label: column.label ?? '', tag: column.tag || slugTag(column.label) }) : undefined,
}))
const text = (label: string, tag: string, required = false): StepField => ({ label, tag, type: 'text', required })
const area = (label: string, tag: string, required = false): StepField => ({ label, tag, type: 'textarea', required })
const rich = (label: string, tag: string, required = false): StepField => ({ label, tag, type: 'richtext', required })
/** Tags a template can use that the system fills in itself (not typed by the student). */
const SYSTEM_TAGS: { tag: string; note: string }[] = [
  { tag: '{supervisor}', note: 'Giảng viên hướng dẫn' }, { tag: '{student1} {student2}', note: 'Họ tên - mã của sinh viên 1, 2' }, { tag: '{student1_name} {student2_name}', note: 'Họ tên sinh viên 1, 2' },
  { tag: '{#students}{name} {code}{/students}', note: 'Danh sách sinh viên của nhóm (tự lặp)' }, { tag: '{major}', note: 'Ngành đào tạo' }, { tag: '{round_name}', note: 'Tên đợt ĐATN' },
  { tag: '{start_date} {end_date}', note: 'Thời gian đợt' }, { tag: '{day} {month} {year}', note: 'Ngày lập' },
  { tag: '{%sign_lecturer}', note: 'Chữ ký giảng viên (hình)' }, { tag: '{%sign_student1} {%sign_student2}', note: 'Chữ ký sinh viên 1, 2 (hình)' }, { tag: '{#signers}{%sign}{/signers}', note: 'Chữ ký của người ký (tự lặp)' },
]
const BUILT_IN_FIELDS: Record<string, StepField[]> = {
  submitProposal: [{ ...text('Tên đề tài (tiếng Việt)', 'title', true), page: 1 }, { ...text('Tên đề tài (tiếng Anh)', 'title_en', true), page: 1 }, { label: 'Giảng viên hướng dẫn', tag: 'supervisor', type: 'select', source: 'LECTURERS', required: true, page: 1 }, { label: 'Sinh viên cùng nhóm', tag: 'student2', type: 'select', source: 'STUDENTS', page: 1 }, { ...rich('Nội dung đề cương', 'content'), page: 2 }],
  // The explanation sheet the student fills in when revising the proposal after feedback; rows repeat by themselves in the template.
  reviseProposal: [text('Tên đề tài (tiếng Việt)', 'title', true), text('Tên đề tài (tiếng Anh)', 'title_en', true), rich('Nội dung đề cương', 'content', true), { label: 'Bảng giải trình chỉnh sửa', tag: 'rows', type: 'table', required: true, hint: 'Mỗi ý Khoa yêu cầu một dòng. Ghi rõ đã chỉnh sửa gì; nếu không chỉnh sửa thì nêu lý do ở cột cuối. Bấm Thêm dòng để thêm ý.', columns: [{ label: 'Nội dung HĐ yêu cầu chỉnh sửa', tag: 'request' }, { label: 'Nội dung đã chỉnh sửa', tag: 'revised' }, { label: 'Lý do không chỉnh sửa', tag: 'reason' }] }],
  midtermReport: [area('Ghi chú gửi giảng viên', 'note')], finalReport: [area('Ghi chú gửi giảng viên', 'note')], submitCouncil: [area('Ghi chú gửi Hội đồng', 'note')],
  scheduleDefense: [{ label: 'Thời gian bảo vệ', tag: 'defense_at', type: 'date', required: true }, text('Phòng', 'room', true), text('Tên Hội đồng', 'council_name', true), area('Ghi chú', 'notes')],
}
/** What the built-in steps already do, shown as the starting point until a template saves its own settings for the step. */
const builtInConfig = (step: WorkflowStep): StepConfig => {
  const key = step.step_key
  return {
    requireUpload: ['midtermReport', 'finalReport', 'submitCouncil'].includes(key),
    pages: key === 'submitProposal' ? ['Thông tin đăng ký', 'Nội dung đề cương'] : [],
    signatureMode: key === 'advisorSignature' ? 'ACTOR' : key === 'submitSignedProposal' ? 'EACH_STUDENT' : 'NONE',
    fields: BUILT_IN_FIELDS[key] ?? (step.kind === 'REVIEW' ? [area('Nhận xét', 'comment')] : []),
    documents: [
      ...(PROPOSAL_DOCUMENT_STEPS.includes(key) ? [{ code: 'DECUONG' }] : []),
      ...(['reviseProposal', 'submitSignedProposal'].includes(key) ? [{ code: 'GIAITRINH_1', students: 1 as const }, { code: 'GIAITRINH_2', students: 2 as const }] : []),
    ],
  }
}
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
        { key: 'status', content: <Popconfirm destructive={!!selected?.active} disabled={!can(roundPermissions.update)} title={selected?.active ? 'Đóng đợt và ngừng tiếp nhận đăng ký mới?' : 'Mở lại đợt ĐATN?'} onConfirm={() => void toggleRound()}><Button permission={roundPermissions.update} action={selected?.active ? 'lock' : 'unlock'} disabled={!selected || saving || loading} loading={saving}>{selected?.active ? 'Đóng đợt' : 'Mở đợt'}</Button></Popconfirm> },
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
        <div style={{ height: 300 }}><SimpleDataTable<RoundLecturer> rowKey="id" dataSource={lecturers} columns={[{ title: 'Giảng viên', dataIndex: 'full_name' }, { title: 'Email liên hệ', dataIndex: 'email' }, { title: 'Điện thoại', dataIndex: 'phone', render: value => value || '—' }, { title: 'Định hướng đề tài', dataIndex: 'orientation' }, { title: 'Thao tác', render: (_, row) => <Popconfirm destructive disabled={!can(roundPermissions.delete)} title="Bỏ giảng viên khỏi đợt?" onConfirm={async () => { try { await workflowService.core.removeLecturer(selected.id, row.lecturer_id); setLecturers(await workflowService.core.lecturers(selected.id)) } catch (e) { message.error(err(e)) } }}><Button permission={roundPermissions.delete} action="delete" danger size="small">Bỏ</Button></Popconfirm> }]} /></div>
      </Card>}
    </>}
    <FormDrawer title={mode === 'year' ? 'Thêm năm học' : mode === 'semester' ? 'Thêm học kỳ' : mode === 'lecturer' ? 'Thêm giảng viên tham gia' : editingRoundId ? 'Sửa đợt ĐATN' : 'Thêm đợt ĐATN'} open={!!mode} saveDisabled={!can(mode === 'year' || mode === 'semester' ? calendarPermissions.create : editingRoundId ? roundPermissions.update : roundPermissions.create)} saving={saving} formId="round-form" onCancel={() => setMode(null)}>
      <Form id="round-form" form={form} layout="vertical" onFinish={save}>
        {mode === 'year' && <><Form.Item name="startsOn" label="Ngày bắt đầu" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item><Form.Item name="endsOn" label="Ngày kết thúc" dependencies={['startsOn']} rules={[{ required: true }, { validator: (_, value) => !value || !form.getFieldValue('startsOn') || (form.getFieldValue('startsOn') as dayjs.Dayjs).isBefore(value, 'day') ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu')) }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></>}
        {mode === 'semester' && <><Form.Item name="academicYearId" label="Năm học" rules={[{ required: true }]}><Select options={years.map(y => ({ value: y.id, label: y.code }))} /></Form.Item><Form.Item name="number" label="Học kỳ" rules={[{ required: true }]}><Select options={[1, 2, 3].map(n => ({ value: n, label: `Học kỳ ${n}` }))} /></Form.Item><Form.Item name="startsOn" label="Ngày bắt đầu" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item><Form.Item name="endsOn" label="Ngày kết thúc" dependencies={['startsOn']} rules={[{ required: true }, { validator: (_, value) => !value || !form.getFieldValue('startsOn') || (form.getFieldValue('startsOn') as dayjs.Dayjs).isBefore(value, 'day') ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu')) }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></>}
        {mode === 'round' && <><Form.Item name="code" label="Mã đợt" rules={[{ required: true }]}><Input disabled={!!editingRoundId} maxLength={100} /></Form.Item><Form.Item name="name" label="Tên đợt" rules={[{ required: true, whitespace: true }]}><Input maxLength={150} /></Form.Item><Form.Item name="semesterId" label="Học kỳ" extra="Học kỳ đã có đợt ĐATN sẽ không thể chọn để tạo thêm đợt." rules={[{ required: true }]}><Select options={semesterOptions} /></Form.Item><Form.Item name="registrationOpensAt" label="Mở đăng ký" dependencies={['semesterId']} rules={[{ required: true }, { validator: (_, value) => validateCalendarTime(value, selectedSemester?.starts_on, selectedSemester?.ends_on) }]}><DatePicker showTime disabled={!selectedSemester} disabledDate={value => outsideCalendarDay(value, selectedSemester?.starts_on, selectedSemester?.ends_on)} style={{ width: '100%' }} /></Form.Item><Form.Item name="registrationClosesAt" label="Đóng đăng ký" dependencies={['semesterId', 'registrationOpensAt']} rules={[{ required: true }, { validator: (_, value) => validateCalendarTime(value, selectedSemester?.starts_on, selectedSemester?.ends_on) }, { validator: (_, value) => !value || !form.getFieldValue('registrationOpensAt') || value.isAfter(form.getFieldValue('registrationOpensAt')) ? Promise.resolve() : Promise.reject(new Error('Ngày giờ đóng phải sau ngày giờ mở')) }]}><DatePicker showTime disabled={!selectedSemester} disabledDate={value => outsideCalendarDay(value, selectedSemester?.starts_on, selectedSemester?.ends_on)} style={{ width: '100%' }} /></Form.Item><Form.Item name="active" label="Trạng thái" initialValue={true}><Select options={[{ value: true, label: 'Đang mở' }, { value: false, label: 'Đã đóng' }]} /></Form.Item></>}
        {mode === 'lecturer' && <><Form.Item name="lecturerId" label="Giảng viên" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} — ${c.email}` }))} /></Form.Item><Form.Item name="orientation" label="Định hướng đề tài"><Input.TextArea rows={3} /></Form.Item></>}
      </Form>
    </FormDrawer>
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
  const [step, setStep] = useState(0)
  // A page is only mounted once the student gets there: the rich text editor reports an empty value as soon as it mounts,
  // which would show its "required" error before anything was typed.
  const [reachedPage, setReachedPage] = useState(0)
  type RegistrationValues = { title: string; titleEn?: string; lecturerId: string; partnerStudentId?: string; proposalContent?: string }
  /** The registration form as the step's settings describe it: which fields, in what order, on which page. */
  const registrationForm = useMemo(() => {
    const saved = parseConfig(workflowSteps.find(item => item.step_key === 'submitProposal')?.config)
    const base = builtInConfig({ step_key: 'submitProposal', label: '', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' })
    const configured = normalizeFields(saved.fields ?? base.fields)
    // The server always needs these, so they stay on the form even if the settings leave one out.
    const defaults = normalizeFields(base.fields)
    const known = REGISTRATION_FIELDS
    const fields = [...configured.filter(field => known[field.tag as string]), ...defaults.filter(field => REGISTRATION_FIELDS[field.tag as string]?.locked && !configured.some(item => item.tag === field.tag))]
    const extras = configured.filter(field => !known[field.tag as string] && field.type !== 'file')
    const titles = (saved.pages ?? base.pages ?? []).filter(Boolean)
    const pages = titles.length > 1 ? titles : []
    const pageOf = (field: StepField) => pages.length ? Math.min(Math.max(field.page ?? (field.tag === 'content' ? pages.length : 1), 1), pages.length) - 1 : 0
    return { fields, extras, pages, pageOf }
  }, [workflowSteps])
  const lastRegistrationPage = Math.max(registrationForm.pages.length - 1, 0)
  // Answers to the extra fields the process defines for this form (tag -> value); they travel with the registration.
  const [extraAnswers, setExtraAnswers] = useState<Record<string, unknown>>({})
  const missingExtra = (page?: number) => registrationForm.extras.find(field => field.required && (page === undefined || registrationForm.pageOf(field) === page) && (() => { const value = extraAnswers[field.tag as string]; return value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0) })())
  // Submit steps of the registration stage that are not the built-in proposal steps (for example ones added in the editor).
  const [stageOneTasks, setStageOneTasks] = useState<Task[]>([])
  const [stageOneTask, setStageOneTask] = useState<Task | null>(null)
  useEffect(() => {
    if (!registeredThesis?.processInstanceId) { setStageOneTasks([]); return }
    let active = true
    void workflowService.theses.tasks(registeredThesis.id).then(items => {
      if (active) setStageOneTasks(items.filter(task => task.kind === 'SUBMIT' && task.phase === 'APPROVAL' && !['submitProposal', 'reviseProposal', 'submitSignedProposal'].includes(task.taskDefinitionKey) && (task.canClaim || task.canComplete)))
    }).catch(() => undefined)
    return () => { active = false }
  }, [registeredThesis?.id, registeredThesis?.processInstanceId, registeredThesis?.currentStatus, refreshKey])
  const registrationFieldNames = (page: number) => registrationForm.fields.filter(field => registrationForm.pageOf(field) === page).map(field => REGISTRATION_FIELDS[field.tag as string].name)
  const goNext = async () => { try { await form.validateFields(registrationFieldNames(step)); const gap = missingExtra(step); if (gap) { message.error(`Cần nhập: ${gap.label}`); return }; setStep(current => Math.min(current + 1, lastRegistrationPage)); setReachedPage(current => Math.min(Math.max(current, step + 1), lastRegistrationPage)) } catch { /* the form shows what is missing */ } }
  const submit = async (values: RegistrationValues, proposalContent = '') => {
    if (!roundId) return
    if (!canRetry) { const gap = missingExtra(); if (gap) { message.error(`Cần nhập: ${gap.label}`); return } }
    setSaving(true)
    try {
      const thesis = canRetry && registeredThesis ? await workflowService.theses.retryRegistration(registeredThesis.id)
        : await workflowService.theses.create({ ...values, proposalContent, studentId: String(currentUser.id), phaseId: roundId, ...(Object.keys(extraAnswers).length ? { formData: extraAnswers } : {}) })
      warmProposalPdf(thesis.id)
      setRegisteredThesis(thesis); message.success(canRetry ? 'Đã xác nhận đăng ký giảng viên hướng dẫn' : 'Đã nộp đề cương, chờ Khoa kiểm tra'); form.resetFields(); setExtraAnswers({}); setStep(0); setReachedPage(0); setRefreshKey(k => k + 1)
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }
  const registrationItem = (field: StepField) => {
    const meta = REGISTRATION_FIELDS[field.tag as string]
    const required = meta.alwaysRequired || !!field.required
    const label = !required && meta.optionalHint ? `${field.label} (không bắt buộc)` : field.label
    const rules = required ? [{ required: true, whitespace: meta.text, message: `Vui lòng nhập ${field.label}` }] : []
    switch (field.tag) {
      case 'supervisor': return <Form.Item key={field.tag} name={meta.name} label={label} rules={rules}><Select disabled={!canSubmit} options={lecturers.filter(l => l.active).map(l => ({ value: l.lecturer_id, label: `${l.full_name} — ${l.orientation || 'Chưa có định hướng'}` }))} /></Form.Item>
      case 'student2': return <Form.Item key={field.tag} name={meta.name} label={label} rules={rules}><Select allowClear showSearch optionFilterProp="label" disabled={!registrationOpen} placeholder="Chọn thêm tối đa 1 sinh viên" options={candidates.map(c => ({ value: c.id, label: `${c.full_name} (${c.username})` }))} /></Form.Item>
      case 'content': return <Form.Item key={field.tag} name={meta.name} label={label} rules={rules}><RichTextEditor disabled={!canSubmit} placeholder="Mô tả mục tiêu, phạm vi, công nghệ, kế hoạch thực hiện... Có thể dùng danh sách và bảng." /></Form.Item>
      default: return <Form.Item key={field.tag} name={meta.name} label={label} rules={rules}><Input disabled={!canSubmit} maxLength={255} /></Form.Item>
    }
  }
  return <ManagementWorkspace title="Nộp đề cương đồ án" loading={loading} scrollBody>
    {error && <ErrorState message={error} />}
    {!round && !loading && <Alert type="info" showIcon title="Hiện chưa có đợt ĐATN đang mở" description="Bạn có thể đăng ký khi admin mở đợt. Hồ sơ đã đăng ký trước đây được lưu tại Hồ sơ đồ án của tôi." />}
    {rounds.length > 1 && <Form layout="vertical" style={{ maxWidth: 400 }}><Form.Item label="Đợt ĐATN"><Select value={roundId} options={rounds.map(r => ({ value: r.id, label: roundOptionLabel(r) }))} onChange={id => { setRoundId(id); setRegisteredThesis(undefined); setLecturers([]); setCandidates([]); form.resetFields(); setStep(0); setReachedPage(0) }} /></Form.Item></Form>}
    {round && <Alert showIcon type={round.active ? 'info' : 'warning'} title={round.active ? 'Đợt ĐATN đang mở' : 'Đợt ĐATN đã đóng'} description={round.active ? `Thời gian đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}. ${registrationOpen ? 'Đang tiếp nhận đăng ký.' : 'Hiện ngoài thời gian tiếp nhận đăng ký.'}` : 'Ngừng tiếp nhận đăng ký mới. Bạn vẫn xem được hồ sơ và theo dõi xử lý đăng ký đã gửi.'} />}
    {registeredThesis && <RegistrationOverview thesis={registeredThesis} roundName={round?.name} roundActive={round?.active} members={members} decisions={decisions} lastFeedback={lastFeedback} steps={workflowSteps} proposalPanelBelow />}
    {stageOneTasks.map(task => <Card key={task.id} size="small" title={task.name} style={{ marginBottom: 12 }}>
      <Button type="primary" onClick={() => setStageOneTask(task)}>Nộp bài</Button>
    </Card>)}
    <Modal open={!!stageOneTask} title={stageOneTask?.name} width={720} footer={null} destroyOnHidden onCancel={() => setStageOneTask(null)}>
      {stageOneTask && <DynamicStepForm task={stageOneTask} userId={String(currentUser.id)} onDone={() => { setStageOneTask(null); setRefreshKey(k => k + 1) }} />}
    </Modal>
    {registeredThesis && registeredThesis.processInstanceId && <ProposalWorkspace thesis={registeredThesis} userId={String(currentUser.id)} onChanged={() => setRefreshKey(k => k + 1)} />}
    {round && (!registeredThesis || canRetry) && <Card title={canRetry ? 'Xác nhận đăng ký giảng viên hướng dẫn' : 'Thông tin đăng ký'}>
      {round && <Alert type={registrationOpen ? 'info' : 'warning'} showIcon title={registrationOpen ? `Đang mở đăng ký đến ${date(round.registration_closes_at)}` : `Mốc đăng ký: ${date(round.registration_opens_at)} – ${date(round.registration_closes_at)}`} style={{ marginBottom: 16 }} />}
      {canRetry && <>
        <p>Đề cương đã được duyệt. Kiểm tra thông tin bên dưới và xác nhận đăng ký giảng viên hướng dẫn. Tên đề tài, giảng viên và thành viên nhóm được giữ như hồ sơ đã duyệt, không thể thay đổi ở bước này.</p>
        <Descriptions column={1} bordered size="small" style={{ maxWidth: 700, marginBottom: 16 }} items={[{ key: 'title', label: 'Tên đề tài', children: registeredThesis?.title || '—' }, { key: 'lecturer', label: 'Giảng viên hướng dẫn', children: registeredThesis?.lecturer?.fullName || '—' }]} />
        <Button action="send" type="primary" disabled={!canSubmit} loading={saving} onClick={() => void submit({ title: registeredThesis?.title ?? '', lecturerId: registeredThesis?.lecturer?.id ?? '' })}>Xác nhận đăng ký giảng viên hướng dẫn</Button>
      </>}
      {!canRetry && registrationForm.pages.length > 0 && <Steps size="small" current={step} items={registrationForm.pages.map(title => ({ title }))} style={{ marginBottom: 24 }} />}
      {!canRetry && <Form form={form} layout="vertical" onFinish={(values: RegistrationValues) => void submit(values, values.proposalContent)} style={{ width: '100%' }}>
        {Array.from({ length: lastRegistrationPage + 1 }, (_, page) => {
          const onPage = registrationForm.fields.filter(field => registrationForm.pageOf(field) === page)
          const short = onPage.filter(field => field.type !== 'richtext')
          const long = onPage.filter(field => field.type === 'richtext')
          if (page > reachedPage) return null
          return <div key={page} style={{ display: page === step ? undefined : 'none' }}>
            {page > 0 && form.getFieldValue('title') && <Alert type="info" showIcon style={{ marginBottom: 16 }} title={`Đề tài: ${form.getFieldValue('title') ?? ''}`} description={form.getFieldValue('titleEn') ? `Tiếng Anh: ${form.getFieldValue('titleEn')}` : undefined} />}
            {short.length > 0 && <FormGrid>{short.map(field => registrationItem(field))}</FormGrid>}
            {long.map(field => registrationItem(field))}
            {registrationForm.extras.filter(field => registrationForm.pageOf(field) === page).map(field => <div key={field.tag} style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 6 }}>{field.label}{field.required && <span style={{ color: '#ff4d4f' }}> *</span>}</div>
              {field.hint && <small style={{ display: 'block', marginBottom: 6, color: '#536579' }}>{field.hint}</small>}
              <FieldInput field={field} value={extraAnswers[field.tag as string]} onChange={value => setExtraAnswers(current => ({ ...current, [field.tag as string]: value }))} disabled={!canSubmit} phaseId={roundId} />
            </div>)}
          </div>
        })}
        <Space>
          {step > 0 && <Button htmlType="button" onClick={() => setStep(current => Math.max(current - 1, 0))}>Quay lại</Button>}
          {step < lastRegistrationPage
            ? <Button key="next-page" action="send" type="primary" htmlType="button" disabled={!canSubmit} onClick={() => void goNext()}>Tiếp tục</Button>
            : <Button key="submit-form" action="send" type="primary" htmlType="submit" disabled={!canSubmit} loading={saving}>Nộp đề cương</Button>}
        </Space>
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
  const [rounds, setRounds] = useState<Round[]>([])
  const load = async () => { try { const t = await workflowService.core.templates(); setTemplates(t); void workflowService.core.rounds().then(setRounds).catch(() => undefined); setSelected(current => t.find(x => x.id === current?.id) || t[0]); setError('') } catch (e) { setError(err(e)) } }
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
  const edit = (index: number | null) => { if (!ready) return; form.resetFields(); setEditing(index); setEditorOpen(true); form.setFieldsValue(index === null ? { step_key: steps.length === 0 ? 'submitProposal' : '', label: steps.length === 0 ? 'Sinh viên nộp đề cương' : '', kind: steps.length === 0 ? 'SUBMIT' : 'TASK', assignee_role: steps.length === 0 ? 'STUDENT' : 'LECTURER', email_enabled: true, phase: steps.length === 0 ? 'APPROVAL' : phaseOf(steps[steps.length - 1], steps) } : { ...steps[index], email_enabled: steps[index].email_enabled ?? true, phase: phaseOf(steps[index], steps) }) }
  const moduleType = Form.useWatch('module_type', form) as string | undefined
  const [configForm] = Form.useForm<StepConfig>()
  const [configStep, setConfigStep] = useState<WorkflowStep | null>(null)
  const [savingConfig, setSavingConfig] = useState(false)
  const [chartOpen, setChartOpen] = useState(false)
  const [previewCode, setPreviewCode] = useState<string | null>(null)
  /** The first step's default fields (title, English title, supervisor, partner) feed the proposal API, so they are fixed. */
  const defaultTagsOf = (stepKey?: string): string[] => stepKey === 'submitProposal' ? Object.keys(REGISTRATION_FIELDS).filter(tag => REGISTRATION_FIELDS[tag].locked) : stepKey === 'reviseProposal' ? ['title', 'title_en'] : []
  const isDefaultField = (name: number) => defaultTagsOf(configStep?.step_key).includes(configForm.getFieldValue(['fields', name, 'tag']) as string)
  const isRequiredByServer = (name: number) => isDefaultField(name) && (configStep?.step_key === 'reviseProposal' || !!REGISTRATION_FIELDS[configForm.getFieldValue(['fields', name, 'tag']) as string]?.alwaysRequired)
  /** Everything configured for a step, with the built-in behaviour as the fallback, for the flow chart. */
  const detailsOf = (step: WorkflowStep): FlowDetail[] => {
    const saved = parseConfig(step.config)
    const base = builtInConfig(step)
    const index = steps.indexOf(step)
    const nextKey = step.next_key || steps[index + 1]?.step_key || 'end'
    const labelOf = (key?: string) => key === 'end' || !key ? 'Kết thúc' : steps.find(s => s.step_key === key)?.label || key
    const documents = saved.documents ?? base.documents ?? []
    const fields = saved.fields ?? base.fields ?? []
    const signature = saved.signatureMode ?? base.signatureMode ?? 'NONE'
    const rows: FlowDetail[] = [
      { label: 'Mã bước', value: step.step_key },
      { label: 'Giai đoạn', value: stepPhases[phaseOf(step, steps)] },
      { label: 'Loại', value: `${stepKinds[step.kind] || step.kind}${step.module_type && stepModules[step.module_type] ? ` · ${stepModules[step.module_type].label}` : ''}` },
      { label: 'Người xử lý', value: stepRoles[step.assignee_role] || step.assignee_role },
      { label: 'Hạn xử lý', value: step.due_days != null ? `${step.due_days} ngày` : 'Không đặt' },
      { label: 'Email', value: step.email_enabled === false ? 'Tắt' : 'Bật' },
      { label: 'Qua bước', value: labelOf(nextKey) },
    ]
    if (step.kind === 'REVIEW') {
      const feedback = reviewModuleOf(step, steps) === 'REVIEW_FEEDBACK'
      rows.push({ label: 'Cách duyệt', value: feedback ? 'Không cần duyệt (nhấn là qua)' : 'Phải duyệt (đạt mới qua)' })
      if (!feedback) rows.push({ label: 'Nếu chưa đạt', value: `Lùi về: ${labelOf(step.reject_key)}` })
    }
    rows.push(
      { label: 'Upload PDF', value: (saved.requireUpload ?? base.requireUpload) ? 'Bắt buộc' : 'Không' },
      { label: 'Chữ ký', value: signature === 'ACTOR' ? 'Người xử lý ký' : signature === 'EACH_STUDENT' ? 'Mỗi sinh viên trong nhóm ký (1 hoặc 2)' : 'Không' },
      { label: 'Mẫu docx', value: documents.length ? <div style={{ display: 'grid', gap: 4 }}>{documents.map(item => <div key={`${item.code}-${item.students ?? 'all'}`}>{docTemplates.find(t => t.code === item.code)?.name ?? item.code}{item.students ? <span style={{ color: '#64748b' }}> · nhóm {item.students} SV</span> : null}</div>)}</div> : 'Không' },
      ...((saved.pages ?? base.pages ?? []).length > 1 ? [{ label: 'Số trang form', value: <ol style={{ margin: 0, paddingLeft: 18 }}>{(saved.pages ?? base.pages ?? []).map(title => <li key={title}>{title}</li>)}</ol> }] : []),
      { label: 'Trường nhập', value: fields.length ? <div style={{ display: 'grid', gap: 8 }}>{normalizeFields(fields).map(field => <div key={field.tag} style={{ display: 'grid', gap: 2 }}>
        <div><span style={{ fontWeight: 600 }}>{field.label}</span>{field.required ? <span style={{ color: '#f5222d' }}> *</span> : null} <span style={{ color: '#64748b', fontSize: 12 }}>· {fieldTypes[field.type] ?? field.type}</span></div>
        <code style={{ fontSize: 12, color: '#475569' }}>{`{${field.type === 'table' ? '#' : field.type === 'richtext' ? '@' : ''}${field.tag}}`}{field.columns?.length ? ` (${field.columns.map(column => `{${column.tag}}`).join(' ')})` : ''}</code>
      </div>)}</div> : 'Không' },
    )
    return rows
  }
  const [docTemplates, setDocTemplates] = useState<DocumentTemplate[]>([])
  const openConfig = (step: WorkflowStep) => {
    if (docTemplates.length === 0) void workflowService.documents.list().then(setDocTemplates).catch(() => undefined)
    const config = parseConfig(step.config)
    const base = builtInConfig(step)
    configForm.resetFields(); configForm.setFieldsValue({ reviewMode: config.reviewMode ?? (reviewModuleOf(step, steps) === 'REVIEW_FEEDBACK' ? 'FEEDBACK' : 'APPROVAL'), pages: config.pages ?? base.pages, documents: config.documents ?? base.documents, defaultDocument: config.defaultDocument, requireUpload: config.requireUpload ?? base.requireUpload, signatureMode: config.signatureMode ?? base.signatureMode, fields: normalizeFields(config.fields ?? base.fields) }); setConfigStep(step)
  }
  const saveConfig = async (values: StepConfig) => {
    if (!selected || !configStep) return
    const fields = normalizeFields((values.fields ?? []).filter(field => field?.label?.trim())).map(field => ({ ...field, columns: field.type === 'table' ? (field.columns ?? []).filter(column => column?.label?.trim()).map(column => ({ ...column, tag: column.tag || slugTag(column.label) })) : undefined }))
    const pageTitles = (values.pages ?? []).map(title => (title ?? '').trim()).filter(Boolean)
    if (pageTitles.length > 1) fields.forEach(field => { field.page = Math.min(Math.max(field.page ?? 1, 1), pageTitles.length) }); else fields.forEach(field => { delete field.page })
    if (configStep.step_key === 'submitProposal') fields.forEach(field => { if (REGISTRATION_FIELDS[field.tag as string]?.alwaysRequired) field.required = true })
    if (configStep.step_key === 'reviseProposal') fields.forEach(field => { if (field.tag === 'title' || field.tag === 'title_en') field.required = true })
    const emptySelect = fields.find(field => field.type === 'select' && (field.source ?? 'STATIC') === 'STATIC' && !(field.options ?? []).some(option => option?.trim()))
    if (emptySelect) { message.error(`Trường "${emptySelect.label}" cần ít nhất một lựa chọn hoặc chọn nguồn dữ liệu.`); return }
    fields.forEach(field => { if (field.type === 'select') field.options = (field.options ?? []).map(option => option.trim()).filter(Boolean); else { delete field.source; delete field.options } })
    const tags = fields.map(field => field.tag as string)
    if (tags.some(tag => !TAG_PATTERN.test(tag))) { message.error('Tag chỉ gồm chữ không dấu, số và dấu gạch dưới, và không bắt đầu bằng số.'); return }
    if (new Set(tags).size !== tags.length) { message.error('Có hai trường dùng cùng một tag. Mỗi tag chỉ dùng một lần trong bước.'); return }
    for (const field of fields) {
      const columnTags = (field.columns ?? []).map(column => column.tag)
      if (columnTags.some(tag => !TAG_PATTERN.test(tag)) || new Set(columnTags).size !== columnTags.length) { message.error(`Các cột của "${field.label}" cần tag hợp lệ và không trùng nhau.`); return }
    }
    setSavingConfig(true)
    try {
      // Draft steps may not exist on the server yet, so store the structure first.
      if (selected.status === 'DRAFT') await workflowService.core.saveSteps(selected.id, steps)
      await workflowService.core.saveStepConfig(selected.id, configStep.step_key, { ...(configStep.kind === 'REVIEW' ? { reviewMode: values.reviewMode ?? 'APPROVAL' } : {}), pages: pageTitles, documents: (values.documents ?? []).filter(item => item?.code), defaultDocument: (values.documents ?? []).some(item => item?.code === values.defaultDocument) ? values.defaultDocument : undefined, requireUpload: !!values.requireUpload, signatureMode: values.signatureMode ?? 'NONE', fields })
      setSteps(await workflowService.core.steps(selected.id))
      message.success('Đã lưu cấu hình form và mẫu'); setConfigStep(null)
    } catch (e) { message.error(err(e)) } finally { setSavingConfig(false) }
  }
  const saveStep = (value: WorkflowStep) => {
    if (!ready) return
    value = { ...value, module_type: value.module_type || null, reject_key: value.kind === 'REVIEW' && value.module_type !== 'REVIEW_FEEDBACK' ? value.reject_key : undefined }
    const oldKey = editing === null ? undefined : steps[editing]?.step_key
    setSteps(old => { const next: WorkflowStep[] = old.map(s => ({ ...s, next_key: oldKey && s.next_key === oldKey ? value.step_key : s.next_key, reject_key: oldKey && s.reject_key === oldKey ? value.step_key : s.reject_key })); if (editing === null) next.push(value); else next[editing] = value; const phased = next.map(s => ({ ...s, phase: s === value ? value.phase ?? 'APPROVAL' : phaseOf(s, old) })); const ordered = [...phased.filter(s => s.phase === 'APPROVAL'), ...phased.filter(s => s.phase === 'EXECUTION')]; return ordered.map((s, i) => ({ ...s, sort_order: i + 1 })) }); setEditorOpen(false); form.resetFields()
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
  return <ManagementWorkspace title="Cấu hình quy trình" description="Quy trình đã công bố được giữ nguyên. Tạo mới từ đầu hoặc sao chép thành bản nháp để chỉnh bước và nhánh; hồ sơ đang chạy giữ phiên bản cũ." scrollBody filters={<FilterField label="Phiên bản quy trình" htmlFor="workflow-template"><Select id="workflow-template" disabled={saving} value={selected?.id} options={templates.map(t => ({ value: t.id, label: `${t.name} (v${t.version}, ${t.status})` }))} onChange={id => setSelected(templates.find(t => t.id === id))} /></FilterField>} actions={[{ key: 'new', content: <Button permission={workflowPermissions.create} action="add" disabled onClick={() => openCreate(false)}>Tạo quy trình mới</Button> }, ...(selected?.status === 'PUBLISHED' ? [{ key: 'clone', content: <Button permission={workflowPermissions.create} action="copy" disabled={!ready || creating} onClick={() => openCreate(true)}>Sao chép để tạo mới</Button> }] : []), { key: 'chart', content: <Button disabled={steps.length === 0} onClick={() => { if (docTemplates.length === 0) void workflowService.documents.list().then(setDocTemplates).catch(() => undefined); setChartOpen(true) }}>Xem sơ đồ</Button> }, ...(draft ? [{ key: 'add', content: <Button permission={workflowPermissions.update} action="add" disabled onClick={() => edit(null)}>Thêm bước</Button> }, { key: 'save', content: <Button permission={workflowPermissions.update} action="save" onClick={() => void save()}>Lưu thay đổi</Button> }, { key: 'publish', content: <Popconfirm disabled={!can(workflowPermissions.approve) || !can(workflowPermissions.update)} title="Công bố phiên bản quy trình này?" onConfirm={() => void publish()}><Button permission={workflowPermissions.approve} disabled={!can(workflowPermissions.update)} action="publish" type="primary">Công bố</Button></Popconfirm> }] : [])]}>
    {error && <ErrorState message={error} />}
    {selected && (() => {
      // Closed rounds no longer count.
      const usedBy = rounds.filter(round => round.active && !!selected.process_definition_id && round.workflow_definition_id === selected.process_definition_id)
      if (usedBy.length === 0) return <Alert style={{ marginBottom: 12 }} showIcon type="warning" title="Quy trình này chưa được áp dụng" />
      if (usedBy.length === 1) return <Alert style={{ marginBottom: 12 }} showIcon type="info" title={`Quy trình này đang áp dụng cho: ${usedBy[0].name}`} />
      return <Alert style={{ marginBottom: 12 }} showIcon type="info" title="Quy trình này đang áp dụng cho:" description={<ul style={{ margin: 0, paddingLeft: 20 }}>{usedBy.map(round => <li key={round.id}>{round.name}</li>)}</ul>} />
    })()}
    {(Object.keys(stepPhases) as StepPhase[]).map(phase => {
      const rows = steps.filter(step => phaseOf(step, steps) === phase)
      if (rows.length === 0 && phase === 'EXECUTION') return null
      return <div key={phase} style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, margin: '4px 0 8px' }}>{phase === 'APPROVAL' ? 'Giai đoạn 1' : 'Giai đoạn 2'} · {stepPhases[phase]} <span style={{ color: '#8a94a6', fontWeight: 400 }}>({rows.length} bước)</span></div>
        <SimpleDataTable<WorkflowStep> rowKey="step_key" dataSource={rows} scroll={{ x: undefined }} pagination={false} columns={[{ title: 'Bước', dataIndex: 'sort_order', width: 56 }, { title: 'Tên bước', dataIndex: 'label' }, { title: 'Loại', dataIndex: 'kind', width: 120, render: (value, row) => <>{stepKinds[value] || value}{row.kind === 'REVIEW' ? <div><Tag color={reviewModuleOf(row, steps) === 'REVIEW_FEEDBACK' ? 'default' : 'blue'} style={{ marginInlineEnd: 0 }}>{stepModules[reviewModuleOf(row, steps)].label}</Tag></div> : row.module_type && stepModules[row.module_type] && <div><Tag color="blue" style={{ marginInlineEnd: 0 }}>{stepModules[row.module_type].label}</Tag></div>}</> }, { title: 'Người xử lý', dataIndex: 'assignee_role', width: 90, render: value => stepRoles[value] || value }, { title: 'Nếu chưa đạt', dataIndex: 'reject_key', width: 190, render: (_, row) => row.kind !== 'REVIEW' ? '—' : reviewModuleOf(row, steps) === 'REVIEW_FEEDBACK' ? 'Qua bước tiếp theo' : `Lùi về: ${steps.find(s => s.step_key === row.reject_key)?.label || 'chưa chọn'}` }, { title: 'Email', dataIndex: 'email_enabled', width: 60, render: value => <Tag color={value === false ? 'default' : 'green'}>{value === false ? 'Tắt' : 'Bật'}</Tag> }, { title: 'Thao tác', width: 300, render: (_, row) => { const i = steps.indexOf(row); const samePhase = (other?: WorkflowStep) => !!other && phaseOf(other, steps) === phaseOf(row, steps); return <Space size={4} style={{ whiteSpace: 'nowrap', flexWrap: 'nowrap' }}><Button permission={workflowPermissions.update} size="small" disabled={!ready} onClick={() => openConfig(row)}>Form / mẫu</Button>{draft && <><Button permission={workflowPermissions.update} size="small" disabled={i <= 1 || !samePhase(steps[i - 1])} onClick={() => move(i, -1)}>↑</Button><Button permission={workflowPermissions.update} size="small" disabled={i === 0 || !samePhase(steps[i + 1])} onClick={() => move(i, 1)}>↓</Button><Button permission={workflowPermissions.update} action="edit" size="small" onClick={() => edit(i)}>Sửa</Button><Button permission={workflowPermissions.update} action="delete" size="small" danger disabled={i === 0} onClick={() => setSteps(steps.filter(s => s !== row).map((s, n) => ({ ...s, sort_order: n + 1 })))}>Bỏ</Button></>}</Space> } }]} />
      </div>
    })}
    <FormDrawer width={480} title={createSourceId ? 'Sao chép quy trình' : 'Tạo quy trình mới'} open={createOpen} saving={creating} saveDisabled={!can(workflowPermissions.create)} saveLabel="Tạo bản nháp" formId="workflow-create-form" onCancel={() => { if (!creating) setCreateOpen(false) }}>
      <Form id="workflow-create-form" form={createForm} layout="vertical" onFinish={createDraft}>
        <Form.Item name="name" label="Tên quy trình" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên quy trình' }]}>
          <Input autoFocus disabled={creating} placeholder="Nhập tên quy trình" />
        </Form.Item>
      </Form>
    </FormDrawer>
    <Modal title="Sơ đồ quy trình" subtitle={selected?.name} open={chartOpen} width="min(1280px, 94vw)" footer={<Button action="cancel" onClick={() => setChartOpen(false)}>Đóng</Button>} onCancel={() => setChartOpen(false)} destroyOnHidden>
      <WorkflowDiagram steps={steps} phaseOf={step => phaseOf(step, steps)} phaseLabels={stepPhases} detailsOf={detailsOf} reviewModeOf={step => reviewModuleOf(step, steps) === 'REVIEW_FEEDBACK' ? 'FEEDBACK' : 'APPROVAL'} />
    </Modal>
    <TemplatePreviewModal code={previewCode} name={docTemplates.find(template => template.code === previewCode)?.name} onClose={() => setPreviewCode(null)} />
    <Modal title="Form và mẫu" subtitle={configStep?.label} open={!!configStep} width="min(1000px, 94vw)" confirmLoading={savingConfig} onCancel={() => setConfigStep(null)} onOk={() => void configForm.submit()} okText="Lưu cấu hình" destroyOnHidden>
      <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Phần này sửa được cả khi quy trình đã công bố hoặc đã áp dụng cho đợt. Thứ tự và nhánh của bước thì không." />
      <Form form={configForm} layout="vertical" onFinish={saveConfig}>
        {configStep?.kind === 'REVIEW' && <Form.Item name="reviewMode" label="Cách duyệt" extra="Phải duyệt: đạt mới qua bước tiếp theo, chưa đạt thì lùi về bước đã chọn khi tạo quy trình. Không cần duyệt: nhấn là qua bước tiếp theo, kể cả khi yêu cầu sửa (không lùi). Đổi được cả khi quy trình đã công bố.">
          <Radio.Group optionType="button" buttonStyle="solid" options={[{ value: 'APPROVAL', label: 'Phải duyệt' }, { value: 'FEEDBACK', label: 'Không cần duyệt' }]} />
        </Form.Item>}
        <Form.Item name="requireUpload" label="Yêu cầu upload file PDF" valuePropName="checked" extra="Người nộp phải đính kèm file PDF mới hoàn thành được bước."><Switch checkedChildren="Bắt buộc" unCheckedChildren="Không" /></Form.Item>
        <Form.Item name="signatureMode" label="Chữ ký" extra="Mỗi sinh viên ký: nhóm 1 sinh viên có 1 chữ ký, nhóm 2 sinh viên có 2 chữ ký (mỗi người ký bằng tài khoản của mình)."><Select options={[{ value: 'NONE', label: 'Không yêu cầu chữ ký' }, { value: 'ACTOR', label: 'Người xử lý bước này ký' }, { value: 'EACH_STUDENT', label: 'Mỗi sinh viên trong nhóm ký' }]} /></Form.Item>
        <Form.List name="documents">{(rows, { add, remove }) => <>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Mẫu văn bản (docx)</div>
          <div style={{ color: '#8a94a6', marginBottom: 8 }}>Dữ liệu nhập được điền vào mẫu để xem và xuất file. Có thể chọn mẫu riêng theo số sinh viên của nhóm, ví dụ giải trình cho 1 sinh viên và cho 2 sinh viên.</div>
          {rows.map(row => <Space key={row.key} align="baseline" size={8} style={{ display: 'flex', flexWrap: 'nowrap' }}>
            <Form.Item name={[row.name, 'code']} rules={[{ required: true, message: 'Chọn mẫu' }]}><Select showSearch optionFilterProp="label" placeholder="Chọn mẫu docx" style={{ width: 260 }} options={docTemplates.map(t => ({ value: t.code, label: t.file_name ? `${t.name} (${t.file_name})` : `${t.name} (chưa có tệp)` }))} /></Form.Item>
            <Form.Item name={[row.name, 'students']}><Select allowClear placeholder="Mọi nhóm" style={{ width: 150 }} options={[{ value: 1, label: 'Nhóm 1 sinh viên' }, { value: 2, label: 'Nhóm 2 sinh viên' }]} /></Form.Item>
            <Button size="small" onClick={() => { const code = configForm.getFieldValue(['documents', row.name, 'code']) as string | undefined; if (code) setPreviewCode(code) }}>Xem PDF</Button>
            <Button size="small" danger onClick={() => remove(row.name)}>Xóa</Button>
          </Space>)}
          <Button style={{ marginBottom: 8 }} onClick={() => add({})}>Thêm mẫu</Button>
        </>}</Form.List>
        <Form.Item noStyle shouldUpdate={(prev, next) => JSON.stringify(prev.documents) !== JSON.stringify(next.documents)}>
          {({ getFieldValue }) => {
            const codes = ((getFieldValue('documents') as { code?: string }[] | undefined) ?? []).map(item => item?.code).filter((code): code is string => !!code)
            return codes.length > 1 && <Form.Item name="defaultDocument" label="Mẫu mặc định" extra="Được chọn sẵn khi xem hoặc xuất file ở bước này, và đứng đầu danh sách.">
              <Select allowClear placeholder="Mẫu đầu tiên trong danh sách" style={{ width: 340 }} options={codes.map(code => ({ value: code, label: docTemplates.find(template => template.code === code)?.name ?? code }))} />
            </Form.Item>
          }}
        </Form.Item>
        <Collapse size="small" style={{ marginBottom: 16 }} items={[{ key: 'system-tags', label: 'Tag hệ thống tự điền (không cần tạo trường)', children: <div style={{ fontSize: 12 }}>{SYSTEM_TAGS.map(item => <div key={item.tag}><code>{item.tag}</code> · {item.note}</div>)}</div> }]} />
        <Form.List name="pages">{(pageRows, { add, remove }) => <>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Các trang của form</div>
          <div style={{ color: '#8a94a6', marginBottom: 8 }}>Để trống nếu form chỉ có một trang. Có từ 2 trang trở lên thì người dùng điền lần lượt từng trang (Tiếp tục / Quay lại), và mỗi trường được xếp vào một trang bên dưới.</div>
          {pageRows.map((row, index) => <Space key={row.key} align="baseline" style={{ display: 'flex' }}>
            <span style={{ width: 56, display: 'inline-block' }}>Trang {index + 1}</span>
            <Form.Item name={row.name} rules={[{ required: true, whitespace: true, message: 'Nhập tên trang' }]}><Input placeholder="Tên trang" style={{ width: 320 }} /></Form.Item>
            <Button size="small" danger onClick={() => remove(row.name)}>Xóa trang</Button>
          </Space>)}
          <Button style={{ marginBottom: 16 }} onClick={() => add('')}>Thêm trang</Button>
        </>}</Form.List>
        <Form.List name="fields">{(fields, { add, remove, move }) => <>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Các trường nhập</div>
          <div style={{ color: '#8a94a6', marginBottom: 8 }}>Mỗi trường có một tag để đặt vào mẫu docx. Trường loại Bảng có nhiều dòng: dòng trong mẫu tự lặp theo số dòng người dùng nhập, như bảng giải trình.</div>
          {fields.map((field, index) => <div key={field.key} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 12px 0', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <strong>Trường {index + 1}</strong>
              {isDefaultField(field.name) && <Tag color="blue" style={{ marginInlineEnd: 0 }}>Mặc định</Tag>}
              <span style={{ flex: 1 }} />
              <Button size="small" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label="Lên">↑</Button>
              <Button size="small" disabled={index === fields.length - 1} onClick={() => move(index, index + 1)} aria-label="Xuống">↓</Button>
              <Button size="small" danger disabled={isDefaultField(field.name)} onClick={() => remove(field.name)}>Xóa</Button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', columnGap: 16 }}>
              <Form.Item label="Tên trường" name={[field.name, 'label']} rules={[{ required: true, message: 'Nhập tên trường' }]}><Input placeholder="Tên trường" onBlur={event => { if (!configForm.getFieldValue(['fields', field.name, 'tag'])) configForm.setFieldValue(['fields', field.name, 'tag'], slugTag(event.target.value)) }} /></Form.Item>
              <Form.Item label="Tag trong mẫu" name={[field.name, 'tag']} rules={[{ required: true, message: 'Nhập tag' }, { pattern: TAG_PATTERN, message: 'Chữ không dấu, số, _' }]}><Input placeholder="tag" prefix="{" suffix="}" disabled={isDefaultField(field.name)} /></Form.Item>
              <Form.Item label="Loại" name={[field.name, 'type']} initialValue="text"><Select disabled={isDefaultField(field.name)} options={Object.entries(fieldTypes).map(([value, label]) => ({ value, label }))} /></Form.Item>
              <Form.Item label="Bắt buộc" name={[field.name, 'required']} valuePropName="checked"><Switch disabled={isRequiredByServer(field.name)} checkedChildren="Bắt buộc" unCheckedChildren="Tùy chọn" /></Form.Item>
              <Form.Item noStyle shouldUpdate={(prev, next) => JSON.stringify(prev.pages) !== JSON.stringify(next.pages)}>
                {({ getFieldValue }) => {
                  const titles = ((getFieldValue('pages') as string[] | undefined) ?? []).map(title => (title ?? '').trim()).filter(Boolean)
                  return titles.length > 1 && <Form.Item label="Thuộc trang" name={[field.name, 'page']} initialValue={1}><Select options={titles.map((title, index) => ({ value: index + 1, label: `Trang ${index + 1}: ${title}` }))} /></Form.Item>
                }}
              </Form.Item>
            </div>
            <Form.Item name={[field.name, 'hint']} label="Ghi chú hướng dẫn (hiện cùng trường)"><Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} maxLength={500} placeholder="Không bắt buộc" /></Form.Item>
            {configStep?.kind !== 'REVIEW' && <Form.Item name={[field.name, 'reviewerView']} valuePropName="checked" initialValue={true} extra="Khi Khoa hoặc giảng viên duyệt, câu trả lời này hiện ở cột trái của màn hình đọc."><Switch checkedChildren="Hiện cho người duyệt" unCheckedChildren="Ẩn với người duyệt" /></Form.Item>}
            <Form.Item noStyle shouldUpdate={(prev, next) => prev.fields?.[field.name]?.type !== next.fields?.[field.name]?.type || prev.fields?.[field.name]?.tag !== next.fields?.[field.name]?.tag || prev.fields?.[field.name]?.source !== next.fields?.[field.name]?.source || prev.fields?.[field.name]?.columns !== next.fields?.[field.name]?.columns}>
              {({ getFieldValue }) => {
                const type = getFieldValue(['fields', field.name, 'type']) as StepField['type'] | undefined
                const tag = (getFieldValue(['fields', field.name, 'tag']) as string | undefined) || 'tag'
                if (type === 'select') {
                  const source = (getFieldValue(['fields', field.name, 'source']) as string | undefined) ?? 'STATIC'
                  const fixed = SYSTEM_SOURCED_TAGS.includes(tag)
                  return <div style={{ marginBottom: 12 }}>
                    <Space align="baseline" wrap>
                      <Form.Item name={[field.name, 'source']} label="Nguồn lựa chọn" initialValue="STATIC" extra={fixed ? 'Trường này do hệ thống điền, không đổi nguồn.' : undefined}><Select disabled={fixed} style={{ width: 280 }} options={Object.entries(fieldSources).map(([value, label]) => ({ value, label }))} /></Form.Item>
                      {source === 'STATIC' && <Form.Item name={[field.name, 'options']} label="Các lựa chọn" extra="Gõ một lựa chọn rồi Enter."><Select mode="tags" open={false} tokenSeparators={[',']} placeholder="Ví dụ: Đạt, Cần bổ sung" style={{ width: 360 }} /></Form.Item>}
                    </Space>
                    <div style={{ color: '#8a94a6', fontSize: 12 }}>Dùng trong mẫu: <code>{`{${tag}}`}</code> (điền chữ của lựa chọn đã chọn)</div>
                  </div>
                }
                if (type !== 'table') return <div style={{ color: '#8a94a6', fontSize: 12, margin: '-4px 0 12px' }}>Dùng trong mẫu: <code>{type === 'richtext' ? `{@${tag}}` : `{${tag}}`}</code>{type === 'richtext' ? ' (giữ định dạng: danh sách, bảng, in đậm...)' : ''}</div>
                const columns = (getFieldValue(['fields', field.name, 'columns']) as StepField['columns']) ?? []
                const columnTags = columns.map(column => column?.tag).filter(Boolean)
                return <div style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 500, marginBottom: 6 }}>Các cột của bảng</div>
                  <Form.List name={[field.name, 'columns']}>{(columnRows, columnActions) => <>
                    {columnRows.map(column => <Space key={column.key} align="baseline" wrap style={{ display: 'flex' }}>
                      <Form.Item name={[column.name, 'label']} rules={[{ required: true, message: 'Nhập tên cột' }]}><Input placeholder="Tên cột" style={{ width: 250 }} onBlur={event => { if (!configForm.getFieldValue(['fields', field.name, 'columns', column.name, 'tag'])) configForm.setFieldValue(['fields', field.name, 'columns', column.name, 'tag'], slugTag(event.target.value)) }} /></Form.Item>
                      <Form.Item name={[column.name, 'tag']} rules={[{ required: true, message: 'Nhập tag' }, { pattern: TAG_PATTERN, message: 'Chữ không dấu, số, _' }]}><Input placeholder="tag" prefix="{" suffix="}" style={{ width: 170 }} /></Form.Item>
                      <Button size="small" danger onClick={() => columnActions.remove(column.name)}>Xóa cột</Button>
                    </Space>)}
                    <Button size="small" style={{ marginBottom: 8 }} onClick={() => columnActions.add({ label: '', tag: '' })}>Thêm cột</Button>
                  </>}</Form.List>
                  <div style={{ color: '#8a94a6', fontSize: 12 }}>Trong mẫu, đặt các tag trong một dòng của bảng. Dòng đó tự lặp theo số dòng người nhập: <code>{`{#${tag}}{no} ${columnTags.map(item => `{${item}}`).join(' ')}{/${tag}}`}</code> (<code>{'{no}'}</code> là số thứ tự dòng).</div>
                </div>
              }}
            </Form.Item>
          </div>)}
          <Button onClick={() => add({ type: 'text', required: false, tag: '' })}>Thêm trường</Button>
          {configStep?.step_key === 'submitProposal' && <div style={{ color: '#8a94a6', fontSize: 12, marginTop: 6 }}>Các trường "Mặc định" (tên đề tài, giảng viên, sinh viên cùng nhóm) là phần cố định của bước đăng ký: đổi được tên, ghi chú, trang, thứ tự, không xóa hay đổi tag. "Nội dung đề cương" không cố định, có thể xóa hoặc để không bắt buộc. Có thể thêm trường mới: giá trị sinh viên nhập được lưu theo tag và các bước sau dùng lại được.</div>}
          {configStep?.step_key === 'reviseProposal' && <div style={{ color: '#8a94a6', fontSize: 12, marginTop: 6 }}>Hai trường "Mặc định" (tên đề tài tiếng Việt và tiếng Anh) là phần đổi tên đề tài, một phần đặc biệt của bước này: luôn có trên form, đổi được tên và ghi chú, không xóa hay đổi tag. Có thể thêm trường mới: giá trị sinh viên nhập được lưu theo tag và các bước sau dùng lại được.</div>}
          {configStep?.step_key === 'submitProposal' && !((configForm.getFieldValue('fields') as StepField[] | undefined) ?? []).some(field => field?.tag === 'content') && <Button size="small" style={{ marginTop: 6 }} onClick={() => add({ label: 'Nội dung đề cương', tag: 'content', type: 'richtext', required: false, page: Math.max(((configForm.getFieldValue('pages') as string[] | undefined) ?? []).filter(Boolean).length, 1) })}>Thêm lại "Nội dung đề cương"</Button>}
        </>}</Form.List>
      </Form>
    </Modal>
    <FormDrawer title={editing === null ? 'Bước mới' : 'Sửa bước'} open={editorOpen} saveDisabled={!ready || !can(workflowPermissions.update)} saveLabel="Áp dụng" formId="workflow-step-form" onCancel={() => setEditorOpen(false)}><Form id="workflow-step-form" form={form} layout="vertical" onFinish={saveStep}><Form.Item name="step_key" label="Mã bước" rules={[{ required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{1,59}$/ }]}><Input disabled={editing === 0} /></Form.Item><Form.Item name="label" label="Tên bước" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="phase" label="Giai đoạn" extra="Đăng ký đề tài: các bước đến khi giảng viên nhận hướng dẫn, làm ở các menu đăng ký và duyệt. Thực hiện đồ án: các bước thực hiện sau đó. Bước được sắp theo giai đoạn." rules={[{ required: true }]}><Select options={Object.entries(stepPhases).map(([value, label]) => ({ value, label }))} /></Form.Item><Form.Item name="module_type" label="Module (tùy chọn)" extra={moduleType ? stepModules[moduleType]?.hint : 'Để trống để dùng bước theo cách cũ, không áp luật module.'}><Select allowClear placeholder="Không dùng module" options={Object.entries(stepModules).filter(([, m]) => m.kind === 'SUBMIT').map(([value, m]) => ({ value, label: m.label }))} onChange={(value?: string) => { if (value && stepModules[value]) form.setFieldValue('kind', stepModules[value].kind) }} /></Form.Item><Form.Item name="kind" label="Loại bước" rules={[{ required: true }]}><Select disabled={!!moduleType} options={Object.entries(stepKinds).map(([value,label]) => ({ value, label }))} /></Form.Item><Form.Item name="assignee_role" label="Người xử lý" rules={[{ required: true }]}><Select options={Object.entries(stepRoles).map(([value,label]) => ({ value, label }))} /></Form.Item><Form.Item name="next_key" label="Sau khi hoàn thành" extra="Để trống để chuyển sang bước tiếp theo trong danh sách"><Select allowClear options={[...steps.filter(s => s.step_key !== steps[editing ?? -1]?.step_key).map(s => ({ value: s.step_key, label: s.label })), { value: 'end', label: 'Kết thúc' }]} /></Form.Item><Form.Item name="reject_key" label="Nếu yêu cầu sửa (chỉ cho bước duyệt)" extra={moduleType === 'REVIEW_FEEDBACK' ? 'Module phản hồi luôn chuyển sang bước tiếp theo, không cần chọn.' : undefined}><Select disabled={moduleType === 'REVIEW_FEEDBACK'} allowClear options={steps.map(s => ({ value: s.step_key, label: s.label }))} /></Form.Item><Form.Item name="email_enabled" label="Gửi email thông báo" valuePropName="checked" extra="Áp dụng cho email giao việc, phản hồi và nhắc hạn của bước này. Thông báo trong ứng dụng vẫn hoạt động."><Switch checkedChildren="Bật" unCheckedChildren="Tắt" /></Form.Item><Form.Item name="due_days" label="Số ngày xử lý"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Form></FormDrawer>
  </ManagementWorkspace>
}
