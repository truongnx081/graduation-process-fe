import { Select } from '@/components/ui'
import type { FC } from 'react'
import { Server } from 'lucide-react'
import styles from './AdminFacultyChart.module.scss'

interface FacultyData {
  name: string
  students: string
  percent: number
  color: string
}

const FACULTY_DATA: FacultyData[] = [
  { name: 'Khoa Công nghệ Thông tin', students: '8,420 sinh viên', percent: 29.6, color: '#00236f' },
  { name: 'Viện Kinh tế số & Tài chính', students: '6,850 sinh viên', percent: 24.1, color: '#0051d5' },
  { name: 'Khoa Ngoại ngữ Ứng dụng', students: '5,110 sinh viên', percent: 18.0, color: '#316bf3' },
  { name: 'Viện Khoa học Dữ liệu & Trí tuệ Nhân tạo', students: '4,520 sinh viên', percent: 15.9, color: '#ef9900' },
  { name: 'Khoa Kỹ thuật Ô tô & Cơ điện tử', students: '3,550 sinh viên', percent: 12.4, color: '#757682' },
]

export const AdminFacultyChart: FC = () => {
  return (
    <div className={styles.card}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Phân bổ Sinh viên theo Khoa &amp; Viện Đào tạo</h2>
          <p className={styles.subtitle}>Thống kê quy mô sinh viên quy chuẩn niên khóa hiện tại</p>
        </div>
        <div className={styles['select-box']}>
          <span>Thời gian:</span>
          <Select aria-label="Kỳ thống kê" defaultValue="hk1" options={[
            { value: 'hk1', label: 'Học kỳ 1 (2024-2025)' },
            { value: 'y2324', label: 'Năm học 2023-2024' },
            { value: 'all', label: 'Toàn trường (Lũy kế)' },
          ]} />
        </div>
      </div>

      {/* Progress Breakdown */}
      <div className={styles['breakdown-list']}>
        {FACULTY_DATA.map((item, idx) => (
          <div key={idx} className={styles['breakdown-item']}>
            <div className={styles['item-header']}>
              <div className={styles['item-faculty']}>
                <span className={styles.dot} style={{ backgroundColor: item.color }} />
                <span>{item.name}</span>
              </div>
              <div className={styles['item-stat']}>
                <span className={styles['stat-count']}>{item.students}</span>
                <span className={styles['stat-percent']} style={{ color: item.color }}>
                  {item.percent}%
                </span>
              </div>
            </div>
            <div className={styles['bar-track']}>
              <div
                className={styles['bar-fill']}
                style={{ width: `${item.percent}%`, backgroundColor: item.color }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Live Server Strip */}
      <div className={styles['server-strip']}>
        <div className={styles['server-left']}>
          <div className={styles['server-icon']}>
            <Server size={22} />
          </div>
          <div>
            <div className={styles['server-name']}>
              <span>Cụm Máy chủ Trung tâm EDU-PROD-01</span>
              <span className={styles['server-pulse']} />
            </div>
            <p className={styles['server-desc']}>Băng thông ổn định • Khả năng đáp ứng tải 99.98%</p>
          </div>
        </div>

        <div className={styles['server-metrics']}>
          <div className={styles['metric-col']}>
            <span className={styles['metric-label']}>Tải máy chủ (Server Load)</span>
            <div className={styles['metric-value']}>
              <strong>24%</strong>
              <span>Bình thường</span>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles['metric-col']}>
            <span className={styles['metric-label']}>Người dùng đồng thời</span>
            <div className={styles['metric-value']}>
              <strong style={{ color: '#0051d5' }}>3,420</strong>
              <span style={{ color: '#444651' }}>online</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
