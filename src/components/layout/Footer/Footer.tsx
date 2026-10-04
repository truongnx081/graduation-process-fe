import type { FC } from 'react'
import styles from './Footer.module.scss'

export const Footer: FC = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.info}>
          <p className={styles.title}>Phòng Công nghệ Thông tin &amp; Chuyển đổi số</p>
          <p className={styles.contact}>Email: it-support@eduportal.edu.vn | Hotline: (024) 3869 2140</p>
        </div>
        <div className={styles.copyright}>
          <p>© 2025 EduPortal. Hệ thống Quản trị Đào tạo &amp; Khảo thí Trường học. Bảo lưu mọi quyền.</p>
        </div>
      </div>
    </footer>
  )
}
