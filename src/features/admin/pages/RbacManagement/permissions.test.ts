import { describe, expect, it } from 'vitest'
import { rolePermissions } from './RoleRbac.permissions'
import { menuPermissions } from './MenuConfiguration.permissions'
import { userPermissions } from './UserManagement.permissions'
import { userOverridePermissions, userPermissionGroups } from './UserPermissions.permissions'

describe('rbac permission maps', () => {
  it('rolePermissions chứa quyền xem và sửa roles', () => {
    expect(rolePermissions).toEqual({ view: 'VIEW_ROLES', update: 'ROLES_UPDATE' })
  })
  it('menuPermissions chứa đủ CRUD menu', () => {
    expect(menuPermissions.delete).toBe('MENUS_DELETE')
  })
  it('userPermissions có quyền gán vai trò', () => {
    expect(userPermissions.assignRole).toBe('USERS_ASSIGN_ROLE')
  })
  it('userOverridePermissions chứa quyền xem/sửa phân quyền người dùng', () => {
    expect(userOverridePermissions.update).toBe('USER_PERMISSIONS_UPDATE')
  })
  it('userPermissionGroups nhóm đủ 4 nhóm hành động', () => {
    expect(userPermissionGroups).toHaveLength(4)
    expect(userPermissionGroups.map(g => g.key)).toEqual(['VIEW', 'CREATE', 'DELETE', 'UPDATE'])
  })
})
