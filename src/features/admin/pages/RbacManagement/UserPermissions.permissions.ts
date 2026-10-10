/** Screen capabilities must match the backend permission catalogue. */
export const userPermissionGroups = [
  { key: 'VIEW', label: 'Xem', actions: ['VIEW', 'EXPORT'] },
  { key: 'CREATE', label: 'Thêm', actions: ['CREATE'] },
  { key: 'DELETE', label: 'Xóa', actions: ['DELETE'] },
  { key: 'UPDATE', label: 'Sửa', actions: ['UPDATE', 'APPROVE', 'ASSIGN_ROLE'] },
] as const

export const userOverridePermissions = {
  "view": "VIEW_USER_PERMISSIONS",
  "update": "USER_PERMISSIONS_UPDATE"
} as const
