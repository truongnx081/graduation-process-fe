import { Button, Input } from '@/components/ui'
import type { FC } from 'react'
import { Bell, Calendar, HelpCircle, LogOut, Search, User } from 'lucide-react'
import styles from './AdminHeader.module.scss'

export interface AdminHeaderProps {
  userName?: string
  userRoleTitle?: string
  onLogout?: () => void
}

export const AdminHeader: FC<AdminHeaderProps> = ({
  userName = 'Quản trị viên Nguyễn Văn An',
  userRoleTitle = 'Quản trị viên hệ thống (Super Admin)',
  onLogout,
}) => {
  return (
    <header className={styles.header}>
      {/* Search Input */}
      <div className={styles['search-box']}>
        <Search size={18} className={styles['search-icon']} />
        <Input
          type="text"
          className={styles['search-input']}
          placeholder="Tìm kiếm mã sinh viên, giảng viên, lớp học phần..."
        />
      </div>

      {/* Header Actions */}
      <div className={styles.actions}>
        {/* Semester Tag */}
        <div className={styles['semester-tag']}>
          <Calendar size={16} color="#0051d5" />
          <span>Học kỳ 1 - 2024-2025</span>
        </div>

        {/* Notifications */}
        <Button type="text" className={styles['icon-btn']} title="Thông báo">
          <Bell size={18} />
          <span className={styles['badge-dot']} />
        </Button>

        {/* Help */}
        <Button type="text" className={styles['icon-btn']} title="Trợ giúp">
          <HelpCircle size={18} />
        </Button>

        {/* User Profile */}
        <div className={styles['user-profile']}>
          <div className={styles.avatar}>
            <User size={16} />
          </div>
          <div className={styles['user-details']}>
            <span className={styles['user-name']}>{userName}</span>
            <span className={styles['user-role']}>{userRoleTitle}</span>
          </div>
        </div>

        {/* Logout Button */}
        {onLogout && (
          <Button type="text" className={styles['logout-btn']} onClick={onLogout} title="Đăng xuất">
            <LogOut size={14} />
            <span>Đăng xuất</span>
          </Button>
        )}
      </div>
    </header>
  )
}
