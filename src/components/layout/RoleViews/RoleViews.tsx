import React from 'react'
import { Card, Row, Col, Statistic, Steps, Table, Tag, Button, Progress, Alert, Space } from 'antd'
import {
  BookOutlined,
  ClockCircleOutlined,
  UploadOutlined,
  FileDoneOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import type { User } from '@/features/auth/types'

// ==========================================
// STUDENT VIEW
// ==========================================
export const StudentDashboardContent: React.FC<{ currentUser?: User | null }> = ({ currentUser }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1400, margin: '0 auto' }}>
      {/* Welcome Banner */}
      <Card style={{ background: 'linear-gradient(135deg, #00236f 0%, #0051d5 100%)', color: '#fff' }} bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 style={{ color: '#fff', margin: 0, fontSize: 22, fontWeight: 700 }}>
              Xin chào, {currentUser?.fullName || 'Sinh viên'} 🎓
            </h2>
            <p style={{ color: '#e0e7ff', margin: '6px 0 0 0', fontSize: 14 }}>
              MSSV: <strong>21120485</strong> • Khoa Công nghệ Thông tin • Lớp: 21CNTT1 • Khóa: 2021 - 2025
            </p>
          </div>
          <Space>
            <Tag color="cyan" style={{ fontSize: 13, padding: '4px 10px' }}>
              Trạng thái: Đang thực hiện ĐATN
            </Tag>
          </Space>
        </div>
      </Card>

      {/* Progress Steps */}
      <Card title="Quy trình thực hiện Đồ án Tốt nghiệp (K21 - Đợt 1)" bordered={false}>
        <Steps
          current={2}
          items={[
            {
              title: 'Đăng ký đề tài',
              description: 'Hoàn thành (15/09)',
              status: 'finish',
            },
            {
              title: 'Duyệt đề cương',
              description: 'Đã duyệt bởi GVHD',
              status: 'finish',
            },
            {
              title: 'Báo cáo tiến độ',
              description: 'Tuần 6 / 12 (Đang thực hiện)',
              status: 'process',
            },
            {
              title: 'Nộp báo cáo chính thức',
              description: 'Hạn: 15/12/2025',
              status: 'wait',
            },
            {
              title: 'Bảo vệ Hội đồng',
              description: 'Dự kiến: 05/01/2026',
              status: 'wait',
            },
          ]}
        />
      </Card>

      {/* Thesis Info & Deadlines */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Card title="Thông tin Đề tài tốt nghiệp của bạn" bordered={false}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Tên đề tài đăng ký:</span>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#0f172a', marginTop: 4 }}>
                  Xây dựng hệ thống quản lý và hỗ trợ quy trình bảo vệ Đồ án tốt nghiệp ứng dụng Microservices
                </div>
              </div>

              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Giảng viên hướng dẫn:</div>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>TS. Nguyễn Văn Tuấn (Khoa CNTT)</div>
                  <div style={{ fontSize: 12, color: '#0051d5' }}>tuan.nv@university.edu.vn</div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Giảng viên phản biện (dự kiến):</div>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>PGS.TS Lê Thị Mai Lan</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Sẽ công bố sau đợt duyệt báo cáo</div>
                </Col>
              </Row>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Tiến độ hoàn thành nội dung đồ án:</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0051d5' }}>65%</span>
                </div>
                <Progress percent={65} status="active" strokeColor="#0051d5" />
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <Button type="primary" icon={<UploadOutlined />}>
                  Nộp báo cáo tiến độ tuần 6
                </Button>
                <Button icon={<FileDoneOutlined />}>
                  Xem nhật ký nhận xét của GVHD
                </Button>
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Các mốc thời gian quan trọng" bordered={false}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Alert
                type="warning"
                showIcon
                message="Hạn nộp báo cáo tuần 6"
                description="Còn 2 ngày (Hết hạn 23:59 Chủ Nhật)"
              />
              <div style={{ borderLeft: '3px solid #0051d5', paddingLeft: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Nộp bản thảo toàn văn (Draft)</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>30/11/2025 • Kiểm tra đạo văn Turnitin</div>
              </div>
              <div style={{ borderLeft: '3px solid #10b981', paddingLeft: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Nộp báo cáo chính thức & Đĩa CD/Source</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>15/12/2025 • Xin chữ ký đồng ý bảo vệ của GVHD</div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

// ==========================================
// LECTURER VIEW
// ==========================================
export const LecturerDashboardContent: React.FC<{ currentUser?: User | null }> = ({ currentUser }) => {
  const students = [
    {
      key: '1',
      studentName: 'Trần Minh Quân',
      mssv: '21120485',
      topic: 'Xây dựng hệ thống quản lý và hỗ trợ quy trình bảo vệ ĐATN',
      progress: 65,
      status: 'Đạt tiến độ',
      statusColor: 'success',
      lastReport: 'Báo cáo tuần 5 (12/10)',
    },
    {
      key: '2',
      studentName: 'Nguyễn Thùy Linh',
      mssv: '21120512',
      topic: 'Nghiên cứu mô hình RAG trong trích xuất thông tin văn bản y tế',
      progress: 80,
      status: 'Xuất sắc',
      statusColor: 'processing',
      lastReport: 'Báo cáo tuần 6 (Hôm qua)',
    },
    {
      key: '3',
      studentName: 'Lê Hoàng Nam',
      mssv: '21120630',
      topic: 'Ứng dụng Computer Vision phát hiện sự cố giao thông tự động',
      progress: 40,
      status: 'Chậm tiến độ',
      statusColor: 'error',
      lastReport: 'Chưa nộp tuần 5',
    },
  ]

  const columns = [
    {
      title: 'Sinh viên thực hiện',
      key: 'student',
      render: (_: unknown, record: (typeof students)[0]) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.studentName}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>MSSV: {record.mssv}</div>
        </div>
      ),
    },
    {
      title: 'Tên đề tài',
      dataIndex: 'topic',
      key: 'topic',
      ellipsis: true,
    },
    {
      title: 'Tiến độ',
      key: 'progress',
      render: (_: unknown, record: (typeof students)[0]) => (
        <div style={{ width: 140 }}>
          <Progress percent={record.progress} size="small" />
        </div>
      ),
    },
    {
      title: 'Đánh giá',
      key: 'status',
      render: (_: unknown, record: (typeof students)[0]) => (
        <Tag color={record.statusColor}>{record.status}</Tag>
      ),
    },
    {
      title: 'Báo cáo gần nhất',
      dataIndex: 'lastReport',
      key: 'lastReport',
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: () => (
        <Space size="middle">
          <Button type="link" size="small">
            Đánh giá
          </Button>
          <Button type="link" size="small">
            Nhật ký
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1400, margin: '0 auto' }}>
      {/* Welcome Banner */}
      <Card style={{ background: 'linear-gradient(135deg, #0b192c 0%, #1e3a8a 100%)', color: '#fff' }} bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 style={{ color: '#fff', margin: 0, fontSize: 22, fontWeight: 700 }}>
              Kính chào Thầy/Cô {currentUser?.fullName || 'Giảng viên'} 👨‍🏫
            </h2>
            <p style={{ color: '#cbd5e1', margin: '6px 0 0 0', fontSize: 14 }}>
              Học viện Công nghệ • Khoa Công nghệ Thông tin • Bộ môn Kỹ thuật Phần mềm
            </p>
          </div>
          <Tag color="gold" style={{ fontSize: 13, padding: '4px 10px' }}>
            Học kỳ 1 • 2024-2025
          </Tag>
        </div>
      </Card>

      {/* KPI Stats */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card bordered={false}>
            <Statistic
              title="SV Hướng dẫn (GVHD)"
              value={6}
              suffix="sinh viên"
              prefix={<TeamOutlined style={{ color: '#0051d5' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false}>
            <Statistic
              title="Đề tài cần phản biện (GVPB)"
              value={4}
              suffix="đề tài"
              prefix={<FileDoneOutlined style={{ color: '#10b981' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false}>
            <Statistic
              title="Hội đồng tham gia"
              value={2}
              suffix="hội đồng"
              prefix={<SafetyCertificateOutlined style={{ color: '#f59e0b' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false}>
            <Statistic
              title="Báo cáo chờ duyệt"
              value={3}
              suffix="báo cáo"
              prefix={<ClockCircleOutlined style={{ color: '#ef4444' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* Students Table */}
      <Card
        title="Danh sách sinh viên đang hướng dẫn tốt nghiệp"
        extra={
          <Button type="primary" size="small">
            + Thêm đề xuất đề tài mới
          </Button>
        }
        bordered={false}
      >
        <Table dataSource={students} columns={columns} pagination={false} />
      </Card>
    </div>
  )
}

// ==========================================
// COUNCIL VIEW
// ==========================================
export const CouncilDashboardContent: React.FC<{ currentUser?: User | null }> = ({ currentUser }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1400, margin: '0 auto' }}>
      <Card style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', color: '#fff' }} bordered={false}>
        <h2 style={{ color: '#fff', margin: 0, fontSize: 22, fontWeight: 700 }}>
          Hội đồng Chấm bảo vệ Đồ án Tốt nghiệp ⚖️
        </h2>
        <p style={{ color: '#c7d2fe', margin: '6px 0 0 0', fontSize: 14 }}>
          Thành viên Hội đồng: {currentUser?.fullName || 'TS. Lê Hoàng'} • Hội đồng số 03 - Khoa CNTT
        </p>
      </Card>

      <Row gutter={[24, 24]}>
        <Col span={24}>
          <Card title="Lịch bảo vệ phân công cho Hội đồng số 03" bordered={false}>
            <Alert
              type="info"
              showIcon
              message="Ngày làm việc: 08:00 - Thứ Bảy (05/01/2026)"
              description="Phòng bảo vệ: Hội trường A2-401 • Tổng số sinh viên bảo vệ: 5 sinh viên"
              style={{ marginBottom: 16 }}
            />
            <Table
              dataSource={[
                {
                  key: '1',
                  stt: 1,
                  time: '08:00 - 08:45',
                  student: 'Trần Minh Quân (21120485)',
                  topic: 'Xây dựng hệ thống quản lý và hỗ trợ quy trình bảo vệ ĐATN',
                  gvhd: 'TS. Nguyễn Văn Tuấn',
                  gvpb: 'PGS.TS Lê Thị Mai Lan',
                  status: 'Sẵn sàng',
                },
                {
                  key: '2',
                  stt: 2,
                  time: '08:50 - 09:35',
                  student: 'Nguyễn Thùy Linh (21120512)',
                  topic: 'Nghiên cứu mô hình RAG trong trích xuất thông tin văn bản y tế',
                  gvhd: 'PGS.TS Trần Nam',
                  gvpb: 'TS. Đặng Quốc Huy',
                  status: 'Sẵn sàng',
                },
              ]}
              columns={[
                { title: 'STT', dataIndex: 'stt', key: 'stt', width: 60 },
                { title: 'Thời gian', dataIndex: 'time', key: 'time', width: 140 },
                { title: 'Sinh viên', dataIndex: 'student', key: 'student' },
                { title: 'Đề tài', dataIndex: 'topic', key: 'topic' },
                { title: 'GV Hướng dẫn', dataIndex: 'gvhd', key: 'gvhd' },
                { title: 'GV Phản biện', dataIndex: 'gvpb', key: 'gvpb' },
                {
                  title: 'Thao tác',
                  key: 'action',
                  render: () => (
                    <Button type="primary" size="small">
                      Nhập điểm bảo vệ
                    </Button>
                  ),
                },
              ]}
              pagination={false}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

// ==========================================
// GENERIC TAB VIEW (Sub-pages)
// ==========================================
export const GenericTabView: React.FC<{ tabKey: string; role: string }> = ({ tabKey, role }) => {
  const formatTabTitle = (key: string) => {
    return key
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  }

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <Card
        title={`Chức năng: ${formatTabTitle(tabKey)}`}
        extra={<Tag color="blue">{role}</Tag>}
        bordered={false}
      >
        <Alert
          message="Giao diện đang được phát triển"
          description={`Phân hệ [${formatTabTitle(tabKey)}] đang được kết nối API dữ liệu. Bạn có thể sử dụng Ant Design Table, Form và Modal để tiếp tục phát triển chức năng này.`}
          type="info"
          showIcon
          style={{ marginBottom: 20 }}
        />
        <div style={{ padding: '32px 0', textAlign: 'center', color: '#64748b' }}>
          <BookOutlined style={{ fontSize: 48, color: '#0051d5', marginBottom: 16 }} />
          <h3 style={{ margin: '0 0 8px 0', color: '#0f172a' }}>Phân hệ {formatTabTitle(tabKey)}</h3>
          <p style={{ margin: 0, fontSize: 14 }}>
            Mã định danh chức năng: <code>{tabKey}</code>
          </p>
        </div>
      </Card>
    </div>
  )
}

