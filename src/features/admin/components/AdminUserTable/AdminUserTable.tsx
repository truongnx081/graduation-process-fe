import React from 'react'
import { Filter, Key, Lock, Search, ShieldCheck, Unlock } from 'lucide-react'
import styles from './AdminUserTable.module.scss'

interface UserItem {
  id: string
  name: string
  code: string
  avatar?: string
  initials?: string
  role: string
  roleType: 'student' | 'head' | 'lecturer'
  faculty: string
  status: string
  statusType: 'active' | 'warning'
  lastLogin: string
  isLocked?: boolean
}

const SAMPLE_USERS: UserItem[] = [
  {
    id: '1',
    name: 'Trần Minh Quân',
    code: '21120485 • SV Khóa 21',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBnDIhSp4kpoTChV_LpbhnAbXknhY2b_4bj-yLuA3HCFQyI825pVOz228xBzexSAjdplUX0lVxyvqAcviJiP3_hHKxiGBXLGERgIYC6wANHZTYeGKW9a_HlH7bzLdBhDUE_L_zATd19wfE9Qf1JmNRww1jLV1rDltsmRwUtX3PJPSYuV06C02Fn5bxSU52TAPQHHDprUvrYqsnRd0k5yEAsHWQr2KMqHI5vMpzm5gi1',
    role: 'Sinh viên chính quy',
    roleType: 'student',
    faculty: 'Khoa Công nghệ Thông tin',
    status: 'Đang học',
    statusType: 'active',
    lastLogin: 'Vừa xong (14:28)',
  },
  {
    id: '2',
    name: 'PGS.TS Lê Thị Mai Lan',
    code: 'GV00142 • Trưởng Bộ môn',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD08LZ6HCZ55iu4hS3UQPTblCUuOFcUByEfgVAs05SNbsNsnh6Wl-WROS8TjqrMO_Z05bdbnTpxIK-u5knj6E5-hhiWSg-SLqI9cKqjKJIqTazC2OzgYxI16hR4L-aZyd38HYqrBMyAhfVTbnP7rPul0eWxWqufT1Wyvdv9zaWewCK7w2Q-kZRfZOnV1vrPGHLmQrf_J3oDOAiVbZAuEuNqHe8zmnQ1qxlHhf_u-4g5',
    role: 'Trưởng Bộ môn',
    roleType: 'head',
    faculty: 'Viện Kinh tế số & Tài chính',
    status: 'Đang giảng dạy',
    statusType: 'active',
    lastLogin: '13:15 Hôm nay',
  },
  {
    id: '3',
    name: 'ThS. Hoàng Quốc Bảo',
    code: 'GV00891 • Giảng viên',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAob1b--FwDnMvyxyRFcTZ9aXzKyOP9OmievgLM9YmypIf1KB2iJ_dqwVhc1mvuT6Ic_uxN3pjf35pcSgCZ1kyLrvLBe-n0dQOqX4AZy8eJz3Kfay-inzj4yomzLsClIz0Pfv_X4PUT1iAq8JVLdnEcONOBP0tn35vUAlWmvnGTw8K0bbKGP_ZKaEhl22SCLu6JN369_Br-DCN4XTvAxl3Ock-KAVkRp--h88rU_fTG',
    role: 'Giảng viên',
    roleType: 'lecturer',
    faculty: 'Khoa Ngoại ngữ Ứng dụng',
    status: 'Đang giảng dạy',
    statusType: 'active',
    lastLogin: 'Hôm qua, 18:40',
  },
  {
    id: '4',
    name: 'Hà Ngọc Linh',
    code: '22118930 • SV Khóa 22',
    initials: 'HN',
    role: 'Sinh viên chính quy',
    roleType: 'student',
    faculty: 'Viện AI & Data Science',
    status: 'Tạm hoãn / Bảo lưu',
    statusType: 'warning',
    lastLogin: '12 ngày trước',
    isLocked: true,
  },
]

export const AdminUserTable: React.FC = () => {
  return (
    <div className={styles.card}>
      {/* Header and Toolbar */}
      <div className={styles.header}>
        <div className={styles['title-group']}>
          <h2 className={styles.title}>Quản lý Tài khoản &amp; Phân quyền Hệ thống</h2>
          <p className={styles.subtitle}>Danh sách sinh viên, giảng viên và quản trị đơn vị gần đây</p>
        </div>

        <div className={styles.toolbar}>
          {/* Search Input */}
          <div className={styles['search-wrapper']}>
            <Search size={16} className={styles['search-icon']} />
            <input
              type="text"
              className={styles['search-input']}
              placeholder="Tìm MSSV, MSGV, họ tên..."
            />
          </div>

          {/* Department filter */}
          <select className={styles['filter-select']} defaultValue="all">
            <option value="all">Tất cả Khoa / Viện</option>
            <option value="cntt">Công nghệ Thông tin</option>
            <option value="kts">Kinh tế số</option>
            <option value="nn">Ngoại ngữ</option>
            <option value="ai">Khoa học Dữ liệu</option>
          </select>

          {/* Status filter */}
          <select className={styles['filter-select']} defaultValue="all">
            <option value="all">Tất cả Trạng thái</option>
            <option value="active">Đang học / Đang dạy</option>
            <option value="paused">Tạm hoãn / Bảo lưu</option>
            <option value="grad">Đã tốt nghiệp</option>
            <option value="locked">Khóa tài khoản</option>
          </select>

          {/* Role filter */}
          <select className={styles['filter-select']} defaultValue="all">
            <option value="all">Tất cả Vai trò</option>
            <option value="student">Sinh viên</option>
            <option value="lecturer">Giảng viên</option>
            <option value="head">Trưởng bộ môn / Khoa</option>
            <option value="admin">Quản trị viên</option>
          </select>

          {/* Advanced filter */}
          <button type="button" className={styles['filter-btn']}>
            <Filter size={16} />
            <span>Lọc nâng cao</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className={styles['table-wrapper']}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Tài khoản &amp; Định danh</th>
              <th>Vai trò</th>
              <th>Khoa / Bộ môn</th>
              <th>Trạng thái</th>
              <th>Đăng nhập gần nhất</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_USERS.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className={styles['user-cell']}>
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} className={styles.avatar} />
                    ) : (
                      <div className={styles.avatar}>{user.initials}</div>
                    )}
                    <div className={styles['user-info']}>
                      <span className={styles['user-name']}>{user.name}</span>
                      <span className={styles['user-id']}>{user.code}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className={`${styles['role-badge']} ${
                      user.roleType === 'head'
                        ? styles['role-badge--head']
                        : user.roleType === 'lecturer'
                        ? styles['role-badge--lecturer']
                        : styles['role-badge--student']
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td>{user.faculty}</td>
                <td>
                  <span
                    className={`${styles['status-pill']} ${
                      user.statusType === 'warning' ? styles['status-pill--warning'] : ''
                    }`}
                  >
                    <span
                      className={`${styles['status-dot']} ${
                        user.statusType === 'warning' ? styles['status-dot--gray'] : ''
                      }`}
                    />
                    <span>{user.status}</span>
                  </span>
                </td>
                <td style={{ color: '#444651' }}>{user.lastLogin}</td>
                <td>
                  <div className={styles.actions}>
                    <button type="button" className={styles['action-btn']} title="Đổi mật khẩu">
                      <Key size={16} />
                    </button>
                    <button type="button" className={styles['action-btn']} title="Phân quyền">
                      <ShieldCheck size={16} />
                    </button>
                    {user.isLocked ? (
                      <button
                        type="button"
                        className={styles['action-btn']}
                        title="Mở khóa tài khoản"
                        style={{ color: '#0051d5' }}
                      >
                        <Unlock size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`${styles['action-btn']} ${styles['action-btn--danger']}`}
                        title="Khóa tài khoản"
                      >
                        <Lock size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className={styles.pagination}>
        <div className={styles['page-info']}>
          Hiển thị <strong>1 - 4</strong> trên tổng số <strong>29,690</strong> tài khoản hoạt động
        </div>
        <div className={styles['page-controls']}>
          <button type="button" className={styles['page-btn']} disabled>
            Trước
          </button>
          <button type="button" className={`${styles['page-btn']} ${styles['page-btn--active']}`}>
            1
          </button>
          <button type="button" className={styles['page-btn']}>
            2
          </button>
          <button type="button" className={styles['page-btn']}>
            3
          </button>
          <span style={{ padding: '0 4px', color: '#757682', fontSize: 12 }}>...</span>
          <button type="button" className={styles['page-btn']}>
            742
          </button>
          <button type="button" className={styles['page-btn']}>
            Sau
          </button>
        </div>
      </div>
    </div>
  )
}
