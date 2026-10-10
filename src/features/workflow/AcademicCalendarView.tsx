import { calendarPermissions } from '@/features/workflow/AcademicCalendar.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { useCallback, useEffect, useId, useState } from 'react'
import { App, Button, ErrorState, Form, FormModal, InputNumber, ManagementPanel, ManagementSplitPane, ManagementWorkspace, SimpleDataTable, Space, StatusBadge, singleRowSelection } from '@/components/ui'
import { workflowService, type AcademicYear, type Semester } from '@/services/api/workflowService'
import type { User } from '@/features/auth/types'

export function AcademicCalendarView({ currentUser }: { currentUser: User }) {
  const { message } = App.useApp()
  const [years, setYears] = useState<AcademicYear[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [yearId, setYearId] = useState<string>()
  const [semesterId, setSemesterId] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<{ kind: 'year' | 'semester'; id?: string }>()
  const [form] = Form.useForm()
  const formId = useId()
  const can = usePermissions()
  void currentUser
  const selectedYear = years.find(year => year.id === yearId)
  const visibleSemesters = semesters.filter(semester => semester.academic_year_id === yearId)
  const selectedSemester = visibleSemesters.find(semester => semester.id === semesterId)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [nextYears, nextSemesters] = await Promise.all([workflowService.core.years(), workflowService.core.semesters()])
      setYears(nextYears); setSemesters(nextSemesters); setError('')
      const currentYear = new Date().getFullYear()
      setYearId(previous => nextYears.some(year => year.id === previous) ? previous : (nextYears.find(year => year.start_year === currentYear) ?? nextYears[0])?.id)
    } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được năm học và học kỳ') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  const open = (kind: 'year' | 'semester', edit = false) => {
    form.resetFields()
    setEditor({ kind, id: edit ? (kind === 'year' ? selectedYear?.id : selectedSemester?.id) : undefined })
    form.setFieldsValue(kind === 'year' ? { startYear: edit ? selectedYear?.start_year : new Date().getFullYear() } : { number: edit ? selectedSemester?.number : [1, 2, 3].find(number => !visibleSemesters.some(s => s.number === number)) })
  }
  const save = async (values: { startYear?: number; number?: number }) => {
    if (!editor || !can(editor.id ? calendarPermissions.update : calendarPermissions.create)) return
    setSaving(true)
    try {
      if (editor.kind === 'year') {
        const startYear = Number(values.startYear)
        const code = `${startYear}-${startYear + 1}`
        if (editor.id) await workflowService.core.updateYear(editor.id, code, startYear)
        else await workflowService.core.addYear(code, startYear)
        const next = await workflowService.core.years()
        setYearId(next.find(year => year.code === code)?.id); setSemesterId(undefined)
      } else if (yearId) {
        if (editor.id) await workflowService.core.updateSemester(editor.id, yearId, Number(values.number))
        else await workflowService.core.addSemester(yearId, Number(values.number))
      }
      setEditor(undefined); message.success('Đã lưu thay đổi'); await load()
    } catch (e) { message.error(e instanceof Error ? e.message : 'Không lưu được dữ liệu') }
    finally { setSaving(false) }
  }
  return <ManagementWorkspace title="Năm học & Học kỳ" description="Chọn năm học để xem và quản lý các học kỳ tương ứng. Danh sách hiển thị đầy đủ, không phân trang." loading={loading} actions={[{ key: 'refresh', content: <Button action="refresh" disabled={saving} onClick={() => void load()}>Làm mới</Button> }]}>
    {error && <ErrorState message={error} onRetry={() => void load()} retrying={loading} />}
    <ManagementSplitPane leftLabel="Danh sách năm học" rightLabel="Học kỳ thuộc năm học" left={
      <ManagementPanel title="Năm học" tabs={<Space wrap><Button permission={calendarPermissions.create} action="add" type="primary" disabled={loading || saving} onClick={() => open('year')}>Thêm năm học</Button><Button permission={calendarPermissions.update} action="edit" disabled={!selectedYear || loading || saving} onClick={() => open('year', true)}>Sửa năm học</Button></Space>}>
        <SimpleDataTable<AcademicYear> rowKey="id" pagination={false} dataSource={years} {...singleRowSelection<AcademicYear>({ selectedKey: yearId, disabled: loading || saving, label: year => `Chọn năm học ${year.code}`, onSelect: year => { setYearId(year.id); setSemesterId(undefined) } })} columns={[{ title: 'Năm học', dataIndex: 'code' }, { title: 'Bắt đầu', dataIndex: 'start_year', width: 90 }, { title: 'Kết thúc', dataIndex: 'end_year', width: 90 }]} />
      </ManagementPanel>
    } right={
      <ManagementPanel title={selectedYear ? `Học kỳ · ${selectedYear.code}` : 'Chọn năm học'} tabs={<Space wrap><Button permission={calendarPermissions.create} action="add" type="primary" disabled={!selectedYear || visibleSemesters.length >= 3 || loading || saving} onClick={() => open('semester')}>Thêm học kỳ</Button><Button permission={calendarPermissions.update} action="edit" disabled={!selectedSemester || loading || saving} onClick={() => open('semester', true)}>Sửa học kỳ</Button></Space>}>
        <SimpleDataTable<Semester> rowKey="id" pagination={false} dataSource={visibleSemesters} emptyText={selectedYear ? 'Năm học này chưa có học kỳ' : 'Chọn năm học để xem học kỳ'} {...singleRowSelection<Semester>({ selectedKey: semesterId, disabled: loading || saving, label: semester => `Chọn học kỳ ${semester.number}`, onSelect: semester => setSemesterId(semester.id) })} columns={[{ title: 'Học kỳ', dataIndex: 'number', render: value => `Học kỳ ${value}` }, { title: 'Năm học', dataIndex: 'academic_year_code', render: value => <StatusBadge>{value}</StatusBadge> }]} />
      </ManagementPanel>
    } />
    <FormModal saveDisabled={!can(editor?.id ? calendarPermissions.update : calendarPermissions.create)} open={!!editor} title={`${editor?.id ? 'Sửa' : 'Thêm'} ${editor?.kind === 'year' ? 'năm học' : `học kỳ · ${selectedYear?.code ?? ''}`}`} formId={formId} saving={saving} onCancel={() => setEditor(undefined)}>
      <Form form={form} id={formId} name="academic-calendar" layout="vertical" disabled={saving} onFinish={save}>
        {editor?.kind === 'year' ? <Form.Item name="startYear" label="Năm bắt đầu" extra="Mã năm học và năm kết thúc được tạo tự động, ví dụ 2026 → 2026–2027." rules={[{ required: true }, { validator: (_, value) => years.some(year => year.start_year === value && year.id !== editor.id) ? Promise.reject(new Error('Năm học này đã tồn tại')) : Promise.resolve() }]}><InputNumber min={2020} max={2100} precision={0} style={{ width: '100%' }} /></Form.Item> : <Form.Item name="number" label="Học kỳ" extra="Học kỳ thuộc năm học đang chọn; không thay đổi liên kết với đợt đồ án." rules={[{ required: true }, { validator: (_, value) => visibleSemesters.some(semester => semester.number === value && semester.id !== editor?.id) ? Promise.reject(new Error('Học kỳ này đã tồn tại trong năm học')) : Promise.resolve() }]}><InputNumber min={1} max={3} precision={0} style={{ width: '100%' }} /></Form.Item>}
      </Form>
    </FormModal>
  </ManagementWorkspace>
}
