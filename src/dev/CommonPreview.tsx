import { useId, useState } from 'react'
import { App, Alert, Button, DeadlineIndicator, ReviewLayout, Card, Checkbox, DatePicker, EmptyState, ErrorState, FilterField, Form, FormModal, Input, InputNumber, ManagementWorkspace, PageHeader, Popup, Popconfirm, Select, SimpleDataTable, Space, StatusBadge, Switch, TreeDataTable, singleRowSelection } from '@/components/ui'
import './preview.scss'

const records = [
  { id: '1', name: 'Quản lý đồ án tốt nghiệp', owner: 'Nguyễn Minh Anh', status: 'Đang thực hiện' },
  { id: '2', name: 'Thư viện tài liệu số', owner: 'Trần Hoàng Nam', status: 'Chờ xét duyệt' },
  { id: '3', name: 'Cổng thông tin đào tạo', owner: 'Lê Thu Hà', status: 'Đang thực hiện' },
]
export function Preview() {
  const { message, modal } = App.useApp()
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [applied, setApplied] = useState('')
  const [selected, setSelected] = useState<string>()
  const [form] = Form.useForm()
  const formId = useId()
  return <main className="common-preview">
    <PageHeader context="GIAO DIỆN DÙNG CHUNG" title="Nhất quán trên mọi màn hình" description="Bản xem thử độc lập, dùng dữ liệu minh họa và không gọi API nghiệp vụ." />
    <Card title="Nút và popup">
      <Space wrap>
        <Button action="add" type="primary" onClick={() => setFormOpen(true)}>Mở biểu mẫu</Button>
        <Button action="view" onClick={() => setDetailOpen(true)}>Xem chi tiết</Button>
        <Button action="review" onClick={() => setReviewOpen(true)}>Xét duyệt tài liệu</Button>
        <Button action="more" type="text">Nút phụ</Button><Button action="lock" disabled>Chưa khả dụng</Button><Button action="save" loading>Đang lưu</Button>
        <Popconfirm title="Xác nhận thao tác minh họa?" onConfirm={() => void message.success('Đã xác nhận trên bản xem thử')}><Button action="confirm" danger>Xác nhận</Button></Popconfirm>
        <Button action="save" onClick={() => modal.confirm({ title: 'Bỏ thay đổi chưa lưu?', content: 'Đây là hộp xác nhận dùng chung.', okText: 'Bỏ thay đổi', cancelText: 'Tiếp tục chỉnh' })}>Thay đổi chưa lưu</Button>
      </Space>
    </Card>
    <Card title="Ô nhập và lựa chọn">
      <div className="common-preview-fields">
        <Input label="Tên đề tài" placeholder="Nhập tên đề tài" required allowClear />
        <Input label="Email" value="email-chưa-hợp-lệ" readOnly error="Vui lòng nhập email hợp lệ" />
        <Input label="Ghi chú" disabled placeholder="Trường không thể chỉnh sửa" />
        <FilterField label="Trạng thái" htmlFor="preview-status"><Select id="preview-status" allowClear placeholder="Chọn trạng thái" options={[{ value: 'open', label: 'Đang thực hiện' }, { value: 'pending', label: 'Chờ xét duyệt' }]} /></FilterField>
        <FilterField label="Ngày nộp" htmlFor="preview-date"><DatePicker id="preview-date" format="DD/MM/YYYY" /></FilterField>
        <FilterField label="Số lượng" htmlFor="preview-count"><InputNumber id="preview-count" min={1} defaultValue={1} /></FilterField>
      </div>
      <Space wrap style={{ marginTop: 20 }}><Checkbox>Ghi nhớ lựa chọn</Checkbox><Switch aria-label="Bật thông báo" defaultChecked /><StatusBadge tone="success">Đang hoạt động</StatusBadge><StatusBadge tone="warning">Chờ xét duyệt</StatusBadge></Space>
    </Card>
    <section className="common-preview-workspace">
      <ManagementWorkspace title="Danh sách đề tài" selectionLabel={records.find(row => row.id === selected)?.name}
        filters={<FilterField label="Tìm đề tài" htmlFor="preview-query"><Input id="preview-query" value={query} onChange={event => setQuery(event.target.value)} allowClear placeholder="Tên đề tài hoặc sinh viên" /></FilterField>}
        onSearch={() => setApplied(query)} onReset={() => { setQuery(''); setApplied('') }}
        actions={[{ key: 'add', content: <Button action="add" type="primary" onClick={() => setFormOpen(true)}>Thêm đề tài</Button> }]}>
        <SimpleDataTable rowKey="id" dataSource={records.filter(row => `${row.name} ${row.owner}`.toLocaleLowerCase('vi').includes(applied.toLocaleLowerCase('vi')))}
          {...singleRowSelection<typeof records[number]>({ selectedKey: selected, onSelect: row => setSelected(row.id), label: row => `Chọn ${row.name}` })} scroll={{ x: 650 }} pagination={{ pageSize: 2 }}
          columns={[{ title: 'Đề tài', dataIndex: 'name' }, { title: 'Sinh viên', dataIndex: 'owner' }, { title: 'Trạng thái', dataIndex: 'status', render: value => <StatusBadge tone={value === 'Chờ xét duyệt' ? 'warning' : 'success'}>{value}</StatusBadge> }]} />
      </ManagementWorkspace>
    </section>
    <Card title="Bảng phân cấp"><div style={{ height: 300 }}><TreeDataTable rowKey="id" pagination={false} dataSource={[{ id: 'root', name: 'Quản lý đồ án', children: [{ id: 'child', name: 'Danh sách đề tài' }] }]} columns={[{ title: 'Tên menu', dataIndex: 'name' }]} /></div></Card>
    <Card title="Hạn xử lý"><Space wrap><DeadlineIndicator value="2026-10-21T09:00:00+07:00" now={Date.parse("2026-10-23T09:00:00+07:00")} /><DeadlineIndicator value="2026-10-24T09:00:00+07:00" now={Date.parse("2026-10-23T09:00:00+07:00")} /><DeadlineIndicator /></Space></Card>
    <Card title="Thông báo và trạng thái"><Space orientation="vertical" style={{ width: '100%' }}>
      <Alert type="success" title="Đã lưu thay đổi" /><ErrorState message="Không thể tải dữ liệu" onRetry={() => void message.info('Đã thử lại trên bản xem thử')} /><EmptyState />
    </Space></Card>
    <FormModal open={formOpen} formId={formId} title="Thêm đề tài" onCancel={() => setFormOpen(false)}>
      <Form id={formId} name="preview-thesis" form={form} layout="vertical" onFinish={() => { setFormOpen(false); form.resetFields(); void message.success('Biểu mẫu hợp lệ — không ghi dữ liệu') }}>
        <Form.Item name="title" label="Tên đề tài" rules={[{ required: true, whitespace: true }]}><Input placeholder="Nhập tên đề tài" /></Form.Item>
        <Form.Item name="description" label="Mô tả"><Input.TextArea rows={4} placeholder="Mục tiêu và phạm vi" /></Form.Item>
        <Form.Item name="status" label="Trạng thái"><Select options={[{ value: 'open', label: 'Đang thực hiện' }, { value: 'pending', label: 'Chờ xét duyệt' }]} /></Form.Item>
      </Form>
    </FormModal>
    <Popup variant="workspace" title="Xét duyệt tài liệu" open={reviewOpen} width={1200} onCancel={() => setReviewOpen(false)} footer={<Button action="cancel" onClick={() => setReviewOpen(false)}>Đóng</Button>}>
      <ReviewLayout information={<><h3>Thông tin hồ sơ</h3><p>Đề cương đồ án tốt nghiệp</p><StatusBadge tone="warning">Chờ xét duyệt</StatusBadge></>} feedback={<><h3>Phản hồi</h3><Input.TextArea aria-label="Nhận xét" placeholder="Nhập nhận xét cho sinh viên" rows={5} /><Button type="primary" style={{ marginTop: 16 }} onClick={() => { setReviewOpen(false); void message.success('Đã kiểm tra bố cục xét duyệt — không ghi dữ liệu') }}>Hoàn thành</Button></>}><article style={{ background: 'white', margin: 16, padding: 24 }}><h2>Đề cương đồ án</h2><p>Vùng xem tài liệu và phản hồi dùng chung. Trên điện thoại, các cột chuyển thành từng khối để đọc và thao tác.</p></article></ReviewLayout>
    </Popup>
    <Popup title="Chi tiết đề tài" open={detailOpen} onCancel={() => setDetailOpen(false)} footer={<Button action="cancel" onClick={() => setDetailOpen(false)}>Đóng</Button>}><p>Nội dung chi tiết dùng chung kiểu popup với biểu mẫu, có vùng nội dung cuộn và nút đóng rõ ràng.</p></Popup>
  </main>
}
