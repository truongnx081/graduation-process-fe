import type { FC } from 'react'
import { useState } from 'react'
import {
  Card,
  Row,
  Col,
  Tag,
  Button,
  Switch,
  Slider,
  Tabs,
  Space,
  Alert,
  Progress,
  Badge,
} from '@/components/ui'
import { AppTable as Table } from '@/components/ui/AppTable'
import {
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  MailOutlined,
  FileTextOutlined,
  PlusOutlined,
  CopyOutlined,
  SendOutlined,
} from '@ant-design/icons'

// ========================================================
// 1. CẤU HÌNH QUY TRÌNH (Workflow Configuration)
// ========================================================
export const WorkflowConfigView: FC = () => {
  const [similarityThreshold, setSimilarityThreshold] = useState<number>(20)
  const [enableDefenseReview, setEnableDefenseReview] = useState<boolean>(false)
  const [autoEmailRemind, setAutoEmailRemind] = useState<boolean>(true)

  const stepsData = [
    {
      key: '1',
      stepNumber: 'Bước 1',
      stepName: 'Đăng ký đề tài & Chọn GVHD',
      approver: 'Giảng viên hướng dẫn',
      duration: 'Tuần 1 - 2',
      enabled: true,
      condition: 'Sinh viên đạt chuẩn tín chỉ tốt nghiệp',
    },
    {
      key: '2',
      stepNumber: 'Bước 2',
      stepName: 'Nộp & Phê duyệt Đề cương chi tiết',
      approver: 'Hội đồng Khoa / Bộ môn',
      duration: 'Tuần 3 - 4',
      enabled: true,
      condition: 'Bắt buộc có xác nhận của GVHD',
    },
    {
      key: '3',
      stepNumber: 'Bước 3',
      stepName: 'Báo cáo tiến độ định kỳ (Tuần / Tháng)',
      approver: 'Hệ thống tự động & GVHD',
      duration: 'Tuần 5 - 10',
      enabled: true,
      condition: 'Tự động khóa nếu trễ hạn 2 lần',
    },
    {
      key: '4',
      stepNumber: 'Bước 4',
      stepName: 'Kiểm tra Trùng lắp & Đạo văn (Turnitin/DoIT)',
      approver: 'Hệ thống tự động',
      duration: 'Tuần 11',
      enabled: true,
      condition: `Ngưỡng trùng lắp cho phép <= ${similarityThreshold}%`,
    },
    {
      key: '5',
      stepNumber: 'Bước 5',
      stepName: 'Chấm phản biện (GVPB)',
      approver: 'Giảng viên phản biện',
      duration: 'Tuần 12',
      enabled: enableDefenseReview,
      condition: 'Điểm PB >= 5.5 mới được ra Hội đồng',
    },
    {
      key: '6',
      stepNumber: 'Bước 6',
      stepName: 'Bảo vệ Hội đồng chính thức & Nhập điểm',
      approver: 'Hội đồng bảo vệ (3-5 thành viên)',
      duration: 'Tuần 13 - 14',
      enabled: true,
      condition: 'Có chữ ký đồng ý bảo vệ từ GVHD',
    },
  ]

  const columns = [
    {
      title: 'Thứ tự',
      dataIndex: 'stepNumber',
      key: 'stepNumber',
      width: 90,
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: 'Tên bước quy trình',
      dataIndex: 'stepName',
      key: 'stepName',
      render: (text: string, record: (typeof stepsData)[0]) => (
        <div>
          <span style={{ fontWeight: 600, color: record.enabled ? '#0f172a' : '#94a3b8' }}>
            {text}
          </span>
          <div style={{ fontSize: 12, color: '#64748b' }}>ĐK: {record.condition}</div>
        </div>
      ),
    },
    {
      title: 'Đơn vị / Người phê duyệt',
      dataIndex: 'approver',
      key: 'approver',
      render: (text: string) => <Tag color="geekblue">{text}</Tag>,
    },
    {
      title: 'Thời gian thực hiện',
      dataIndex: 'duration',
      key: 'duration',
      width: 130,
    },
    {
      title: 'Bật / Tắt bước',
      key: 'enabled',
      width: 120,
      render: (_: unknown, record: (typeof stepsData)[0]) => (
        <Switch
          defaultChecked={record.enabled}
          checked={record.key === '5' ? enableDefenseReview : record.enabled}
          onChange={(checked) => {
            if (record.key === '5') setEnableDefenseReview(checked)
          }}
          disabled={record.key === '1' || record.key === '6'}
        />
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header Banner */}
      <Card bordered={false} style={{ background: 'linear-gradient(135deg, #0b192c 0%, #1d4ed8 100%)', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 style={{ color: '#fff', margin: 0, fontSize: 22, fontWeight: 700 }}>
              Cấu hình Quy trình Tự động hóa Đồ án Tốt nghiệp ⚙️
            </h2>
            <p style={{ color: '#cbd5e1', margin: '6px 0 0 0', fontSize: 14 }}>
              Cốt lõi hệ thống: Quản lý trình tự các bước, người phê duyệt, ngưỡng trùng lắp và cơ chế kích hoạt tự động.
            </p>
          </div>
          <Button action="save" type="primary" size="large" style={{ background: '#fff', color: '#0051d5', fontWeight: 600 }}>
            Lưu cấu hình quy trình
          </Button>
        </div>
      </Card>

      {/* Main Settings Grid */}
      <Row gutter={[24, 24]}>
        {/* Left Column: Automation & Thresholds */}
        <Col xs={24} lg={8}>
          <Card title="Thiết lập tự động & Ngưỡng kiểm tra" bordered={false} style={{ height: '100%' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Threshold Slider */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>Ngưỡng trùng lắp tối đa (Đạo văn):</span>
                  <Tag color={similarityThreshold <= 20 ? 'success' : 'error'} style={{ fontSize: 14, fontWeight: 700 }}>
                    {similarityThreshold}%
                  </Tag>
                </div>
                <Slider
                  min={5}
                  max={50}
                  value={similarityThreshold}
                  onChange={(val) => setSimilarityThreshold(val)}
                  marks={{ 10: '10%', 20: '20% (Chuẩn)', 30: '30%', 40: '40%' }}
                />
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Hồ sơ có tỷ lệ trùng lặp vượt quá ngưỡng này sẽ bị gắn cờ và tự động chuyển sang mục <strong>Can thiệp ngoại lệ</strong>.
                </span>
              </div>

              {/* Defense Review Toggle */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Bật bước Chấm Phản biện (GVPB)</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Đợt nào kích hoạt thì mới hiển thị phân công và chấm GVPB
                    </div>
                  </div>
                  <Switch checked={enableDefenseReview} onChange={setEnableDefenseReview} />
                </div>
              </div>

              {/* Auto Remind Email Toggle */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Tự động gửi email nhắc hạn</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Hệ thống tự động quét và gửi mail trước deadline 48h và 24h
                    </div>
                  </div>
                  <Switch checked={autoEmailRemind} onChange={setAutoEmailRemind} />
                </div>
              </div>
            </div>
          </Card>
        </Col>

        {/* Right Column: Workflow Steps Table */}
        <Col xs={24} lg={16}>
          <Card
            title="Danh sách các bước trong quy trình xét tốt nghiệp"
            extra={<Button type="dashed" icon={<PlusOutlined />}>Thêm bước tùy chỉnh</Button>}
            bordered={false}
          >
            <Table
              dataSource={stepsData}
              columns={columns}
              pagination={false}
              size="middle"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

// ========================================================
// 2. HỒ SƠ & TIẾN ĐỘ (Theo dõi trễ hạn, Ngoại lệ, Trùng lắp)
// ========================================================
export const ProgressAndExceptionsView: FC<{ activeSubTab?: string }> = ({
  activeSubTab = 'theo-doi-tre-han',
}) => {
  const [tab, setTab] = useState(activeSubTab)

  const overdueList = [
    {
      key: '1',
      mssv: '21120199',
      studentName: 'Lê Hoàng Nam',
      topic: 'Xây dựng Mobile App hỗ trợ học từ vựng tiếng Anh',
      step: 'Nộp báo cáo tuần 6',
      deadline: '28/09/2025',
      delayDays: 5,
      gvhd: 'TS. Nguyễn Văn Tuấn',
      status: 'Quá hạn 5 ngày',
    },
    {
      key: '2',
      mssv: '21120340',
      studentName: 'Phạm Minh Trí',
      topic: 'Phân tích cảm xúc mạng xã hội bằng LLM',
      step: 'Nộp đề cương chi tiết',
      deadline: '30/09/2025',
      delayDays: 3,
      gvhd: 'PGS.TS Trần Nam',
      status: 'Quá hạn 3 ngày',
    },
  ]

  const similarityList = [
    {
      key: '1',
      mssv: '21120891',
      studentName: 'Vũ Quốc Huy',
      topic: 'Xây dựng website bán hàng đa kênh bằng React & Spring Boot',
      similarityRate: 34,
      threshold: 20,
      file: 'BaoCao_VuQuocHuy_Draft.pdf',
      status: 'Vượt ngưỡng (+14%)',
      tool: 'Turnitin Check',
    },
    {
      key: '2',
      mssv: '21120412',
      studentName: 'Ngô Thanh Tùng',
      topic: 'Ứng dụng Blockchain trong quản lý chứng chỉ điện tử',
      similarityRate: 26,
      threshold: 20,
      file: 'DoAn_NgoThanhTung_v2.pdf',
      status: 'Vượt ngưỡng (+6%)',
      tool: 'DoIT Check',
    },
  ]

  const exceptionRequests = [
    {
      key: '1',
      mssv: '21120485',
      studentName: 'Trần Minh Quân',
      type: 'Đơn xin điều chỉnh tên đề tài',
      reason: 'Bổ sung hướng nghiên cứu áp dụng mô hình Microservices theo yêu cầu thực tế',
      oldName: 'Xây dựng hệ thống quản lý đồ án tốt nghiệp',
      newName: 'Xây dựng hệ thống quản lý và hỗ trợ quy trình bảo vệ ĐATN ứng dụng Microservices',
      date: '02/10/2025',
      gvhdSigned: true,
    },
    {
      key: '2',
      mssv: '21120715',
      studentName: 'Đỗ Thùy Trang',
      type: 'Đơn xin hoãn bảo vệ đợt 1',
      reason: 'Lý do sức khỏe nhập viện điều trị, có kèm giấy xác nhận của bệnh viện',
      date: '01/10/2025',
      gvhdSigned: true,
    },
  ]

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#0f172a' }}>
              Trung tâm Xử lý Hồ sơ &amp; Tiến độ Ngoại lệ 📋
            </h2>
            <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: 13 }}>
              Hệ thống tự động đẩy việc ra: Khoa / Ban Đào tạo chỉ cần tập trung theo dõi các trường hợp trễ hạn, vượt ngưỡng trùng lắp và đơn từ ngoại lệ.
            </p>
          </div>
          <Space>
            <Badge count={overdueList.length + similarityList.length} overflowCount={99}>
              <Button type="primary" danger icon={<ExclamationCircleOutlined />}>
                Cần xử lý gấp
              </Button>
            </Badge>
          </Space>
        </div>

        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            {
              key: 'theo-doi-tre-han',
              label: (
                <span>
                  <ClockCircleOutlined /> Theo dõi trễ hạn <Tag color="error">{overdueList.length}</Tag>
                </span>
              ),
              children: (
                <div>
                  <Alert
                    type="warning"
                    showIcon
                    message="Cơ chế tự động: Hệ thống đã gửi email cảnh báo lần 1 cho 2 sinh viên trễ hạn bên dưới."
                    style={{ marginBottom: 16 }}
                  />
                  <Table
                    dataSource={overdueList}
                    columns={[
                      {
                        title: 'Sinh viên',
                        key: 'student',
                        render: (_: unknown, r: (typeof overdueList)[0]) => (
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.studentName}</div>
                            <div style={{ fontSize: 12, color: '#64748b' }}>MSSV: {r.mssv}</div>
                          </div>
                        ),
                      },
                      { title: 'Tên đề tài', dataIndex: 'topic', key: 'topic', ellipsis: true },
                      { title: 'Mục trễ hạn', dataIndex: 'step', key: 'step' },
                      { title: 'Hạn chót', dataIndex: 'deadline', key: 'deadline' },
                      {
                        title: 'Số ngày trễ',
                        key: 'status',
                        render: (_: unknown, r: (typeof overdueList)[0]) => (
                          <Tag color="red">{r.status}</Tag>
                        ),
                      },
                      { title: 'GV Hướng dẫn', dataIndex: 'gvhd', key: 'gvhd' },
                      {
                        title: 'Thao tác xử lý',
                        key: 'action',
                        render: () => (
                          <Space>
                            <Button size="small" type="primary" icon={<SendOutlined />}>
                              Gửi mail nhắc lại
                            </Button>
                            <Button action="calendar" size="small">Gia hạn (+3 ngày)</Button>
                          </Space>
                        ),
                      },
                    ]}
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'trung-lap',
              label: (
                <span>
                  <SafetyCertificateOutlined /> Trùng lắp &amp; Đạo văn <Tag color="orange">{similarityList.length}</Tag>
                </span>
              ),
              children: (
                <div>
                  <Alert
                    type="error"
                    showIcon
                    message="Phát hiện 2 hồ sơ vượt ngưỡng trùng lắp 20%. Cần xem báo cáo chi tiết hoặc yêu cầu sinh viên giải trình."
                    style={{ marginBottom: 16 }}
                  />
                  <Table
                    dataSource={similarityList}
                    columns={[
                      {
                        title: 'Sinh viên',
                        key: 'student',
                        render: (_: unknown, r: (typeof similarityList)[0]) => (
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.studentName}</div>
                            <div style={{ fontSize: 12, color: '#64748b' }}>MSSV: {r.mssv}</div>
                          </div>
                        ),
                      },
                      { title: 'Tên đề tài', dataIndex: 'topic', key: 'topic', ellipsis: true },
                      {
                        title: 'Tỷ lệ trùng lắp',
                        key: 'rate',
                        render: (_: unknown, r: (typeof similarityList)[0]) => (
                          <div style={{ width: 140 }}>
                            <Progress percent={r.similarityRate} status="exception" size="small" />
                          </div>
                        ),
                      },
                      {
                        title: 'Đánh giá',
                        key: 'status',
                        render: (_: unknown, r: (typeof similarityList)[0]) => (
                          <Tag color="red">{r.status}</Tag>
                        ),
                      },
                      { title: 'Công cụ quét', dataIndex: 'tool', key: 'tool' },
                      {
                        title: 'Thao tác',
                        key: 'action',
                        render: () => (
                          <Space>
                            <Button action="view" size="small" type="link">
                              Xem PDF Scan
                            </Button>
                            <Button action="document" size="small" danger>
                              Yêu cầu giải trình
                            </Button>
                          </Space>
                        ),
                      },
                    ]}
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'can-thiep-ngoai-le',
              label: (
                <span>
                  <ExclamationCircleOutlined /> Can thiệp ngoại lệ &amp; Đơn từ <Tag color="blue">{exceptionRequests.length}</Tag>
                </span>
              ),
              children: (
                <div>
                  <Table
                    dataSource={exceptionRequests}
                    columns={[
                      {
                        title: 'Sinh viên',
                        key: 'student',
                        render: (_: unknown, r: (typeof exceptionRequests)[0]) => (
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.studentName}</div>
                            <div style={{ fontSize: 12, color: '#64748b' }}>MSSV: {r.mssv} • Ngày nộp: {r.date}</div>
                          </div>
                        ),
                      },
                      {
                        title: 'Loại đơn từ ngoại lệ',
                        dataIndex: 'type',
                        key: 'type',
                        render: (t: string) => <Tag color="geekblue">{t}</Tag>,
                      },
                      {
                        title: 'Lý do & Nội dung',
                        dataIndex: 'reason',
                        key: 'reason',
                        ellipsis: true,
                      },
                      {
                        title: 'Xác nhận GVHD',
                        key: 'gvhd',
                        render: () => <Tag color="green">Đã ký đồng ý</Tag>,
                      },
                      {
                        title: 'Duyệt ngoại lệ (Khoa)',
                        key: 'action',
                        render: () => (
                          <Space>
                            <Button size="small" type="primary" icon={<CheckCircleOutlined />}>
                              Phê duyệt
                            </Button>
                            <Button size="small" danger icon={<CloseCircleOutlined />}>
                              Từ chối
                            </Button>
                          </Space>
                        ),
                      },
                    ]}
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'duyet-de-cuong',
              label: 'Duyệt đề cương',
              children: (
                <div style={{ padding: '24px 0', textAlign: 'center', color: '#64748b' }}>
                  <CheckCircleOutlined style={{ fontSize: 40, color: '#10b981', marginBottom: 12 }} />
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#0f172a' }}>
                    Tất cả 128 đề cương đợt 1 đã được Giảng viên hướng dẫn &amp; Bộ môn phê duyệt
                  </div>
                  <p style={{ marginTop: 4 }}>Không có đề cương tồn đọng cần phê duyệt ngoại lệ.</p>
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  )
}

// ========================================================
// 3. BIỂU MẪU & THÔNG BÁO (Templates & Automated Notices)
// ========================================================
export const TemplatesAndNotificationView: FC = () => {
  const templates = [
    {
      key: '1',
      title: 'Mẫu 01 - Đề cương chi tiết Đồ án Tốt nghiệp (Khoa CNTT)',
      type: 'Biểu mẫu nộp',
      format: 'DOCX / PDF',
      updated: '15/08/2025',
    },
    {
      key: '2',
      title: 'Mẫu 02 - Đơn xin điều chỉnh tên đề tài / GVHD',
      type: 'Đơn từ ngoại lệ',
      format: 'DOCX',
      updated: '20/08/2025',
    },
    {
      key: '3',
      title: 'Mẫu 03 - Bản giải trình kết quả trùng lắp Turnitin / DoIT',
      type: 'Giải trình đạo văn',
      format: 'DOCX',
      updated: '25/08/2025',
    },
    {
      key: '4',
      title: 'Mẫu 04 - Phiếu nhận xét và đánh giá của GVHD & GVPB',
      type: 'Đánh giá điểm',
      format: 'PDF',
      updated: '01/09/2025',
    },
  ]

  const emailTemplates = [
    {
      key: '1',
      name: 'Email tự động nhắc nộp Báo cáo tiến độ (Trước 48h)',
      subject: '[EduPortal DATN] Nhắc nhở hạn nộp Báo cáo tiến độ tuần {{so_tuan}}',
      trigger: 'Tự động gửi trước deadline 48 giờ',
      status: true,
    },
    {
      key: '2',
      name: 'Email cảnh báo Trễ hạn nộp bài (Sau khi quá hạn 24h)',
      subject: '[CẢNH BÁO] Sinh viên trễ hạn nộp hồ sơ ĐATN - MSSV: {{mssv}}',
      trigger: 'Tự động gửi cho SV và GVHD khi quá hạn',
      status: true,
    },
    {
      key: '3',
      name: 'Email thông báo kết quả kiểm tra Trùng lắp / Đạo văn',
      subject: '[EduPortal DATN] Kết quả kiểm tra đạo văn báo cáo tốt nghiệp',
      trigger: 'Gửi ngay khi hệ thống hoàn tất quét Turnitin',
      status: true,
    },
  ]

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <Row gutter={[24, 24]}>
        {/* Left Column: Biểu mẫu quy định */}
        <Col xs={24} lg={12}>
          <Card
            title={
              <span>
                <FileTextOutlined style={{ color: '#0051d5' }} /> Kho Biểu mẫu &amp; Mẫu đơn quy định
              </span>
            }
            extra={<Button type="primary" size="small" icon={<PlusOutlined />}>Thêm mẫu mới</Button>}
            bordered={false}
          >
            <Table
              dataSource={templates}
              columns={[
                {
                  title: 'Tên văn bản / Biểu mẫu',
                  dataIndex: 'title',
                  key: 'title',
                  render: (t: string, r: (typeof templates)[0]) => (
                    <div>
                      <div style={{ fontWeight: 600 }}>{t}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Định dạng: {r.format} • Cập nhật: {r.updated}</div>
                    </div>
                  ),
                },
                {
                  title: 'Phân loại',
                  dataIndex: 'type',
                  key: 'type',
                  render: (t: string) => <Tag color="blue">{t}</Tag>,
                },
                {
                  title: 'Thao tác',
                  key: 'action',
                  render: () => (
                    <Space>
                      <Button action="download" size="small" type="link">Tải về</Button>
                      <Button action="edit" size="small" type="link">Chỉnh sửa</Button>
                    </Space>
                  ),
                },
              ]}
              pagination={false}
            />
          </Card>
        </Col>

        {/* Right Column: Mẫu Email tự động nhắc hạn */}
        <Col xs={24} lg={12}>
          <Card
            title={
              <span>
                <MailOutlined style={{ color: '#0051d5' }} /> Cấu hình Mẫu Email nhắc hạn tự động
              </span>
            }
            extra={<Button action="history" size="small">Xem nhật ký gửi mail</Button>}
            bordered={false}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {emailTemplates.map((item) => (
                <div
                  key={item.key}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: 14,
                    background: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{item.name}</span>
                    <Switch defaultChecked={item.status} size="small" />
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>
                    <strong>Tiêu đề:</strong> <code>{item.subject}</code>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      <ClockCircleOutlined /> {item.trigger}
                    </span>
                    <Button action="edit" size="small" type="link">Sửa nội dung mẫu</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

// ========================================================
// 4. QUẢN LÝ ĐỢT ĐỒ ÁN (Đợt, Mốc thời gian, SV, Nhân bản)
// ========================================================
export const BatchManagementView: FC = () => {
  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
              Quản lý Đợt Đồ Án Tốt Nghiệp 🎓
            </h2>
            <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: 13 }}>
              Cấu hình thông tin đợt, thiết lập mốc thời gian, danh sách sinh viên tham gia và nhân bản kế hoạch từ kỳ trước.
            </p>
          </div>
          <Space>
            <Button icon={<CopyOutlined />}>Nhân bản từ kỳ trước</Button>
            <Button type="primary" icon={<PlusOutlined />}>Tạo Đợt tốt nghiệp mới</Button>
          </Space>
        </div>

        <Tabs
          defaultActiveKey="thong-tin-dot"
          items={[
            {
              key: 'thong-tin-dot',
              label: 'Thông tin đợt & Mốc thời gian',
              children: (
                <Row gutter={[24, 24]}>
                  <Col span={24}>
                    <div style={{ background: '#f8fafc', padding: 20, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <Row gutter={[16, 16]}>
                        <Col span={8}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Tên đợt tốt nghiệp:</div>
                          <div style={{ fontSize: 16, fontWeight: 600 }}>Đồ án Tốt nghiệp K21 - Đợt 1 (Chính khóa)</div>
                        </Col>
                        <Col span={4}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Năm học &amp; Học kỳ:</div>
                          <div style={{ fontWeight: 600 }}>Học kỳ 1 • 2024-2025</div>
                        </Col>
                        <Col span={4}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng số sinh viên:</div>
                          <div style={{ fontWeight: 600, color: '#0051d5' }}>156 sinh viên đủ điều kiện</div>
                        </Col>
                        <Col span={4}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Trạng thái đợt:</div>
                          <Tag color="processing">Đang diễn ra (Tuần 6 / 14)</Tag>
                        </Col>
                        <Col span={4}>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Dự kiến bảo vệ:</div>
                          <div style={{ fontWeight: 600 }}>05/01/2026 - 10/01/2026</div>
                        </Col>
                      </Row>
                    </div>
                  </Col>
                </Row>
              ),
            },
            {
              key: 'sv-tham-gia',
              label: 'Sinh viên tham gia (156 SV)',
              children: (
                <div style={{ padding: '16px 0' }}>
                  <Alert
                    message="156 sinh viên ngành CNTT, Kỹ thuật Phần mềm và Khoa học Máy tính đã hoàn tất đăng ký tín chỉ ĐATN."
                    type="info"
                    showIcon
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  )
}
