import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Card, Col, Form, Input, Modal, Popconfirm, Row, Select, Space, Statistic, Tabs, Tag, Tooltip, Typography, Upload, RichTextEditor, EmailPreview } from '@/components/ui'
import { EditOutlined, EyeOutlined, MailOutlined, RedoOutlined, ReloadOutlined, UndoOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { ManagementWorkspace, SimpleDataTable } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import {
  PRIORITY_OPTIONS, notificationService, priorityOf,
  type MailDelivery, type NotificationPriority, type NotificationTemplate, type TemplatePreview,
} from '@/services/api/notificationService'

const errorText = (error: unknown) => friendlyError(error, 'Không thực hiện được yêu cầu. Vui lòng thử lại.')
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

const DELIVERY_STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Đang chờ gửi', color: 'gold' },
  SENT: { label: 'Đã gửi', color: 'green' },
  FAILED: { label: 'Thất bại', color: 'red' },
}

const editorBody = (body: string) => /<(p|h[1-6]|table|ul|ol|blockquote)(\s|>)/i.test(body) ? body
  : body.split(/\r?\n/).map(line => `<p>${line.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`).join('')

interface TemplateForm { subject: string; body: string; priority: NotificationPriority }

export function TemplatesTab() {
  const { message } = App.useApp()
  const [form] = Form.useForm<TemplateForm>()
  const [items, setItems] = useState<NotificationTemplate[]>([])
  const [variables, setVariables] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<NotificationTemplate>()
  const [wordFile, setWordFile] = useState<File>()
  const [preview, setPreview] = useState<TemplatePreview>()
  const [previewOpen, setPreviewOpen] = useState(false)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [templates, vars] = await Promise.all([notificationService.admin.templates(), notificationService.admin.variables()])
      setItems(templates); setVariables(vars)
    } catch (error) { message.error(errorText(error)) }
    finally { setLoading(false) }
  }, [message])
  useEffect(() => { void load() }, [load])

  const edit = (item: NotificationTemplate) => {
    setEditing(item); setPreview(undefined); setPreviewOpen(false); setWordFile(undefined)
    form.setFieldsValue({ subject: item.subject, body: editorBody(item.body), priority: item.priority })
  }
  const insertVariable = (name: string) => {
    if (wordFile) return
    form.setFieldValue('body', `${form.getFieldValue('body') ?? ''}<p>{{${name}}}</p>`)
  }
  const runPreview = async () => {
    const { subject, body } = form.getFieldsValue()
    setBusy('preview')
    try { setPreview(await notificationService.admin.preview(subject ?? '', body ?? '')); setPreviewOpen(true) }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const save = async () => {
    if (!editing) return
    const values = await form.validateFields()
    setBusy('save')
    try {
      if (wordFile) await notificationService.admin.saveWord(editing.code, wordFile, values.subject, values.priority)
      else await notificationService.admin.saveTemplate(editing.code, values)
      message.success('Đã lưu mẫu thông báo'); setEditing(undefined); await load()
    } catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const importWord = async (file: File) => {
    setBusy('import')
    try {
      const imported = await notificationService.admin.importWord(file)
      form.setFieldValue('body', imported.body); setWordFile(file)
      message.success('Đã đọc Word. Bấm Xem trước để kiểm tra rồi bấm Lưu mẫu.')
    } catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const downloadWord = async (item: NotificationTemplate) => {
    setBusy(`download:${item.code}`)
    try {
      const bytes = await notificationService.admin.downloadWord(item.code)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
      const link = document.createElement('a'); link.href = url; link.download = item.word_file_name || `${item.code}.docx`; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const test = async (item: NotificationTemplate) => {
    setBusy(`test:${item.code}`)
    try { await notificationService.admin.testTemplate(item.code); message.success('Đã đưa email thử vào hàng đợi, gửi đến email của bạn') }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }
  const reset = async (item: NotificationTemplate) => {
    setBusy(`reset:${item.code}`)
    try { await notificationService.admin.resetTemplate(item.code); message.success('Đã khôi phục mẫu mặc định'); await load() }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }

  return <>
    <Alert style={{ marginBottom: 12 }} type="info" showIcon title="Cập nhật mẫu email bằng Word"
      description="Tải mẫu về, chỉnh nội dung và giữ nguyên các biến {{tenBien}}. Chọn Sửa → Tải Word lên → Xem trước (cửa sổ riêng) → Lưu mẫu. Hỗ trợ chữ đậm/nghiêng, tiêu đề, danh sách và bảng đơn giản; không giữ bố cục trang, ảnh, header/footer. Mẫu tự động áp dụng cho thông báo phát sinh sau khi lưu." />
    <Space style={{ marginBottom: 12 }}>
      <Button icon={<ReloadOutlined />} loading={loading} onClick={() => void load()}>Làm mới</Button>
    </Space>
    <SimpleDataTable<NotificationTemplate> rowKey="code" loading={loading} dataSource={items} columns={[
      { title: 'Loại thông báo', dataIndex: 'name', render: (value: string, item) => <>
        <div style={{ fontWeight: 600 }}>{value}</div>
        {item.description && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{item.description}</Typography.Text>}
      </> },
      { title: 'Tiêu đề', dataIndex: 'subject' },
      { title: 'Ưu tiên', dataIndex: 'priority', width: 120, render: (value: string) => <Tag color={priorityOf(value).color}>{priorityOf(value).label}</Tag> },
      { title: 'Trạng thái', dataIndex: 'customized', width: 140, render: (value: boolean) => <Tag color={value ? 'blue' : 'default'}>{value ? 'Đã tuỳ chỉnh' : 'Mẫu mặc định'}</Tag> },
      { title: 'Cập nhật', dataIndex: 'updated_at', render: (value: string | undefined, item) => `${dateText(value)}${item.updated_by_name ? ` · ${item.updated_by_name}` : ''}` },
      {
        title: '', key: 'actions', render: (_: unknown, item) => <Space wrap>
          <Button size="small" type="primary" disabled={!!busy} icon={<EditOutlined />} onClick={() => edit(item)}>Sửa</Button>
          <Button size="small" disabled={!!busy} icon={<UploadOutlined />} onClick={() => edit(item)}>Upload template Word</Button>
          <Button size="small" disabled={!!busy} icon={<DownloadOutlined />} onClick={() => void downloadWord(item)}>Tải Word</Button>
          <Tooltip title="Gửi một email mẫu với dữ liệu giả đến email của bạn">
            <Button size="small" disabled={!!busy} icon={<MailOutlined />} loading={busy === `test:${item.code}`} onClick={() => void test(item)}>Gửi thử</Button>
          </Tooltip>
          <Popconfirm title="Khôi phục mẫu mặc định?" description="Nội dung đã tuỳ chỉnh sẽ bị thay bằng mẫu gốc." okText="Khôi phục" cancelText="Hủy" onConfirm={() => void reset(item)}>
            <Button size="small" icon={<UndoOutlined />} disabled={!!busy || !item.customized} loading={busy === `reset:${item.code}`}>Khôi phục</Button>
          </Popconfirm>
        </Space>,
      },
    ]} />

    <Modal open={!!editing} width="min(960px, 96vw)" style={{ top: 24 }} styles={{ body: { maxHeight: 'calc(100vh - 220px)', overflowY: 'auto', overflowX: 'hidden' } }} title={editing ? `Sửa mẫu: ${editing.name}` : ''} onCancel={() => { if (!busy) setEditing(undefined) }} mask={{ closable: !busy }} closable={!busy} destroyOnHidden
      footer={[
        <Button key="preview" disabled={!!busy} icon={<EyeOutlined />} loading={busy === 'preview'} onClick={() => void runPreview()}>Xem trước</Button>,
        <Button key="cancel" disabled={!!busy} onClick={() => setEditing(undefined)}>Hủy</Button>,
        <Button key="save" disabled={!!busy} type="primary" loading={busy === 'save'} onClick={() => void save()}>Lưu mẫu</Button>,
      ]}>
      <div>
          {editing?.code === 'CAMPAIGN_OVERVIEW' && <Alert type="info" showIcon style={{ marginBottom: 12 }} title="Mẫu tổng quan quy trình"
            description="Bắt buộc đặt {{bangQuyTrinh}} đúng một lần trong một đoạn riêng bên ngoài bảng. Hệ thống lấy bước và thời gian từ đợt được chọn khi soạn email tổng quan. Không nhập sẵn bảng quy trình hoặc lịch cố định trong Word." />}
          <Space wrap style={{ marginBottom: 12 }}>
            <Upload accept=".docx" showUploadList={false} beforeUpload={file => { void importWord(file); return false }} disabled={!!busy}>
              <Button icon={<UploadOutlined />} loading={busy === 'import'} disabled={!!busy}>Tải Word lên (tối đa 5MB)</Button>
            </Upload>
            {wordFile && <Tag>{wordFile.name} · Chưa lưu</Tag>}
          </Space>
          {wordFile && <Alert type="info" style={{ marginBottom: 12 }} title="Nội dung lấy từ Word" description="Để sửa nội dung, chỉnh file Word rồi tải lại. Tiêu đề email và mức ưu tiên được thiết lập bên dưới." />}
          <Form form={form} layout="vertical" disabled={!!busy}>
            <Form.Item name="priority" label="Mức ưu tiên" rules={[{ required: true }]}>
              <Select options={PRIORITY_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
            <Form.Item name="subject" label="Tiêu đề email" rules={[{ required: true, message: 'Nhập tiêu đề' }, { max: 255 }]}>
              <Input />
            </Form.Item>
            <Form.Item name="body" label="Nội dung" rules={[{ required: true, message: 'Nhập nội dung' }]}
              extra="Hệ thống tự thêm tiêu đề, nút truy cập và chữ ký. Chỉ đặt lời nhắc bỏ qua khi đã hoàn thành trong các mẫu nhắc hạn.">
              <RichTextEditor disabled={!!busy || !!wordFile} />
            </Form.Item>
          </Form>
          <div>
            <Typography.Text type="secondary">Bấm để chèn biến vào cuối nội dung:</Typography.Text>
            <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {variables.map(name => <Tag key={name} style={{ cursor: wordFile || busy ? 'default' : 'pointer' }} onClick={() => { if (!busy) insertVariable(name) }}>{`{{ ${name} }}`}</Tag>)}
            </div>
          </div>
      </div>
    </Modal>

    <Modal open={previewOpen} width="min(760px, 96vw)" style={{ top: 24 }} title={preview ? `Xem trước: ${preview.subject}` : 'Xem trước'} footer={<Button onClick={() => setPreviewOpen(false)}>Đóng</Button>} onCancel={() => setPreviewOpen(false)} destroyOnHidden>
      {preview && <EmailPreview html={preview.html} />}
    </Modal>
  </>
}

function DeliveriesTab() {
  const { message } = App.useApp()
  const [items, setItems] = useState<MailDelivery[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [status, setStatus] = useState<string>()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [rows, counts] = await Promise.all([
        notificationService.admin.deliveries({ status, q: search || undefined }),
        notificationService.admin.deliveryStats(),
      ])
      setItems(rows); setStats(counts)
    } catch (error) { message.error(errorText(error)) }
    finally { setLoading(false) }
  }, [message, search, status])
  useEffect(() => { void load() }, [load])

  const retry = async (item: MailDelivery) => {
    setBusy(item.id)
    try { await notificationService.admin.retry(item.id); message.success('Đã đưa email vào hàng đợi gửi lại'); await load() }
    catch (error) { message.error(errorText(error)) }
    finally { setBusy('') }
  }

  return <>
    <Row gutter={12} style={{ marginBottom: 12 }}>
      {Object.entries(DELIVERY_STATUS).map(([key, meta]) => <Col key={key} xs={8}>
        <Card size="small"><Statistic title={meta.label} value={Number(stats[key] ?? 0)} /></Card>
      </Col>)}
    </Row>
    {Number(stats.FAILED ?? 0) > 0 && <Alert style={{ marginBottom: 12 }} type="warning" showIcon
      title={`Có ${stats.FAILED} email gửi thất bại. Lọc theo trạng thái “Thất bại” để xem lỗi và gửi lại.`} />}
    <Space wrap style={{ marginBottom: 12 }}>
      <Select allowClear placeholder="Trạng thái" style={{ width: 180 }} value={status} onChange={setStatus}
        options={Object.entries(DELIVERY_STATUS).map(([value, meta]) => ({ value, label: meta.label }))} />
      <Input.Search allowClear placeholder="Tìm theo email người nhận hoặc tiêu đề" style={{ width: 320 }}
        value={query} onChange={event => setQuery(event.target.value)} onSearch={value => setSearch(value.trim())} />
      <Button icon={<ReloadOutlined />} onClick={() => void load()}>Làm mới</Button>
    </Space>
    <SimpleDataTable<MailDelivery> rowKey="id" loading={loading} dataSource={items} columns={[
      { title: 'Thời gian', dataIndex: 'created_at', width: 170, render: (value: string, item) => <>
        <div>{dateText(value)}</div>
        {item.sent_at && <Typography.Text type="secondary" style={{ fontSize: 12 }}>Gửi: {dateText(item.sent_at)}</Typography.Text>}
      </> },
      { title: 'Người nhận', dataIndex: 'recipient_email', render: (value: string, item) => <>
        <div>{value}</div>
        {(item.cc || item.bcc) && <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {[item.cc && `CC: ${item.cc}`, item.bcc && `BCC: ${item.bcc}`].filter(Boolean).join(' · ')}
        </Typography.Text>}
      </> },
      { title: 'Tiêu đề', dataIndex: 'subject', render: (value: string, item) => <>
        <div>{value}</div>
        {item.round_name && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{item.round_name}</Typography.Text>}
      </> },
      { title: 'Ưu tiên', dataIndex: 'priority', width: 110, render: (value: string) => <Tag color={priorityOf(value).color}>{priorityOf(value).label}</Tag> },
      { title: 'Trạng thái', dataIndex: 'status', width: 150, render: (value: string, item) => {
        const meta = DELIVERY_STATUS[value] ?? { label: value, color: 'default' }
        const tag = <Tag color={meta.color}>{meta.label}{item.attempts > 1 ? ` · ${item.attempts} lần` : ''}</Tag>
        return item.last_error ? <Tooltip title={item.last_error}>{tag}</Tooltip> : tag
      } },
      { title: '', key: 'actions', width: 110, render: (_: unknown, item) => item.status === 'FAILED'
        ? <Button size="small" icon={<RedoOutlined />} loading={busy === item.id} onClick={() => void retry(item)}>Gửi lại</Button>
        : null },
    ]} />
  </>
}

export function NotificationSettingsView() {
  return <ManagementWorkspace title="Cấu hình thông báo" scrollBody
    description="Chỉnh mẫu email/thông báo hệ thống gửi tự động và theo dõi lịch sử gửi. Thông báo chung theo mốc của đợt được tạo ở màn hình Lịch trình đợt.">
    <Tabs items={[
      { key: 'templates', label: 'Mẫu thông báo', children: <TemplatesTab /> },
      { key: 'deliveries', label: 'Lịch sử gửi', children: <DeliveriesTab /> },
    ]} />
  </ManagementWorkspace>
}

export function EmailTemplatesView() {
  return <ManagementWorkspace title="Mẫu email" scrollBody description="Quản lý mẫu email dùng trong thông báo tự động và thông báo theo đợt."><TemplatesTab /></ManagementWorkspace>
}
