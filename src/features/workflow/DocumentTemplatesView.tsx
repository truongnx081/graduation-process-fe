import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Card, Form, FormDrawer, Input, Popconfirm, Space, Table, Tag, Upload } from '@/components/ui'
import { DeleteOutlined, DownloadOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, UndoOutlined, UploadOutlined } from '@ant-design/icons'
import { ManagementWorkspace, SimpleDataTable } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type DocumentTemplate } from '@/services/api/workflowService'
import { TemplatePreviewModal } from './TemplatePreview'

const errorText = (error: unknown) => friendlyError(error, 'Không thực hiện được yêu cầu. Vui lòng thử lại.')
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

const TAGS: { tag: string; meaning: string; used: string }[] = [
  { tag: '{title}', meaning: 'Tên đề tài', used: 'Cả hai mẫu' },
  { tag: '{title_en}', meaning: 'Tên đề tài tiếng Anh (sinh viên nhập khi đăng ký hoặc nộp lại đề cương; để trống nếu chưa có)', used: 'Cả hai mẫu' },
  { tag: '{supervisor}', meaning: 'Họ tên giảng viên hướng dẫn', used: 'Cả hai mẫu' },
  { tag: '{major}', meaning: 'Ngành đào tạo', used: 'Giải trình' },
  { tag: '{round_name}', meaning: 'Tên đợt đồ án', used: 'Cả hai mẫu' },
  { tag: '{start_date} / {end_date}', meaning: 'Ngày bắt đầu / kết thúc của đợt (theo thời gian đăng ký của đợt)', used: 'Đề cương' },
  { tag: '{day} {month} {year}', meaning: 'Ngày, tháng, năm nộp bản gần nhất', used: 'Cả hai mẫu' },
  { tag: '{student1} / {student2}', meaning: 'Sinh viên thứ nhất / thứ hai, dạng "Họ tên - Mã SV"', used: 'Giải trình' },
  { tag: '{student1_name} / {student2_name}', meaning: 'Chỉ họ tên sinh viên', used: 'Giải trình' },
  { tag: '{student_name}', meaning: 'Họ tên sinh viên đã ký', used: 'Đề cương' },
  { tag: '{#students}{name} - {code}{/students}', meaning: 'Lặp theo từng sinh viên (đặt trong một đoạn văn)', used: 'Đề cương' },
  { tag: '{@content}', meaning: 'Toàn bộ nội dung đề cương (đoạn văn, danh sách, bảng). Đặt một mình trong một đoạn', used: 'Đề cương' },
  { tag: '{#rows}{no} {request} {revised} {reason}{/rows}', meaning: 'Các dòng giải trình. Đặt {#rows} ở ô đầu và {/rows} ở ô cuối của một dòng bảng', used: 'Giải trình' },
  { tag: '{%sign_lecturer}', meaning: 'Hình chữ ký giảng viên hướng dẫn', used: 'Cả hai mẫu' },
  { tag: '{%sign_student}', meaning: 'Hình chữ ký sinh viên đã ký', used: 'Đề cương' },
  { tag: '{#signers}{%sign}{name}{/signers}', meaning: 'Lặp theo từng sinh viên đã ký (1 hoặc 2 người): hình chữ ký và họ tên', used: 'Đề cương' },
  { tag: '{%sign_student1} / {%sign_student2}', meaning: 'Hình chữ ký đặt theo sinh viên thứ nhất / thứ hai', used: 'Giải trình' },
  { tag: '{#student2}...{/student2}', meaning: 'Chỉ hiện đoạn đó khi có sinh viên thứ hai (cũng dùng được với {#title_en}, {#major})', used: 'Giải trình' },
]

export function DocumentTemplatesView() {
  const { message } = App.useApp()
  const [items, setItems] = useState<DocumentTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [creating, setCreating] = useState(false)
  const [previewing, setPreviewing] = useState<DocumentTemplate | null>(null)
  const [newFile, setNewFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<{ code: string; name: string }>()

  const load = useCallback(async () => {
    setLoading(true)
    try { setItems(await workflowService.documents.list()) }
    catch (error) { message.error(errorText(error)) }
    finally { setLoading(false) }
  }, [message])
  useEffect(() => { void load() }, [load])

  const download = async (item: DocumentTemplate) => {
    setBusy(`download:${item.code}`)
    try {
      const bytes = await workflowService.documents.download(item.code)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
      const link = document.createElement('a')
      link.href = url; link.download = item.file_name ?? `${item.code}.docx`
      document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const upload = async (item: DocumentTemplate, file: File) => {
    setBusy(`upload:${item.code}`)
    try { await workflowService.documents.upload(item.code, file); message.success('Đã cập nhật mẫu. Các lần xuất tiếp theo sẽ dùng mẫu mới.'); await load() }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const create = async (values: { code: string; name: string }) => {
    setSaving(true)
    try {
      await workflowService.documents.create(values.code.trim().toUpperCase(), values.name.trim(), newFile)
      message.success(newFile ? 'Đã thêm mẫu văn bản' : 'Đã thêm mẫu. Tải tệp Word lên sau khi soạn xong.'); setCreating(false); setNewFile(null); form.resetFields(); await load()
    } catch (error) { message.error(errorText(error)) }
    finally { setSaving(false) }
  }
  const remove = async (item: DocumentTemplate) => {
    setBusy(`remove:${item.code}`)
    try { await workflowService.documents.remove(item.code); message.success('Đã xóa mẫu'); await load() }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const reset = async (item: DocumentTemplate) => {
    setBusy(`reset:${item.code}`)
    try { await workflowService.documents.reset(item.code); message.success('Đã khôi phục mẫu mặc định'); await load() }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }

  return <ManagementWorkspace title="Mẫu văn bản" scrollBody loading={loading}
    description="Mẫu Word dùng để xuất Đề cương và Giải trình chỉnh sửa ra PDF/Word. Giải trình có hai mẫu: 1 sinh viên và 2 sinh viên, hệ thống tự chọn theo số thành viên của đề tài. Tải mẫu về, chỉnh trong Word rồi tải lên lại; dữ liệu của đề tài được điền vào các thẻ {…}."
    actions={[{ key: 'add', content: <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setNewFile(null); setCreating(true) }}>Thêm mẫu mới</Button> }, { key: 'refresh', content: <Button icon={<ReloadOutlined />} onClick={() => void load()}>Làm mới</Button> }]}>
    <SimpleDataTable<DocumentTemplate> rowKey="code" dataSource={items} columns={[
      { title: 'Mẫu', dataIndex: 'name' },
      { title: 'Tệp hiện tại', dataIndex: 'file_name', render: (value: string | null) => value ?? <Tag color="orange">Chưa có tệp</Tag> },
      { title: 'Mã', dataIndex: 'code', render: (value: string) => <code>{value}</code> },
      { title: 'Trạng thái', dataIndex: 'is_default', render: (value: boolean, item) => item.built_in === false ? <Tag color="green">Mẫu thêm mới</Tag> : <Tag color={value ? 'default' : 'blue'}>{value ? 'Mẫu mặc định' : 'Đã tùy chỉnh'}</Tag> },
      { title: 'Cập nhật', dataIndex: 'updated_at', render: (value: string | undefined, item) => `${dateText(value)}${item.updated_by ? ` · ${item.updated_by}` : ''}` },
      {
        title: '', key: 'actions', render: (_: unknown, item) => <Space wrap>
          <Button size="small" icon={<EyeOutlined />} disabled={!item.file_name} onClick={() => setPreviewing(item)}>Xem PDF</Button>
          <Button size="small" icon={<DownloadOutlined />} disabled={!item.file_name} loading={busy === `download:${item.code}`} onClick={() => void download(item)}>Tải mẫu về</Button>
          <Upload accept=".docx" maxCount={1} showUploadList={false} beforeUpload={file => { void upload(item, file); return false }}>
            <Button size="small" type="primary" icon={<UploadOutlined />} loading={busy === `upload:${item.code}`}>{item.file_name ? 'Tải mẫu mới lên' : 'Tải tệp lên'}</Button>
          </Upload>
          {item.built_in === false
            ? <Popconfirm destructive title="Xóa mẫu này?" description="Không xóa được nếu một bước của quy trình đang dùng mẫu." okText="Xóa" cancelText="Hủy" onConfirm={() => void remove(item)}>
              <Button size="small" danger icon={<DeleteOutlined />} loading={busy === `remove:${item.code}`}>Xóa</Button>
            </Popconfirm>
            : <Popconfirm destructive title="Khôi phục mẫu mặc định?" description="Mẫu hiện tại sẽ bị thay bằng mẫu gốc của hệ thống." okText="Khôi phục" cancelText="Hủy" onConfirm={() => void reset(item)}>
              <Button size="small" icon={<UndoOutlined />} disabled={item.is_default} loading={busy === `reset:${item.code}`}>Khôi phục mặc định</Button>
            </Popconfirm>}
        </Space>,
      },
    ]} />
    <TemplatePreviewModal code={previewing?.code ?? null} name={previewing?.name} onClose={() => setPreviewing(null)} />
    <FormDrawer open={creating} title="Thêm mẫu văn bản" saveLabel="Thêm mẫu" formId="document-template-form" saving={saving} onCancel={() => setCreating(false)}>
      <Form id="document-template-form" form={form} layout="vertical" onFinish={values => void create(values)}>
        <Form.Item name="name" label="Tên mẫu" rules={[{ required: true, whitespace: true, message: 'Nhập tên mẫu' }]}><Input maxLength={150} placeholder="Ví dụ: Phiếu nhận xét giữa kỳ" /></Form.Item>
        <Form.Item name="code" label="Mã mẫu" extra="Chữ không dấu, số và dấu gạch dưới, ví dụ NHANXET_GIUAKY. Mã dùng để chọn mẫu trong cấu hình bước và không đổi được sau khi tạo." rules={[{ required: true, message: 'Nhập mã mẫu' }, { pattern: /^[A-Za-z][A-Za-z0-9_]{1,49}$/, message: 'Chữ không dấu, số, dấu gạch dưới; bắt đầu bằng chữ; 2-50 ký tự' }]}>
          <Input maxLength={50} placeholder="NHANXET_GIUAKY" style={{ textTransform: 'uppercase' }} />
        </Form.Item>
        <div style={{ marginBottom: 6 }}>Tệp Word (.docx) <span style={{ color: '#8a94a6' }}>(không bắt buộc, có thể tải lên sau)</span></div>
        <Upload accept=".docx" maxCount={1} fileList={newFile ? [{ uid: 'new', name: newFile.name, status: 'done' }] : []} beforeUpload={file => { setNewFile(file); return false }} onRemove={() => { setNewFile(null) }}>
          <Button icon={<UploadOutlined />}>Chọn tệp</Button>
        </Upload>
        <div style={{ color: '#8a94a6', fontSize: 12, marginTop: 8 }}>Chưa có tệp thì cứ tạo mẫu trước, chọn mẫu trong popup "Form / mẫu" của bước, rồi tải tệp Word lên sau. Tag của từng trường được tạo ở popup đó. Tối đa 5MB.</div>
      </Form>
    </FormDrawer>
    <Alert style={{ marginTop: 12 }} type="info" showIcon title="Cách chỉnh mẫu"
      description="Giữ nguyên các thẻ trong dấu ngoặc nhọn như {title}, {supervisor}. Có thể đổi chữ, phông, logo, lề và bố cục xung quanh thẻ tùy ý. Nếu xuất file báo mẫu lỗi, hãy kiểm tra các thẻ bị gõ thiếu dấu { } hoặc bị ngắt dòng giữa chừng." />
    <Card size="small" title="Các thẻ có thể dùng trong mẫu" style={{ marginTop: 12 }}>
      <Table size="small" pagination={false} rowKey="tag" dataSource={TAGS} columns={[
        { title: 'Thẻ', dataIndex: 'tag', width: 340, render: (value: string) => <code>{value}</code> },
        { title: 'Ý nghĩa', dataIndex: 'meaning' },
        { title: 'Dùng trong', dataIndex: 'used', width: 120 },
      ]} />
    </Card>
  </ManagementWorkspace>
}
