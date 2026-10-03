import React, { useState, useEffect } from 'react'
import {
  Layout,
  Dropdown,
  Avatar,
  Badge,
  Input,
  Button,
  Tooltip,
  Empty,
} from 'antd'
import type { MenuProps } from 'antd'
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import {
  filterMenusByPermissions,
  convertApiMenusToMasterTree,
  convertMasterTreeToNavItems,
} from './menuConfig'
import { SideNav } from '../SideNav'
import {
  rbacService,
  subscribeRbacChanges,
  type MenuItemData,
} from '@/services/api/rbacService'
import type { User } from '@/features/auth/types'
import styles from './AppLayout.module.scss'

const { Header, Content } = Layout

export interface AppLayoutProps {
  children?: React.ReactNode
  currentUser?: User | null
  currentTab?: string
  onTabChange?: (tabKey: string, to?: string) => void
  onLogout?: () => void
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  currentUser,
  currentTab = 'tong-quan',
  onTabChange,
  onLogout,
}) => {
  const [collapsed, setCollapsed] = useState(false)
  const [dynamicMenus, setDynamicMenus] = useState<MenuItemData[]>([])
  const [menuLoading, setMenuLoading] = useState(true)
  const role = currentUser?.role?.toUpperCase() || ''

  // Load and listen to menu changes
  useEffect(() => {
    const fetchMenus = async () => {
      try {
        setMenuLoading(true)
        const data = await rbacService.getMyMenus(currentUser?.currentRoundId)
        setDynamicMenus(data)
      } catch {
        setDynamicMenus([])
      } finally {
        setMenuLoading(false)
      }
    }
    fetchMenus()

    const unsubscribe = subscribeRbacChanges(() => {
      fetchMenus()
    })
    return unsubscribe
  }, [currentUser?.currentRoundId])

  // Dynamic permission resolution:
  const userPermissions =
    currentUser?.permissions && currentUser.permissions.length > 0
      ? currentUser.permissions
      : []

  const activeTree = convertApiMenusToMasterTree(dynamicMenus)

  // Filter menu tree dynamically by permissions!
  const filteredTree = filterMenusByPermissions(
    activeTree,
    userPermissions,
    role === 'ADMIN'
  )

  const navItems = convertMasterTreeToNavItems(filteredTree as any)

  const getRoleDisplayName = (r: string) => {
    switch (r) {
      case 'ADMIN':
        return 'Quản trị viên (Super Admin)'
      case 'FACULTY_STAFF':
        return 'Cán bộ Khoa (Vận hành & Cấu hình)'
      case 'LECTURER':
      case 'TEACHER':
        return 'Giảng viên'
      case 'STUDENT':
        return 'Sinh viên'
      case 'COMMITTEE':
      case 'COUNCIL':
        return 'Hội đồng bảo vệ'
      default:
        return r
    }
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'user-header',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0' }}>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>
            {currentUser?.fullName || currentUser?.username || 'Người dùng'}
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {currentUser?.email || `${currentUser?.username || 'user'}@university.edu.vn`}
          </div>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'role-info',
      icon: <CheckCircleOutlined style={{ color: '#0051d5' }} />,
      label: `Vai trò: ${getRoleDisplayName(role)}`,
      disabled: true,
    },
    {
      key: 'permissions-info',
      label: (
        <div style={{ fontSize: 11, color: '#0051d5', padding: '2px 0' }}>
          Quyền: {role === 'ADMIN' ? 'Toàn quyền hệ thống (Full)' : `${userPermissions.length} quyền kích hoạt`}
        </div>
      ),
      disabled: true,
    },
    {
      key: 'help',
      icon: <QuestionCircleOutlined />,
      label: 'Hướng dẫn sử dụng',
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined style={{ color: '#ef4444' }} />,
      label: <span style={{ color: '#ef4444', fontWeight: 500 }}>Đăng xuất</span>,
      onClick: onLogout,
    },
  ]

  return (
    <Layout className={styles['app-layout']}>
      {/* 2-Level Rail + Panel Common Navigation Component */}
      <SideNav
        collapsed={collapsed}
        onCollapse={setCollapsed}
        items={navItems as any}
        activeKey={currentTab}
        onSelect={(key, to) => onTabChange?.(key, to)}
        brandTitle="EduPortal DATN"
        brandSubtitle="Khóa Luận & Đồ Án"
        currentRole={role}
        currentUser={currentUser}
      />

      {/* Main Right Layout */}
      <Layout style={{ minWidth: 0, overflow: 'hidden' }}>
        {/* Top Header */}
        <Header className={styles.header}>
          <div className={styles['header-left']}>
            <Tooltip title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>
              <button
                type="button"
                className={styles['trigger-btn']}
                onClick={() => setCollapsed(!collapsed)}
              >
                {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              </button>
            </Tooltip>

            <Input.Search
              placeholder="Tìm kiếm sinh viên, giảng viên, đề tài..."
              allowClear
              style={{ width: 320 }}
            />
          </div>

          <div className={styles['header-right']}>
            {/* Notification Bell */}
            <Tooltip title="Thông báo">
              <Badge count={3} offset={[-2, 4]} size="small">
                <Button
                  type="text"
                  shape="circle"
                  icon={<BellOutlined style={{ fontSize: 18, color: '#475569' }} />}
                />
              </Badge>
            </Tooltip>

            {/* User Dropdown */}
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow trigger={['click']}>
              <div className={styles['user-button']}>
                <Avatar
                  style={{ backgroundColor: '#0051d5', color: '#fff' }}
                  icon={<UserOutlined />}
                >
                  {currentUser?.fullName?.charAt(0) || 'U'}
                </Avatar>
                <div className={styles['user-info']}>
                  <span className={styles['user-name']}>
                    {currentUser?.fullName || currentUser?.username || 'User'}
                  </span>
                  <span className={styles['user-role-label']}>
                    {getRoleDisplayName(role)}
                  </span>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        {/* Content Area */}
        <Content className={styles['main-content']}>
          {menuLoading ? (
            children
          ) : navItems.length > 0 ? (
            children
          ) : (
            <Empty description="Tài khoản hiện chưa có menu được cấp quyền từ hệ thống." />
          )}
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
