import { Button } from '@/components/ui'
import type { FC } from 'react'
import { AlertCircle, History, RefreshCw, Shield, ShieldCheck } from 'lucide-react'
import styles from './AdminAuditLogs.module.scss'

export const AdminAuditLogs: FC = () => {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles['title-group']}>
          <Shield size={20} />
          <h2 className={styles.title}>
            Nhật ký Hoạt động Hệ thống &amp; An toàn Thông tin (Audit Log)
          </h2>
        </div>
        <Button type="text" className={styles.link}>
          <History size={16} />
          <span>Xem toàn bộ Log bảo mật</span>
        </Button>
      </div>

      <div className={styles.grid}>
        {/* Log 1 */}
        <div className={styles['log-item']}>
          <div className={styles['log-top']}>
            <div className={`${styles['icon-box']} ${styles['icon-box--primary']}`}>
              <ShieldCheck size={18} />
            </div>
            <div className={styles['log-content']}>
              <span className={styles['log-title']}>Cấp quyền Trưởng bộ môn</span>
              <p className={styles['log-desc']}>
                Super Admin đã phê duyệt quyền duyệt đề cương cho PGS.TS Lê Thị Mai Lan.
              </p>
            </div>
          </div>
          <div className={styles['log-meta']}>
            <code>IP: 10.24.1.84 (Nội bộ)</code>
            <span>10 phút trước</span>
          </div>
        </div>

        {/* Log 2 */}
        <div className={styles['log-item']}>
          <div className={styles['log-top']}>
            <div className={`${styles['icon-box']} ${styles['icon-box--secondary']}`}>
              <RefreshCw size={18} />
            </div>
            <div className={styles['log-content']}>
              <span className={styles['log-title']}>Đồng bộ tuyển sinh Khóa 2024</span>
              <p className={styles['log-desc']}>
                Nhập tự động 6,200 hồ sơ trúng tuyển từ Cổng Bộ Giáo dục &amp; Đào tạo thành công.
              </p>
            </div>
          </div>
          <div className={styles['log-meta']}>
            <code>Dung lượng: 148 MB</code>
            <span>45 phút trước</span>
          </div>
        </div>

        {/* Log 3 */}
        <div className={`${styles['log-item']} ${styles['log-item--alert']}`}>
          <div className={styles['log-top']}>
            <div className={`${styles['icon-box']} ${styles['icon-box--danger']}`}>
              <AlertCircle size={18} />
            </div>
            <div className={styles['log-content']}>
              <span className={`${styles['log-title']} ${styles['log-title--danger']}`}>
                Cảnh báo Đăng nhập Bất thường
              </span>
              <p className={styles['log-desc']}>
                Phát hiện 3 lần sai mật khẩu liên tiếp vào tài khoản Quản trị đào tạo từ địa chỉ IP lạ.
              </p>
            </div>
          </div>
          <div className={`${styles['log-meta']} ${styles['log-meta--danger']}`}>
            <code>IP: 171.244.38.12 • Đã tự động chặn</code>
            <span>1 giờ trước</span>
          </div>
        </div>
      </div>
    </div>
  )
}
