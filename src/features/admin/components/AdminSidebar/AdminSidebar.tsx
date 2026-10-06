import { Button } from '@/components/ui'
import type { FC } from 'react'
import {
  BarChart3,
  BookOpen,
  ChevronsUpDown,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react'
import clsx from 'clsx'
import styles from './AdminSidebar.module.scss'

export interface AdminSidebarProps {
  currentTab?: string
  onTabChange?: (tab: string) => void
}

export const AdminSidebar: FC<AdminSidebarProps> = ({
  currentTab = 'tong-quan',
  onTabChange,
}) => {
  return (
    <aside className={styles.sidebar}>
      <div className={styles['scroll-area']}>
        {/* Brand Header */}
        <div className={styles.brand}>
          <div className={styles['brand-icon']}>
            <GraduationCap size={20} />
          </div>
          <div className={styles['brand-info']}>
            <span className={styles['brand-title']}>EduPortal</span>
            <span className={styles['brand-subtitle']}>Hệ thống Quản lý Đào tạo</span>
          </div>
        </div>

        {/* Semester selector pill */}
        <div className={styles['semester-box']}>
          <div className={styles['semester-pill']}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GraduationCap size={16} color="#0051d5" />
              <span>Học kỳ 1 • 2024-2025</span>
            </div>
            <ChevronsUpDown size={14} color="#757682" />
          </div>
        </div>

        {/* Section 1: Quản trị đào tạo */}
        <div className={styles['section-label']}>Quản trị đào tạo</div>
        <nav className={styles.nav}>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'tong-quan' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('tong-quan')}
          >
            <LayoutDashboard size={18} />
            <span>Tổng quan (Dashboard)</span>
          </Button>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'sinh-vien-giang-vien' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('sinh-vien-giang-vien')}
          >
            <Users size={18} />
            <span>Sinh viên &amp; Giảng viên</span>
          </Button>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'dao-tao-hoc-phan' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('dao-tao-hoc-phan')}
          >
            <BookOpen size={18} />
            <span>Đào tạo &amp; Học phần</span>
          </Button>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'tin-chi-hoc-phi' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('tin-chi-hoc-phi')}
          >
            <CreditCard size={18} />
            <span>Đăng ký Tín chỉ &amp; Học phí</span>
          </Button>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'bao-cao-thong-ke' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('bao-cao-thong-ke')}
          >
            <BarChart3 size={18} />
            <span>Báo cáo &amp; Thống kê</span>
          </Button>
        </nav>

        {/* Section 2: Hệ thống & Cấu hình */}
        <div className={styles['section-label']}>Hệ thống &amp; Cấu hình</div>
        <nav className={styles.nav}>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'phan-quyen' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('phan-quyen')}
          >
            <ShieldAlert size={18} />
            <span>Phân quyền &amp; Tài khoản</span>
          </Button>
          <Button
            type="text"
            className={clsx(styles['nav-item'], currentTab === 'cai-dat' && styles['nav-item--active'])}
            onClick={() => onTabChange?.('cai-dat')}
          >
            <Settings size={18} />
            <span>Cài đặt hệ thống</span>
          </Button>
        </nav>
      </div>

      {/* Footer SSO Status */}
      <div className={styles['footer-auth']}>
        <div className={styles['auth-card']}>
          <div className={styles['auth-info']}>
            <ShieldCheck size={18} color="#0051d5" />
            <div>
              <div className={styles['auth-tag']}>Cổng xác thực</div>
              <div className={styles['auth-status']}>SSO Đang hoạt động</div>
            </div>
          </div>
          <span className={styles['status-dot']} />
        </div>
      </div>
    </aside>
  )
}
