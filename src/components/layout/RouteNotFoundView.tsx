import type { FC } from 'react'
import { Result, Button, Card, Descriptions, Tag, Typography, Space } from '@/components/ui'
import {
  CompassOutlined,
  ArrowLeftOutlined,
  SettingOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'

const { Text, Paragraph } = Typography

export interface RouteNotFoundViewProps {
  path: string
  menuLabel?: string
  permissionCode?: string | null
  onBackToDashboard?: () => void
  onGoToMenuConfig?: () => void
}

export const RouteNotFoundView: FC<RouteNotFoundViewProps> = ({
  path,
  menuLabel,
  permissionCode,
  onBackToDashboard,
  onGoToMenuConfig,
}) => {
  return (
    <div style={{ padding: '32px 24px', maxWidth: 960, margin: '0 auto' }}>
      <Result
        status="404"
        title="404 - Trang chưa xây dựng giao diện"
        subTitle="Hệ thống đã nhận diện URL từ cấu hình Menu động. Đường dẫn này hiện chưa được liên kết với một View nghiệp vụ cụ thể."
        extra={
          <Space orientation="horizontal" size="middle">
            <Button
              type="primary"
              icon={<ArrowLeftOutlined />}
              onClick={onBackToDashboard}
              style={{ background: '#0051d5' }}
            >
              Về Trang chủ (Dashboard)
            </Button>
            <Button
              icon={<SettingOutlined />}
              onClick={onGoToMenuConfig}
            >
              Quản lý Menu &amp; Phân quyền
            </Button>
          </Space>
        }
      >
        <Card
          title={
            <Space>
              <CompassOutlined style={{ color: '#0051d5' }} />
              <span>Thông tin Route URL đang kiểm tra</span>
            </Space>
          }
          style={{
            borderRadius: 12,
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
            background: '#ffffff',
            marginTop: 16,
          }}
        >
          <Descriptions column={{ xs: 1, sm: 2 }} bordered size="middle">
            <Descriptions.Item label={<Space><LinkOutlined /> URL / Path</Space>}>
              <Tag color="blue" style={{ fontSize: 13, padding: '2px 8px', fontWeight: 600 }}>
                {path.startsWith('/') ? path : `/${path}`}
              </Tag>
            </Descriptions.Item>

            <Descriptions.Item label="Tên Menu hiển thị">
              <Text strong style={{ color: '#0f172a' }}>
                {menuLabel || path}
              </Text>
            </Descriptions.Item>

            <Descriptions.Item label={<Space><SafetyCertificateOutlined /> Quyền yêu cầu</Space>}>
              {permissionCode ? (
                <Tag color="purple" style={{ fontWeight: 600 }}>
                  {permissionCode}
                </Tag>
              ) : (
                <Tag color="default">Không yêu cầu (Menu công khai / Menu cha)</Tag>
              )}
            </Descriptions.Item>

            <Descriptions.Item label="Trạng thái kiểm tra">
              <Tag color="success" icon={<CheckCircleOutlined />}>
                RBAC &amp; URL Catching Hoạt động tốt
              </Tag>
            </Descriptions.Item>
          </Descriptions>

          <div
            style={{
              marginTop: 20,
              padding: '14px 18px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
            }}
          >
            <Paragraph style={{ margin: 0, fontSize: 13, color: '#475569' }}>
              💡 <strong>Kiểm thử cơ chế Menu URL &amp; RBAC:</strong> Menu vừa được thêm mới thành công vào hệ thống.
              Vì giao diện của URL này chưa được code trong ứng dụng, Frontend tự động bắt đường dẫn này và hiển thị màn hình 
              <strong> 404 Route Not Found</strong> để tránh lỗi trắng trang. Sau này khi phát triển màn hình cho đường dẫn này, 
              hệ thống sẽ tự động map view vào đây.
            </Paragraph>
          </div>
        </Card>
      </Result>
    </div>
  )
}
