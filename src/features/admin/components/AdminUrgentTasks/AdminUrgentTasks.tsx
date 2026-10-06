import { Button } from '@/components/ui'
import type { FC } from 'react'
import { AlertTriangle, BellRing, CalendarDays, FileCheck2 } from 'lucide-react'
import styles from './AdminUrgentTasks.module.scss'

export const AdminUrgentTasks: FC = () => {
  return (
    <div className={styles.card}>
      <div className={styles.top}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles['title-group']}>
            <BellRing size={20} />
            <h2 className={styles.title}>Cần xử lý gấp</h2>
          </div>
          <span className={styles['count-badge']}>9 việc</span>
        </div>
        <p className={styles.subtitle}>
          Các yêu cầu hành chính và thông báo quan trọng trong ngày cần Super Admin phê duyệt.
        </p>

        {/* Tasks List */}
        <div className={styles['task-list']}>
          {/* Task 1 */}
          <div className={styles['task-item']}>
            <div className={styles['task-top']}>
              <div className={styles['task-title']}>
                <FileCheck2 size={18} color="#0051d5" />
                <span>Hồ sơ xin bảo lưu học tập</span>
              </div>
              <span className={styles['task-tag']}>5 hồ sơ</span>
            </div>
            <p className={styles['task-desc']}>
              Sinh viên K21 &amp; K22 gửi đơn gia hạn thời gian bảo lưu kỳ 1.
            </p>
            <div className={styles['task-actions']}>
              <Button action="view" type="text" className={styles['btn-secondary']}>
                Xem chi tiết
              </Button>
              <Button action="confirm" type="text" className={styles['btn-primary']}>
                Duyệt nhanh
              </Button>
            </div>
          </div>

          {/* Task 2 */}
          <div className={styles['task-item']}>
            <div className={styles['task-top']}>
              <div className={styles['task-title']}>
                <CalendarDays size={18} color="#ef9900" />
                <span>Đề xuất chuyển phòng thi</span>
              </div>
              <span className={`${styles['task-tag']} ${styles['task-tag--warning']}`}>
                3 giảng viên
              </span>
            </div>
            <p className={styles['task-desc']}>
              Học phần Giải tích 2 &amp; Cơ sở dữ liệu cần phòng máy dung lượng 90 chỗ.
            </p>
            <div className={styles['task-actions']}>
              <Button action="calendar" type="text" className={styles['btn-secondary']}>
                Kiểm tra lịch
              </Button>
              <Button action="confirm" type="text" className={styles['btn-primary']} style={{ backgroundColor: '#00236f' }}>
                Phê duyệt
              </Button>
            </div>
          </div>

          {/* Task 3 */}
          <div className={`${styles['task-item']} ${styles['task-item--alert']}`}>
            <div className={styles['task-top']}>
              <div className={`${styles['task-title']} ${styles['task-title--error']}`}>
                <AlertTriangle size={18} color="#ba1a1a" />
                <span>Cảnh báo bảo trì hạ tầng</span>
              </div>
              <span className={`${styles['task-tag']} ${styles['task-tag--danger']}`}>
                23:00 Hôm nay
              </span>
            </div>
            <p className={styles['task-desc']}>
              Dự kiến gián đoạn cổng thanh toán tín chỉ trong 45 phút để cập nhật API VietQR.
            </p>
            <div className={styles['task-actions']} style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, color: '#ba1a1a', fontWeight: 500 }}>
                Đã gửi thông báo đến 28.4k SV
              </span>
              <Button action="settings" type="text" className={styles['btn-secondary']}>
                Cấu hình
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={styles.footer}>
        <span className={styles.time}>Cập nhật lúc: 14:32 hôm nay</span>
        <Button action="view" type="text" className={styles['view-all']}>
          Xem tất cả yêu cầu →
        </Button>
      </div>
    </div>
  )
}
