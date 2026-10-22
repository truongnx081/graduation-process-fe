import { apiClient } from './apiClient'

export interface UserImportRow {
  row: number
  username: string
  fullName: string
  email: string
  phone: string
  userType: string
  departmentCode: string
  status: 'VALID' | 'INVALID' | 'CREATED' | 'FAILED'
  message?: string | null
}

export interface UserImportResult {
  total: number
  valid: number
  invalid: number
  created: number
  failed: number
  dryRun: boolean
  rows: UserImportRow[]
}

export interface UserItem {
  id: string
  username: string
  fullName: string
  email: string
  phone?: string
  userType: 'ADMIN' | 'LECTURER' | 'STUDENT' | string
  role: string
  roles: string[]
  permissions: string[]
  status: 'ACTIVE' | 'INACTIVE' | string
  departmentName?: string
}

export interface RoleItem {
  id: string
  roleCode: string
  roleName: string
  permissionCount: number
  permissionCodes: string[]
  permissionIds: string[]
  allowedPermissionIds: string[]
  permissionsVersion: number
}

export interface PermissionItem {
  id: string
  code: string
  name: string
  module: string
  menuCode?: string | null
  action?: string | null
  enabled?: boolean
}
export interface UserPermissionSnapshot { version: number; inheritedCodes: string[]; effectiveCodes: string[]; deniedPermissionIds: string[]; globalDeniedPermissionIds: string[]; protectedAdmin: boolean }

export interface RoleMembership { id: string; userId: string; roleId: string; thesisRoundId?: string | null }
export interface ThesisRoundItem { id: string; name: string; active: boolean }
export interface RbacSetupData {
  users: UserItem[]
  roles: RoleItem[]
  permissions: PermissionItem[]
  menus: MenuItemData[]
  memberships: RoleMembership[]
  rounds: ThesisRoundItem[]
  ownPermissions: string[]
}

export interface MenuItemData {
  id: string
  parentId?: string | null
  code: string
  label: string
  icon?: string
  path: string
  sortOrder: number
  permissionCode?: string | null
  active: boolean
  disabled?: boolean
  children?: MenuItemData[]
}

export interface PageRequest {
  page?: number
  size?: number
  search?: string
  userType?: string
  module?: string
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  page: number
  size: number
  totalPages: number
  first: boolean
  last: boolean
}

type RbacListener = () => void

const listeners = new Set<RbacListener>()

export const subscribeRbacChanges = (listener: RbacListener): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const notifyChanges = () => {
  listeners.forEach((listener) => listener())
}

const unwrapApiData = <T>(response: unknown): T => {
  if (
    response &&
    typeof response === 'object' &&
    'data' in response &&
    (response as { data?: unknown }).data !== undefined
  ) {
    return (response as { data: T }).data
  }

  return response as T
}

const toArray = <T>(value: unknown): T[] => {
  return Array.isArray(value) ? value : []
}

const toPage = <T>(value: unknown): PageResponse<T> => {
  const data = unwrapApiData<PageResponse<T> | T[]>(value)
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      page: 1,
      size: data.length || 20,
      totalPages: data.length ? 1 : 0,
      first: true,
      last: true,
    }
  }
  return data
}

export const rbacService = {
  async updateMenuConfiguration(id: string, menu: object): Promise<void> {
    await apiClient.put(`/rbac/menus/${id}/configuration`, { menu })
    notifyChanges()
  },
  async getSetup(): Promise<RbacSetupData> {
    return unwrapApiData<RbacSetupData>(await apiClient.get('/rbac/setup'))
  },
  async addMember(userId: string, roleId: string, thesisRoundId?: string): Promise<void> {
    await apiClient.post('/rbac/memberships', { userId, roleId, thesisRoundId })
    notifyChanges()
  },
  async removeMember(id: string): Promise<void> {
    await apiClient.delete(`/rbac/memberships/${id}`)
    notifyChanges()
  },
  async getUsers(): Promise<UserItem[]> {
    const response = await apiClient.get('/users')
    return toArray<UserItem>(unwrapApiData(response))
  },

  async getUsersPage(params: PageRequest = {}): Promise<PageResponse<UserItem>> {
    const response = await apiClient.get('/users', { params })
    return toPage<UserItem>(response)
  },

  async createUser(payload: {
    username: string
    fullName: string
    email: string
    phone?: string
    password?: string
    userType: 'ADMIN' | 'LECTURER' | 'STUDENT'
    roleId?: string
    departmentName?: string
  }): Promise<UserItem> {
    const response = await apiClient.post('/users', payload)
    const user = unwrapApiData<UserItem>(response)
    notifyChanges()
    return user
  },

  async downloadUserImportTemplate(): Promise<void> {
    const data = (await apiClient.get('/users/import/template', { responseType: 'blob' })) as unknown as Blob
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mau-nhap-tai-khoan.xlsx'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },

  /** dryRun=true only validates the file; dryRun=false creates every valid row. */
  async importUsers(file: File, dryRun: boolean): Promise<UserImportResult> {
    const form = new FormData()
    form.append('file', file)
    const result = unwrapApiData<UserImportResult>(await apiClient.post('/users/import', form, { params: { dryRun }, headers: { 'Content-Type': 'multipart/form-data' } }))
    if (!dryRun && result.created) notifyChanges()
    return result
  },

  async assignRoleToUser(
    userId: string,
    roleId: string,
    thesisRoundId?: string
  ): Promise<void> {
    await apiClient.post(`/users/${userId}/roles`, {
      roleId,
      thesisRoundId,
    })
    notifyChanges()
  },

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    await apiClient.delete(`/users/${userId}/roles/${roleId}`)
    notifyChanges()
  },

  async getRoles(): Promise<RoleItem[]> {
    const response = await apiClient.get('/roles')
    return toArray<RoleItem>(unwrapApiData(response))
  },

  async getRolesPage(params: PageRequest = {}): Promise<PageResponse<RoleItem>> {
    const response = await apiClient.get('/roles', { params })
    return toPage<RoleItem>(response)
  },

  async updateUser(id: string, payload: { fullName: string; email: string; phone?: string; status: string; userType: string }): Promise<UserItem> {
    const response = await apiClient.put(`/users/${id}`, payload)
    notifyChanges()
    return unwrapApiData<UserItem>(response)
  },
  async updateRole(id: string, payload: { roleCode: string; roleName: string }): Promise<RoleItem> {
    const response = await apiClient.put(`/roles/${id}`, payload)
    notifyChanges()
    return unwrapApiData<RoleItem>(response)
  },
  async deleteRole(id: string): Promise<void> {
    await apiClient.delete(`/roles/${id}`)
    notifyChanges()
  },
  async createRole(payload: { roleCode: string; roleName: string }): Promise<RoleItem> {
    const response = await apiClient.post('/roles', payload)
    const role = unwrapApiData<RoleItem>(response)
    notifyChanges()
    return role
  },

  async assignRolePermissions(roleId: string, permissionIds: string[], expectedVersion: number): Promise<void> {
    await apiClient.post(`/roles/${roleId}/permissions`, { permissionIds, expectedVersion })
    notifyChanges()
  },
  async getUserPermissions(userId: string, thesisRoundId?: string): Promise<UserPermissionSnapshot> {
    return unwrapApiData<UserPermissionSnapshot>(await apiClient.get(`/rbac/users/${userId}/permissions`, { params: { thesisRoundId } }))
  },
  async saveUserPermissions(userId: string, permissionIds: string[], expectedVersion: number, thesisRoundId?: string): Promise<UserPermissionSnapshot> {
    const result = unwrapApiData<UserPermissionSnapshot>(await apiClient.put(`/rbac/users/${userId}/permissions`, { permissionIds, expectedVersion, thesisRoundId: thesisRoundId || null }))
    notifyChanges()
    return result
  },
  async getPermissions(): Promise<PermissionItem[]> {
    const response = await apiClient.get('/permissions')
    return toArray<PermissionItem>(unwrapApiData(response))
  },

  async getPermissionsPage(params: PageRequest = {}): Promise<PageResponse<PermissionItem>> {
    const response = await apiClient.get('/permissions', { params })
    return toPage<PermissionItem>(response)
  },

  async getMyMenus(roundId?: string): Promise<MenuItemData[]> {
    const response = await apiClient.get('/menus/my-menus', {
      params: roundId ? { roundId } : undefined,
    })
    return toArray<MenuItemData>(unwrapApiData(response))
  },

  async getMenus(): Promise<MenuItemData[]> {
    const response = await apiClient.get('/menus/master')
    return toArray<MenuItemData>(unwrapApiData(response))
  },

  async getMenusPage(params: PageRequest = {}): Promise<PageResponse<MenuItemData>> {
    const response = await apiClient.get('/menus/master-page', { params })
    return toPage<MenuItemData>(response)
  },

  async createMenu(payload: {
    parentId?: string | null
    code: string
    label: string
    icon?: string
    path: string
    permissionCode?: string | null
    sortOrder?: number
    active?: boolean
  }): Promise<MenuItemData> {
    const response = await apiClient.post('/menus', payload)
    const menu = unwrapApiData<MenuItemData>(response)
    notifyChanges()
    return menu
  },

  async updateMenu(
    id: string,
    payload: {
      parentId?: string | null
      label?: string
      icon?: string
      path?: string
      permissionCode?: string | null
      sortOrder?: number
      active?: boolean
    }
  ): Promise<void> {
    await apiClient.put(`/menus/${id}`, payload)
    notifyChanges()
  },

  async deleteMenu(id: string): Promise<void> {
    await apiClient.delete(`/menus/${id}`)
    notifyChanges()
  },
}

