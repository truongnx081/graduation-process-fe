import { useEffect, useState } from 'react'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'
import { authService } from '@/features/auth/api/authService'
import { LoginPage } from '@/features/auth'
import { AdminDashboardContent } from '@/features/admin/pages/AdminDashboardPage/AdminDashboardPage'
import {
  AppLayout,
  StudentDashboardContent,
  LecturerDashboardContent,
  CouncilDashboardContent,
  WorkflowConfigView,
  ProgressAndExceptionsView,
  TemplatesAndNotificationView,
  BatchManagementView,
  RouteNotFoundView,
} from '@/components/layout'
import { RbacManagementView } from '@/features/admin/pages/RbacManagement/RbacManagementView'
import type { User } from '@/features/auth/types'

const MENU_PATH_TO_TAB: Record<string, string> = {
  '/dashboard': 'tong-quan',
  '/rounds': 'dot-do-an',
  '/topics': 'quan-ly-de-tai',
  '/topics/all': 'ds-de-tai',
  '/topics/approve': 'duyet-de-tai',
  '/topics/suggested': 'ngan-hang-de-tai',
  '/advisor-assign': 'phan-cong',
  '/progress': 'ho-so-tien-do',
  '/progress/outline': 'duyet-de-cuong',
  '/progress/overdue': 'theo-doi-tre-han',
  '/progress/similarity': 'trung-lap',
  '/progress/exceptions': 'can-thiep-ngoai-le',
  '/committee': 'hoi-dong',
  '/committee/list': 'ds-hoi-dong',
  '/committee/schedule': 'xep-lich-phong',
  '/committee/scoring': 'cham-diem-hoi-dong',
  '/workflow-config': 'cau-hinh-quy-trinh',
  '/templates': 'bieu-mau-thong-bao',
  '/users': 'nguoi-dung-phan-quyen',
  '/admin/users': 'users',
  '/admin/roles': 'roles',
  '/admin/permissions': 'permissions',
  '/admin/menus': 'menus',
  '/reports': 'bao-cao-thong-ke',
  '/settings': 'cai-dat-he-thong',
  '/student/proposal': 'dang-ky-de-tai',
  '/student/progress': 'nhat-ky-tien-do',
  '/student/submit': 'nop-bao-cao',
}

const TAB_TO_MENU_PATH = Object.entries(MENU_PATH_TO_TAB).reduce<Record<string, string>>(
  (acc, [path, tab]) => {
    acc[tab] = path
    return acc
  },
  {}
)

const normalizePath = (path: string) => {
  if (!path || path === '/') return '/dashboard'
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

const getTabFromBrowserPath = () => {
  if (typeof window === 'undefined') return 'tong-quan'
  const path = normalizePath(window.location.pathname)
  return MENU_PATH_TO_TAB[path] || path
}

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    storage.get<User>(STORAGE_KEYS.USER_INFO)
  )
  const [currentTab, setCurrentTab] = useState<string>(() => getTabFromBrowserPath())

  useEffect(() => {
    const handlePopState = () => {
      setCurrentTab(getTabFromBrowserPath())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleTabChange = (tabKey: string, to?: string) => {
    const nextPath = normalizePath(to || TAB_TO_MENU_PATH[tabKey] || tabKey)
    const nextTab = MENU_PATH_TO_TAB[nextPath] || tabKey

    setCurrentTab(nextTab)

    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath)
    }
  }

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user)
    handleTabChange('tong-quan', '/dashboard')
  }

  const handleLogout = async () => {
    await authService.logout()
    setCurrentUser(null)
    window.history.pushState({}, '', '/login')
  }

  // If user is authenticated, wrap with common Ant Design AppLayout
  if (currentUser) {
    const role = currentUser.role?.toUpperCase() || 'ADMIN'

    const renderRoleContent = () => {
      // 1. Core Workflow & Operations Views (Admin / Faculty)
      if (currentTab === 'cau-hinh-quy-trinh') {
        return <WorkflowConfigView />
      }

      if (
        currentTab === 'ho-so-tien-do' ||
        currentTab === 'theo-doi-tre-han' ||
        currentTab === 'trung-lap' ||
        currentTab === 'can-thiep-ngoai-le' ||
        currentTab === 'duyet-de-cuong'
      ) {
        return <ProgressAndExceptionsView activeSubTab={currentTab} />
      }

      if (currentTab === 'bieu-mau-thong-bao') {
        return <TemplatesAndNotificationView />
      }

      if (currentTab === 'dot-do-an') {
        return <BatchManagementView />
      }

      const rbacTabs = ['nguoi-dung-phan-quyen', 'users', 'roles', 'permissions', 'menus']
      if (rbacTabs.includes(currentTab) || currentTab.startsWith('/admin/')) {
        const activeTab = currentTab.startsWith('/admin/')
          ? currentTab.replace('/admin/', '')
          : currentTab === 'nguoi-dung-phan-quyen'
            ? 'users'
            : currentTab

        return (
          <RbacManagementView
            activeTab={activeTab}
            onNavigateToTab={handleTabChange}
          />
        )
      }

      // 2. Main Role Dashboards (Tong Quan)
      if (currentTab === 'tong-quan' || currentTab === 'dashboard' || currentTab === '/dashboard') {
        switch (role) {
          case 'ADMIN':
          case 'FACULTY_STAFF':
            return (
              <AdminDashboardContent
                adminName={currentUser.fullName || currentUser.username}
              />
            )
          case 'LECTURER':
          case 'TEACHER':
            return <LecturerDashboardContent currentUser={currentUser} />
          case 'STUDENT':
            return <StudentDashboardContent currentUser={currentUser} />
          case 'COMMITTEE':
          case 'COUNCIL':
            return <CouncilDashboardContent currentUser={currentUser} />
          default:
            return (
              <AdminDashboardContent
                adminName={currentUser.fullName || currentUser.username}
              />
            )
        }
      }

      // 3. Dynamic Menu Route Catching:
      // If a route/URL has no existing component, gracefully catch and display 404 Route Not Found!
      return (
        <RouteNotFoundView
          path={currentTab}
          onBackToDashboard={() => handleTabChange('tong-quan', '/dashboard')}
          onGoToMenuConfig={() => handleTabChange('nguoi-dung-phan-quyen', '/users')}
        />
      )
    }

    return (
      <AppLayout
        currentUser={currentUser}
        currentTab={currentTab}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
      >
        {renderRoleContent()}
      </AppLayout>
    )
  }

  // Default: Login Page
  return <LoginPage onLoginSuccess={handleLoginSuccess} />
}

export default App
