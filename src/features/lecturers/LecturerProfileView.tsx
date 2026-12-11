import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, ErrorState, Form, FilterField, FormDrawer, ManagementWorkspace, Popconfirm, RichTextEditor, RichTextView, Select, SimpleDataTable, Switch, Tag, TextArea } from '@/components/ui'
import { lecturerDirectoryService, type LecturerEntry, type LecturerTopic } from '@/services/api/lecturerDirectoryService'
import type { User } from '@/features/auth/types'

const err = (error: unknown) => (error as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const STAFF_ROLES = ['ADMIN', 'FACULTY_STAFF']
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// Descriptions seeded as plain text become paragraphs so the editor keeps their line breaks.
const toHtml = (text?: string) => !text ? '' : /<\/?(p|ul|ol|li|table|h\d|strong|em|br)\b/i.test(text) ? text
  : text.split('\n').map(line => `<p>${escapeHtml(line)}</p>`).join('')

interface TopicForm { title: string; description?: string; requirements?: string; maxStudents: number; featured?: boolean }

/** Lecturers manage their own suggested topics; faculty office and admins manage every lecturer's. */
export function LecturerProfileView({ currentUser }: { currentUser: User }) {
  const { message } = App.useApp()
  const isStaff = [currentUser.role, ...(currentUser.roles ?? [])].some(r => !!r && STAFF_ROLES.includes(r.replace(/^ROLE_/, '')))
  const [lecturers, setLecturers] = useState<LecturerEntry[]>([])
  const [selectedId, setSelectedId] = useState<string>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<LecturerTopic | null>(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [form] = Form.useForm<TopicForm>()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setLecturers(await lecturerDirectoryService.list(true))
      setError('')
    } catch (e) { setError(err(e)) } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])

  const visible = useMemo(() => isStaff ? lecturers : lecturers.filter(l => String(l.id) === String(currentUser.id)), [isStaff, lecturers, currentUser.id])
  const current = visible.find(l => l.id === selectedId) ?? visible.find(l => String(l.id) === String(currentUser.id)) ?? visible[0]
  useEffect(() => { setTags(current?.expertise ?? []) }, [current])

  const openForm = (topic: LecturerTopic | null) => {
    setEditing(topic)
    form.setFieldsValue({ title: topic?.title ?? '', description: toHtml(topic?.description), requirements: topic?.requirements ?? '', maxStudents: topic?.maxStudents ?? 1, featured: topic?.featured ?? false })
    setOpen(true)
  }

  const submit = async () => {
    if (!current) return
    const values = await form.validateFields()
    setSaving(true)
    try {
      const input = { title: values.title, description: values.description ?? '', requirements: values.requirements ?? '', maxStudents: values.maxStudents, featured: !!values.featured }
      if (editing) await lecturerDirectoryService.updateTopic(editing.id, { ...input, lecturerId: current.id })
      else await lecturerDirectoryService.createTopic({ ...input, lecturerId: current.id })
      message.success('Đã lưu đề tài')
      setOpen(false)
      await load()
    } catch (e) { message.error(err(e)) } finally { setSaving(false) }
  }

  const remove = async (topic: LecturerTopic) => {
    try { await lecturerDirectoryService.deleteTopic(topic.id); message.success('Đã xóa đề tài'); await load() } catch (e) { message.error(err(e)) }
  }

  const saveTags = async () => {
    if (!current) return
    try { await lecturerDirectoryService.saveExpertise(current.id, tags); message.success('Đã lưu chuyên môn'); await load() } catch (e) { message.error(err(e)) }
  }

  const filters = (
    <>
      {isStaff && (
        <FilterField label="Giảng viên" htmlFor="lecturer-select">
          <Select id="lecturer-select" showSearch optionFilterProp="label" value={current?.id} onChange={setSelectedId}
            options={lecturers.map(l => ({ value: l.id, label: `${l.fullName} (${l.topics.length})` }))} />
        </FilterField>
      )}
      <FilterField label="Chuyên về (tối đa 10 thẻ)" htmlFor="lecturer-tags">
        <Select id="lecturer-tags" mode="tags" value={tags} onChange={setTags} tokenSeparators={[',']} maxCount={10} open={false} placeholder="Nhập chuyên môn rồi Enter" />
      </FilterField>
    </>
  )

  return (
    <ManagementWorkspace
      title="Đề tài gợi ý của giảng viên"
      loading={loading}
      filters={filters}
      actions={[
        { key: 'tags', content: <Button disabled={!current} onClick={() => void saveTags()}>Lưu chuyên môn</Button> },
        { key: 'add', content: <Button action="add" type="primary" disabled={!current} onClick={() => openForm(null)}>Thêm đề tài</Button> },
      ]}
    >
      {error && <ErrorState message={error} />}
      <SimpleDataTable<LecturerTopic>
        rowKey="id"
        dataSource={current?.topics ?? []}
        columns={[
          { title: 'Tên đề tài', dataIndex: 'title', render: (v, row) => <>{v}{row.featured && <Tag color="gold" style={{ marginLeft: 6 }}>Nổi bật</Tag>}</> },
          { title: 'Nội dung đề tài', dataIndex: 'description', render: v => v ? <div style={{ maxHeight: 160, overflow: 'auto' }}><RichTextView html={v} /></div> : '—' },
          { title: 'Yêu cầu đối với sinh viên', dataIndex: 'requirements', render: v => v || '—' },
          { title: 'Số lượng SV', dataIndex: 'maxStudents', width: 110 },
          {
            title: 'Thao tác', width: 150,
            render: (_, row) => (
              <>
                <Button size="small" action="edit" onClick={() => openForm(row)}>Sửa</Button>{' '}
                <Popconfirm destructive title="Xóa đề tài này?" onConfirm={() => void remove(row)}>
                  <Button size="small" action="delete" danger>Xóa</Button>
                </Popconfirm>
              </>
            ),
          },
        ]}
      />
      <FormDrawer open={open} title={editing ? 'Sửa đề tài' : 'Thêm đề tài'} subtitle={current?.fullName} width={720} formId="lecturer-topic-form" saving={saving} onCancel={() => setOpen(false)}>
        <Form id="lecturer-topic-form" form={form} layout="vertical" onFinish={() => void submit()}>
          <Form.Item name="title" label="Tên đề tài" rules={[{ required: true, whitespace: true, message: 'Nhập tên đề tài' }, { max: 2000 }]}><TextArea rows={3} /></Form.Item>
          <Form.Item name="description" label="Nội dung đề tài"><RichTextEditor placeholder="Mô tả nội dung, mục tiêu, kết quả mong đợi... Có thể dùng danh sách và bảng." /></Form.Item>
          <Form.Item name="requirements" label="Yêu cầu đối với sinh viên" rules={[{ max: 4000 }]}><TextArea rows={3} /></Form.Item>
          <Form.Item name="maxStudents" label="Số lượng sinh viên tối đa" rules={[{ required: true }]}><Select options={[{ value: 1, label: '1 sinh viên' }, { value: 2, label: '2 sinh viên' }]} /></Form.Item>
          <Form.Item name="featured" label="Đề tài nổi bật (hiện ở đầu dòng giảng viên)" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </FormDrawer>
    </ManagementWorkspace>
  )
}
