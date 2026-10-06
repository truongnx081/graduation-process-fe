import type { FC } from 'react'
import { useState } from 'react'
import { Card, Empty } from '@/components/ui'
import { AppLayout } from '@/components/layout'
import { STORAGE_KEYS } from '@/config/constants'
import type { User } from '@/features/auth/types'
import { storage } from '@/utils/storage'

export interface AdminDashboardPageProps {
  onLogout?: () => void
  adminName?: string
  adminRoleTitle?: string
  currentTab?: string
  onTabChange?: (tabKey: string) => void
}

export const AdminDashboardContent: FC<{ adminName?: string }> = () => {
  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <Card
        bordered={false}
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <Empty
          description={
            <span style={{ color: '#64748b', fontSize: 14 }}>
              Khu vực Dashboard tổng quan (Đã xóa toàn bộ nội dung cũ - Sẵn sàng cho thiết kế mới)
            </span>
          }
        />
      </Card>
    </div>
  )
}

export const AdminDashboardPage: FC<AdminDashboardPageProps> = ({
  onLogout,
  adminName,
  adminRoleTitle,
  currentTab = 'tong-quan',
  onTabChange,
}) => {
  const [internalTab, setInternalTab] = useState(currentTab)
  const activeTab = onTabChange ? currentTab : internalTab
  const handleTabChange = onTabChange || setInternalTab

  const storedUser = storage.get<User>(STORAGE_KEYS.USER_INFO)
  const currentUser = storedUser || {
    id: '',
    username: '',
    fullName: adminName || '',
    email: '',
    role: '',
    departmentName: adminRoleTitle,
  }

  return (
    <AppLayout
      currentUser={currentUser}
      currentTab={activeTab}
      onTabChange={handleTabChange}
      onLogout={onLogout}
    >
      <AdminDashboardContent adminName={adminName} />
    </AppLayout>
  )
}

export default AdminDashboardPage
