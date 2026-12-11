import { UserPermissionsView } from '@/features/admin/pages/RbacManagement/UserPermissionsView'
import { PermissionContext } from '@/features/auth/PermissionContext'
import { AcademicCalendarView } from '@/features/workflow/AcademicCalendarView'
import { RoundScheduleView } from '@/features/workflow/RoundScheduleView'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useConfirmDiscard } from '@/components/ui'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'
import { authService } from '@/features/auth/api/authService'
import { LoginPage } from '@/features/auth'
import {
  AppLayout,
  ComingSoonView,
} from '@/components/layout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { RbacSetupView } from '@/features/admin/pages/RbacManagement/RbacSetupView'
import { MenuConfigurationView } from '@/features/admin/pages/RbacManagement/MenuConfigurationView'
import type { User } from '@/features/auth/types'
import { subscribeRbacChanges } from '@/services/api/rbacService'
import { AuditLogView, DepartmentView, TaskView, ThesisView } from '@/features/workflow/ExistingApiViews'
import { GuidanceConfirmHub, GuidedThesesHub, ProposalReviewHub } from '@/features/workflow/GuidanceHubs'
import { DocumentTemplatesView } from '@/features/workflow/DocumentTemplatesView'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { DashboardView } from '@/features/dashboard/DashboardView'
import { SemesterAnalyticsView } from '@/features/analytics/SemesterAnalyticsView'
import { queueThesisOpen } from '@/features/dashboard/pendingThesis'
import { EmailTemplatesView, NotificationSettingsView } from '@/features/notifications/NotificationSettingsView'
import { LecturerDirectoryView } from '@/features/lecturers/LecturerDirectoryView'
import { LecturerProfileView } from '@/features/lecturers/LecturerProfileView'
import { OverdueView, RoundManagementView, StudentProposalView, WorkflowEditorView } from '@/features/workflow/CoreViews'

const SIMILARITY_STEPS = ['plagiarismCheck']
const PROPOSAL_REVIEW_STEPS = ['reviewProposal', 'facultyFinalApproval']

// Menus with no dedicated screen yet; showing a generic view here would duplicate another menu's UI.
const COMING_SOON_PATHS = new Set([
  '/committee', '/committee/list', '/committee/assignments', '/committee/schedule', '/committee/results',
  '/committee/my', '/committee/my/list', '/committee/my/schedule', '/committee/my/documents', '/committee/scoring',
  '/student/defense/schedule', '/student/defense/results',
  '/progress/topic-renames',
  '/rounds/participants', '/notifications/list', '/directory/topics',
  '/catalogs/training-systems', '/settings/general', '/settings/email',
  '/account', '/account/profile', '/account/password',
  '/templates/delivery-history',
])

const MENU_PATH_TO_TAB: Record<string, string> = {
  '/dashboard': 'tong-quan',
  '/rounds': 'dot-do-an',
  '/rounds/academic-years': 'nam-hoc',
  '/rounds/semesters': 'nam-hoc',
  '/rounds/list': 'ds-dot-do-an',
  '/rounds/schedule': 'moc-nop-thong-bao',
  '/directory/lecturers': 'ds-giang-vien',
  '/topics': 'quan-ly-de-tai',
  '/topics/all': 'ds-de-tai',
  '/directory/topics': 'ds-de-tai-cong-khai',
  '/lecturer/topics': 'de-tai-cua-toi',
  '/lecturer/advising/registrations': 'dang-ky-cho-xac-nhan',
  '/lecturer/advising/students': 'sinh-vien-huong-dan',
  '/lecturer/advising/documents': 'ho-so-cho-duyet',
  '/lecturer/advising/history': 'lich-su-duyet',
  '/topics/approve': 'duyet-de-tai',
  '/topics/suggested': 'ngan-hang-de-tai',
  '/advisor-assign': 'phan-cong',
  '/progress': 'ho-so-tien-do',
  '/progress/list': 'ds-ho-so-tien-do',
  '/progress/outline': 'duyet-de-cuong',
  '/progress/proposals': 'duyet-de-cuong-khoa',
  '/lecturer/advising/proposals': 'duyet-de-cuong-gvhd',
  '/lecturer/advising/guidance': 'xac-nhan-huong-dan',
  '/document-templates': 'mau-van-ban',
  '/notifications': 'thong-bao',
  '/notifications/settings': 'cau-hinh-thong-bao',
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
  '/admin/menus': 'menus',
  '/admin/user-permissions': 'user-permissions',
  '/tasks': 'tac-vu-quy-trinh',
  '/reports': 'bao-cao-thong-ke',
  '/settings': 'cai-dat-he-thong',
  '/settings/audit': 'nhat-ky-thao-tac',
  '/catalogs/departments': 'khoa-bo-mon',
  '/student/proposal': 'dang-ky-de-tai',
  '/student/progress': 'tien-trinh-do-an',
  '/student/history': 'do-an-da-thuc-hien',
  '/student/documents': 'ho-so-da-nop',
}

const TAB_TO_MENU_PATH = Object.entries(MENU_PATH_TO_TAB).reduce<Record<string, string>>(
  (acc, [path, tab]) => {
    acc[tab] = path === '/rounds/semesters' ? '/rounds/academic-years' : path
    return acc
  },
  {}
)

const normalizePath = (path: string) => {
  if (!path || path === '/' || path.replace(/\/+$/, '') === '/login') return '/dashboard'
  if (path.replace(/\/+$/, '') === '/rounds/semesters') return '/rounds/academic-years'
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

const getTabFromBrowserPath = () => {
  if (typeof window === 'undefined') return 'tong-quan'
  const path = normalizePath(window.location.pathname)
  return MENU_PATH_TO_TAB[path] || path
}

export /** Renders the current page from inside the error boundary, so even a throw while choosing the page is caught. */
function RoleContent({ render }: { render: () => ReactNode }) { return <>{render()}</> }

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    storage.get<User>(STORAGE_KEYS.USER_INFO)
  )
  const dirtyNavigation = useRef(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [currentTab, setCurrentTab] = useState<string>(() => getTabFromBrowserPath())

  useEffect(() => {
    if (!currentUser?.id) { setAuthLoading(false); return }
    let active = true
    const refresh = async () => {
      try {
        const response = await authService.getCurrentUser()
        if (active && response.data) {
          const next = { ...response.data, currentRoundId: storage.get<User>(STORAGE_KEYS.USER_INFO)?.currentRoundId }
          storage.set(STORAGE_KEYS.USER_INFO, next)
          setCurrentUser(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
        }
      } catch { /* Request errors are handled by the shared client. */ }
      finally { if (active) setAuthLoading(false) }
    }
    void refresh()
    const unsubscribe = subscribeRbacChanges(() => void refresh())
    const focus = () => void refresh()
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh() }, 30000)
    window.addEventListener('auth-permissions-refresh', focus)
    window.addEventListener('focus', focus)
    return () => { active = false; unsubscribe(); window.clearInterval(timer); window.removeEventListener('auth-permissions-refresh', focus); window.removeEventListener('focus', focus) }
  }, [currentUser?.id])

  useEffect(() => {
    const handlePopState = () => {
      setCurrentTab(getTabFromBrowserPath())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    const handler = (event: Event) => { dirtyNavigation.current = (event as CustomEvent<boolean>).detail }
    window.addEventListener('rbac-dirty', handler)
    return () => window.removeEventListener('rbac-dirty', handler)
  }, [])
  const confirmDiscard = useConfirmDiscard()
  const handleTabChange = (tabKey: string, to?: string) => {
    if (dirtyNavigation.current) {
      void confirmDiscard({ title: 'Bỏ thay đổi phân quyền chưa lưu?', content: 'Các thay đổi phân quyền chưa lưu sẽ bị mất nếu bạn rời khỏi màn hình này.' })
        .then(leave => { if (leave) { dirtyNavigation.current = false; navigateTo(tabKey, to) } })
      return
    }
    navigateTo(tabKey, to)
  }
  const navigateTo = (tabKey: string, to?: string) => {
    const [pathOnly, query = ''] = (to || '').split('?')
    const queuedThesis = new URLSearchParams(query).get('thesis')
    if (queuedThesis) queueThesisOpen(queuedThesis)
    const rawPath = pathOnly || TAB_TO_MENU_PATH[tabKey] || tabKey
    const nextPath = normalizePath(rawPath.startsWith('/') ? rawPath : `/${rawPath}`)
    const nextTab = MENU_PATH_TO_TAB[nextPath] || (to ? nextPath : tabKey)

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

  if (authLoading) return <div style={{ padding: 32 }}>Đang kiểm tra quyền truy cập…</div>

  // If user is authenticated, wrap with common Ant Design AppLayout
  if (currentUser) {

    const renderRoleContent = () => {
      const path = normalizePath(window.location.pathname)
      if (COMING_SOON_PATHS.has(path)) return <ComingSoonView />
      if (path === '/admin/user-permissions') return <UserPermissionsView />
      if (path === '/notifications') return <NotificationsPage onNavigate={to => handleTabChange(to, to)} />
      if (path === '/notifications/settings') return <NotificationSettingsView />
      if (path === '/tasks') return <TaskView currentUser={currentUser} />
      if (path === '/catalogs/departments') return <DepartmentView />
      if (path === '/settings/audit') return <AuditLogView currentUser={currentUser} />
      if (path === '/directory/lecturers' || path === '/directory') return <LecturerDirectoryView />
      if (path === '/lecturer/profile') return <LecturerProfileView currentUser={currentUser} />
      if (path === '/student/proposal') return <StudentProposalView currentUser={currentUser} />
      if (path === '/rounds/academic-years') return <AcademicCalendarView currentUser={currentUser} />
      if (path === '/rounds/list' || path === '/rounds') return <RoundManagementView />
      if (path === '/rounds/schedule') return <RoundScheduleView />
      if (path === '/workflow-config' || path.startsWith('/workflow-config/')) return <WorkflowEditorView />
      if (path === '/templates/notifications') return <EmailTemplatesView />
      if (path === '/templates/documents') return <DocumentTemplatesView />
      if (path === '/templates' || path.startsWith('/templates/')) return <WorkflowEditorView />
      if (path === '/progress/overdue') return <OverdueView />
      if (path === '/document-templates') return <DocumentTemplatesView />
      if (path === '/lecturer/advising/proposals' || path === '/lecturer/advising/students') return <ProposalReviewHub currentUser={currentUser} />
      if (path === '/lecturer/advising/guidance') return <GuidanceConfirmHub currentUser={currentUser} />
      if (path === '/lecturer/advising/documents') return <GuidedThesesHub currentUser={currentUser} />
      if (path === '/progress/proposals') return <TaskView currentUser={currentUser} title="Duyệt đề cương" stepKeys={PROPOSAL_REVIEW_STEPS} />
      if (path === '/student/progress') return <ThesisView key="thesis-current" currentUser={currentUser} title="Đồ án đang thực hiện" view="current" />
      if (path === '/student/submit') return <ThesisView key="thesis-submit" currentUser={currentUser} title="Nộp báo cáo" view="current" />
      if (path === '/student/defense' || path.startsWith('/student/defense/')) return <ThesisView key="thesis-defense" currentUser={currentUser} title="Bảo vệ đồ án" view="current" />
      if (path === '/reports/results') return <ThesisView key="thesis-results" currentUser={currentUser} title="Kết quả đồ án" view="completed" />
      if (path === '/student/history') return <ThesisView key="thesis-list" currentUser={currentUser} title="Danh sách đồ án" view="completed" />
      if (path === '/reports/progress') return <SemesterAnalyticsView key="semester-analytics" onNavigate={to => handleTabChange(to, to)} />
      if (['/topics/all', '/student', '/student/documents', '/lecturer', '/lecturer/topics', '/lecturer/advising', '/lecturer/advising/history', '/progress/list', '/reports'].includes(path)) {
        return <ThesisView key="thesis-all" currentUser={currentUser} title="Hồ sơ ĐATN" />
      }
      if (path === '/lecturer/advising/registrations') return <ThesisView key="thesis-pending" currentUser={currentUser} title="Đăng ký chờ xác nhận" pendingOnly />
      if (path === '/progress/similarity') return <TaskView currentUser={currentUser} title="Kết quả trùng lặp" stepKeys={SIMILARITY_STEPS} defaultGroup="FACULTY_STAFF" />
      if (['/progress', '/progress/outline'].includes(path)) {
        return <TaskView currentUser={currentUser} />
      }
      if (path === '/progress/exceptions') return <ThesisView key="thesis-watch" currentUser={currentUser} title="Hồ sơ cần theo dõi" />
      // 1. Core Workflow & Operations Views (Admin / Faculty)
      if (currentTab === 'cau-hinh-quy-trinh') return <WorkflowEditorView />

      if (
        currentTab === 'ho-so-tien-do' ||
        currentTab === 'theo-doi-tre-han' ||
        currentTab === 'trung-lap' ||
        currentTab === 'can-thiep-ngoai-le' ||
        currentTab === 'duyet-de-cuong'
      ) {
        return currentTab === 'theo-doi-tre-han' ? <OverdueView /> : <TaskView currentUser={currentUser} />
      }

      if (currentTab === 'bieu-mau-thong-bao') {
        return <WorkflowEditorView />
      }

      if (currentTab === 'dot-do-an') {
        return <RoundManagementView />
      }

      const rbacTabs = ['nguoi-dung-phan-quyen', 'users', 'roles', 'menus']
      if (rbacTabs.includes(currentTab) || ['/admin/users', '/admin/roles', '/admin/menus'].includes(currentTab)) {
        const activeTab = currentTab.startsWith('/admin/')
          ? currentTab.replace('/admin/', '')
          : currentTab === 'nguoi-dung-phan-quyen'
            ? 'users'
            : currentTab

        if (activeTab === 'menus') return <MenuConfigurationView />

        return (
          <RbacSetupView
            key={activeTab}
            activeTab={activeTab}
            onNavigateToTab={handleTabChange}
          />
        )
      }

      // 2. Main Role Dashboards (Tong Quan)
      if (currentTab === 'tong-quan' || currentTab === 'dashboard' || currentTab === '/dashboard') {
        return <DashboardView onNavigate={to => handleTabChange(to, to)} />
      }

      // 3. Dynamic Menu Route Catching:
      // If a route/URL has no existing component, show the "in development" placeholder.
      return <ComingSoonView />
    }

    return (
      <PermissionContext.Provider value={currentUser.permissions || []}><AppLayout
        currentUser={currentUser}
        currentTab={currentTab}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
      >
        <ErrorBoundary resetKey={currentTab}><RoleContent render={renderRoleContent} /></ErrorBoundary>
      </AppLayout></PermissionContext.Provider>
    )
  }

  // Default: Login Page
  return <LoginPage onLoginSuccess={handleLoginSuccess} />
}

export default App
