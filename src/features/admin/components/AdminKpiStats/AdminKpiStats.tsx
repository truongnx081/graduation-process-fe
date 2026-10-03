import React from 'react'
import {
  BookOpenCheck,
  CheckCircle2,
  GraduationCap,
  PieChart,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react'
import styles from './AdminKpiStats.module.scss'

export const AdminKpiStats: React.FC = () => {
  return (
    <div className={styles.grid}>
      {/* Stat 1: Sinh viên */}
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.meta}>
            <span className={styles.label}>Tổng số Sinh viên</span>
            <span className={styles.value}>28,450</span>
          </div>
          <div className={`${styles['icon-box']} ${styles['icon-box--primary']}`}>
            <GraduationCap size={24} />
          </div>
        </div>
        <div className={styles.middle}>
          <span className={`${styles.badge} ${styles['badge--blue']}`}>
            <TrendingUp size={13} />
            <span>+4.2% so với kỳ trước</span>
          </span>
          <span className={styles['sub-note']}>Khóa 2021 - 2024</span>
        </div>
        <div className={styles['progress-track']}>
          <div className={`${styles['progress-bar']} ${styles['progress-bar--blue']}`} style={{ width: '84%' }} />
        </div>
      </div>

      {/* Stat 2: Giảng viên */}
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.meta}>
            <span className={styles.label}>Giảng viên &amp; Cán bộ</span>
            <span className={styles.value}>1,240</span>
          </div>
          <div className={`${styles['icon-box']} ${styles['icon-box--secondary']}`}>
            <UserCheck size={24} />
          </div>
        </div>
        <div className={styles.middle}>
          <span className={`${styles.badge} ${styles['badge--green']}`}>
            <CheckCircle2 size={13} />
            <span>Hoạt động 98%</span>
          </span>
          <span className={styles['sub-note']}>124 GS / PGS</span>
        </div>
        <div className={styles['progress-track']}>
          <div className={`${styles['progress-bar']} ${styles['progress-bar--indigo']}`} style={{ width: '98%' }} />
        </div>
      </div>

      {/* Stat 3: Lớp học phần */}
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.meta}>
            <span className={styles.label}>Lớp học phần mở kỳ này</span>
            <span className={styles.value}>856</span>
          </div>
          <div className={`${styles['icon-box']} ${styles['icon-box--dark']}`}>
            <BookOpenCheck size={24} />
          </div>
        </div>
        <div className={styles.middle}>
          <span className={`${styles.badge} ${styles['badge--purple']}`}>
            <PieChart size={13} />
            <span>94% sức chứa phòng</span>
          </span>
          <span className={styles['sub-note']}>12 phòng trống</span>
        </div>
        <div className={styles['progress-track']}>
          <div className={`${styles['progress-bar']} ${styles['progress-bar--navy']}`} style={{ width: '94%' }} />
        </div>
      </div>

      {/* Stat 4: Học phí */}
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.meta}>
            <span className={styles.label}>Thu học phí Học kỳ 1</span>
            <span className={styles.value}>92.6%</span>
          </div>
          <div className={`${styles['icon-box']} ${styles['icon-box--orange']}`}>
            <Wallet size={24} />
          </div>
        </div>
        <div className={styles.middle}>
          <span className={`${styles.badge} ${styles['badge--orange']}`}>
            <CheckCircle2 size={13} />
            <span>Đã thu 84.5 tỷ VNĐ</span>
          </span>
          <span className={styles['sub-note']}>Còn lại 6.8 tỷ</span>
        </div>
        <div className={styles['progress-track']}>
          <div className={`${styles['progress-bar']} ${styles['progress-bar--orange']}`} style={{ width: '92.6%' }} />
        </div>
      </div>
    </div>
  )
}
