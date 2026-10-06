import { useState } from 'react'
import { DataTable, EntityCell, FilterField, Input, Select, StatusBadge } from '@/components/ui'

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

/** Dashboard sample: uses the same table and controls as API-backed lists. */
export function AdminUserTable() {
  const [query, setQuery] = useState('')
  const [faculty, setFaculty] = useState<string>()
  const [status, setStatus] = useState<string>()
  const [role, setRole] = useState<string>()
  const users = SAMPLE_USERS.filter(user =>
    `${user.name} ${user.code}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')) &&
    (!faculty || user.faculty === faculty) && (!role || user.roleType === role) &&
    (!status || (status === 'locked' ? user.isLocked : user.statusType === status)))
  return <DataTable<UserItem> rowKey="id" title="Quản lý Tài khoản & Phân quyền Hệ thống"
    subtitle="Danh sách minh họa giao diện" dataSource={users} scroll={{ x: 800 }}
    pagination={{ pageSize: 5, hideOnSinglePage: true }}
    extraFilters={<>
      <FilterField label="Tìm tài khoản" htmlFor="sample-user-query"><Input id="sample-user-query" allowClear placeholder="MSSV, MSGV, họ tên…" value={query} onChange={event => setQuery(event.target.value)} /></FilterField>
      <Select aria-label="Khoa / Viện" allowClear placeholder="Tất cả Khoa / Viện" style={{ minWidth: 200 }} value={faculty} onChange={setFaculty} options={[...new Set(SAMPLE_USERS.map(user => user.faculty))].map(value => ({ value, label: value }))} />
      <Select aria-label="Trạng thái" allowClear placeholder="Tất cả trạng thái" style={{ minWidth: 160 }} value={status} onChange={setStatus} options={[{ value: 'active', label: 'Đang học / Đang dạy' }, { value: 'warning', label: 'Tạm hoãn / Bảo lưu' }, { value: 'locked', label: 'Khóa tài khoản' }]} />
      <Select aria-label="Vai trò" allowClear placeholder="Tất cả vai trò" style={{ minWidth: 160 }} value={role} onChange={setRole} options={[{ value: 'student', label: 'Sinh viên' }, { value: 'lecturer', label: 'Giảng viên' }, { value: 'head', label: 'Trưởng bộ môn / Khoa' }]} />
    </>}
    columns={[
      { title: 'Tài khoản & Định danh', dataIndex: 'name', render: (_, user) => <EntityCell name={user.name} description={user.code} avatar /> },
      { title: 'Vai trò', dataIndex: 'role' },
      { title: 'Khoa / Bộ môn', dataIndex: 'faculty' },
      { title: 'Trạng thái', dataIndex: 'status', render: (_, user) => <StatusBadge tone={user.statusType === 'active' ? 'success' : 'warning'}>{user.status}</StatusBadge> },
      { title: 'Đăng nhập gần nhất', dataIndex: 'lastLogin' },
    ]}
  />
}
