import type { MenuItemData, PermissionItem, RoleItem } from '@/services/api/rbacService'

const roleNames: Record<string, string> = {
  ADMIN: 'Quản trị viên hệ thống', LECTURER: 'Giảng viên',
  FACULTY_STAFF: 'Cán bộ khoa', COMMITTEE: 'Thành viên hội đồng', STUDENT: 'Sinh viên',
}
const moduleNames: Record<string, string> = {
  DIRECTORY: 'Tra cứu giảng viên và đề tài', RBAC: 'Người dùng và phân quyền', MENU: 'Truy cập màn hình', COMMON: 'Chức năng chung',
  TOPIC: 'Đề tài', STUDENT: 'Đồ án của sinh viên', LECTURER: 'Hướng dẫn đồ án',
  FACULTY: 'Quản lý cấp khoa', COMMITTEE: 'Hội đồng bảo vệ', CONFIG: 'Cấu hình hệ thống',
  ROUND: 'Đợt đồ án', USER: 'Người dùng', ROLE: 'Vai trò', PERMISSION: 'Phân quyền',
  SYSTEM: 'Hệ thống', NOTIFICATION: 'Thông báo', REPORT: 'Báo cáo',
}
export const userTypeLabel = (type: string) => ({ ADMIN: 'Quản trị viên', LECTURER: 'Giảng viên', STUDENT: 'Sinh viên' }[type] || 'Chưa phân loại')
export const roleLabel = (role: RoleItem) => role.roleName && role.roleName !== role.roleCode ? role.roleName.replace(/ADMIN/g, 'Quản trị viên hệ thống') : roleNames[role.roleCode] || 'Vai trò tùy chỉnh'
export const moduleLabel = (module: string) => moduleNames[module] || 'Chức năng khác'
export const permissionLabel = (permission: PermissionItem) => permission.name
  .replace(/ADMIN/g, 'Quản trị viên hệ thống').replace(/Source code/gi, 'mã nguồn').replace(/Export/gi, 'xuất dữ liệu')
  .replace(/GVHD/g, 'giảng viên hướng dẫn').replace(/email/gi, 'thư điện tử').replace(/Truy cập \/ Xem:/g, 'Xem màn hình:').replace(/ & /g, ' và ')
export function screenLabel(menu: MenuItemData, menus: MenuItemData[]) {
  const parent = menus.find(item => item.id === menu.parentId)
  return parent ? `${parent.label} / ${menu.label}` : menu.label
}
export const vietnameseValidation = {
  required: 'Vui lòng nhập hoặc chọn ${label}',
  whitespace: '${label} không được để trống',
  types: { email: 'Địa chỉ thư điện tử không hợp lệ' },
  string: { min: '${label} phải có ít nhất ${min} ký tự', max: '${label} không được quá ${max} ký tự' },
}
export function friendlyError(error: unknown, fallback: string) {
  const message = (error as { message?: string })?.message
  if (!message) return fallback
  if (/Network Error|Failed to fetch/i.test(message)) return 'Không kết nối được với hệ thống. Vui lòng thử lại.'
  if (/timeout/i.test(message)) return 'Hệ thống phản hồi chậm. Vui lòng thử lại.'
  if (/Request failed with status code/i.test(message)) return fallback
  return message.replace(/ADMIN/g, 'Quản trị viên hệ thống').replace(/VIEW_[A-Z_]+/g, 'quyền xem màn hình')
}
