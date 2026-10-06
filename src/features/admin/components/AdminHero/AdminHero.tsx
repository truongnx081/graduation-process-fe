import { Button } from '@/components/ui'
import type { FC } from 'react'
import { CalendarCheck, Download, UserPlus } from 'lucide-react'
import styles from './AdminHero.module.scss'

export interface AdminHeroProps {
  adminName?: string
}

export const AdminHero: FC<AdminHeroProps> = ({
  adminName = 'Quản trị viên Nguyễn Văn An (Super Admin)',
}) => {
  return (
    <div className={styles.hero}>
      <div className={styles['blob-1']} />
      <div className={styles['blob-2']} />

      <div className={styles.content}>
        {/* Info Left */}
        <div className={styles.info}>
          <div className={styles['status-badge']}>
            <span className={styles['pulse-dot']} />
            <span>Hệ thống vận hành ổn định • Học kỳ 1 (2024 - 2025)</span>
          </div>
          <h1 className={styles.title}>Trung tâm Điều hành Quản trị EduPortal</h1>
          <p className={styles.description}>
            Chào mừng trở lại, <strong>{adminName}</strong>. Hôm nay có 8 yêu cầu mới cần kiểm duyệt
            và 1 lịch bảo trì định kỳ.
          </p>
        </div>

        {/* Action Buttons Right */}
        <div className={styles.actions}>
          <Button type="text" className={styles['btn-primary']}>
            <UserPlus size={18} />
            <span>Thêm sinh viên mới</span>
          </Button>
          <Button type="text" className={styles['btn-glass']}>
            <CalendarCheck size={18} />
            <span>Mở đợt đăng ký tín chỉ</span>
          </Button>
          <Button type="text" className={styles['btn-light']}>
            <Download size={18} />
            <span>Xuất báo cáo PDF/Excel</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
