import type { FC, ReactNode } from 'react'
import { useState, useEffect } from 'react'
import {
  Layout,
  Dropdown,
  Avatar,
  Empty,
  Backdrop,
  Spin,
  Alert,
} from '@/components/ui'
import type { MenuProps } from 'antd'
import {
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
import { AppBreadcrumb } from './AppBreadcrumb'
import { NotificationBell } from './NotificationBell'
import {
  rbacService,
  subscribeRbacChanges,
  type MenuItemData,
} from '@/services/api/rbacService'
import type { User } from '@/features/auth/types'
import styles from './AppLayout.module.scss'

const { Header, Content } = Layout

export interface AppLayoutProps {
  children?: ReactNode
  currentUser?: User | null
  currentTab?: string
  onTabChange?: (tabKey: string, to?: string) => void
  onLogout?: () => void
}

export const AppLayout: FC<AppLayoutProps> = ({
  children,
  currentUser,
  currentTab = 'tong-quan',
  onTabChange,
  onLogout,
}) => {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 600px)').matches)
  const [dynamicMenus, setDynamicMenus] = useState<MenuItemData[]>([])
  const [menuLoading, setMenuLoading] = useState(true)
  const [menuReady, setMenuReady] = useState(false)
  const [systemTime, setSystemTime] = useState(() => new Date())
  const role = currentUser?.role?.toUpperCase() || ''

  useEffect(() => {
    const media = window.matchMedia('(max-width: 600px)')
    const change = () => { if (media.matches) setCollapsed(true) }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setSystemTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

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
        setMenuReady(true)
      }
    }
    fetchMenus()

    const unsubscribe = subscribeRbacChanges(() => {
      fetchMenus()
    })
    return unsubscribe
  }, [currentUser?.id, currentUser?.currentRoundId, currentUser?.permissions])

  // Dynamic permission resolution:
  const userPermissions =
    currentUser?.permissions && currentUser.permissions.length > 0
      ? currentUser.permissions
      : []

  const activeTree = convertApiMenusToMasterTree(dynamicMenus)

  // Filter menu tree dynamically by permissions!
  const filteredTree = filterMenusByPermissions(
    activeTree,
    userPermissions
  )

  const navItems = convertMasterTreeToNavItems(filteredTree as any)
  const flatten = (menus: MenuItemData[]): MenuItemData[] => menus.flatMap(menu => [menu, ...flatten(menu.children || [])])
  const routeKey = currentTab === 'nguoi-dung-phan-quyen' ? 'users' : currentTab
  const normalize = (p?: string) => {
    const trimmed = (p || '').replace(/\/+$/, '') || '/'
    if (trimmed === '/rounds/semesters') return '/rounds/academic-years'
    if (trimmed === '/' || trimmed === '/login') return '/dashboard'
    return trimmed
  }
  const currentPath = normalize(window.location.pathname)
  const routeAllowed =
    currentPath === '/dashboard' ||
    currentPath === '/notifications' ||
    flatten(dynamicMenus).some(menu => menu.code === routeKey || normalize(menu.path) === normalize(currentTab) || normalize(menu.path) === currentPath)

  const getRoleDisplayName = (r: string) => {
    switch (r) {
      case 'ADMIN':
        return 'Quản trị viên hệ thống'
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
          Quyền: {role === 'ADMIN' ? 'Toàn quyền hệ thống' : `${userPermissions.length} quyền kích hoạt`}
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
  const formattedSystemTime = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(systemTime)

  return (
    <Layout className={styles['app-layout']}>
      {/* 2-Level Rail + Panel Common Navigation Component */}
      <SideNav
        collapsed={collapsed}
        onCollapse={setCollapsed}
        items={navItems as any}
        activeKey={currentTab}
        onSelect={(key, to) => { onTabChange?.(key, to); if (window.matchMedia('(max-width: 600px)').matches) setCollapsed(true) }}
        brandTitle="EduPortal DATN"
        brandSubtitle="Khóa Luận & Đồ Án"
        currentRole={role}
        currentUser={currentUser}
      />

      {!collapsed && <Backdrop className={styles.navBackdrop} aria-label="Đóng menu điều hướng" onClick={() => setCollapsed(true)} />}
      {/* Main Right Layout */}
      <Layout style={{ minWidth: 0, overflow: 'hidden' }}>
        {/* Top Header */}
        <Header className={styles.header}>
          <div className={styles['header-left']}>
          </div>

          <div className={styles['header-right']}>
            <div className={styles['system-clock']} aria-live="polite">
              <span className={styles['system-clock-label']}>Thời gian hệ thống:</span>
              <span className={styles['system-clock-value']}>{formattedSystemTime}</span>
            </div>
            <NotificationBell onNavigate={to => onTabChange?.(to, to)} />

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

        <AppBreadcrumb items={navItems} activeKey={currentTab} rootLabel={role === 'ADMIN' ? 'Quản trị hệ thống' : 'Đồ án tốt nghiệp'} />

        {/* Content Area */}
        <Content className={styles['main-content']}>
          {menuLoading && !menuReady ? (
            <Spin description="Đang tải quyền truy cập…" />
          ) : navItems.length > 0 ? (
            routeAllowed ? children : <Alert type="warning" showIcon title="Bạn không có quyền truy cập màn hình này hoặc menu đã bị ẩn." />
          ) : (
            <Empty description="Tài khoản hiện chưa có menu được cấp quyền từ hệ thống." />
          )}
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
