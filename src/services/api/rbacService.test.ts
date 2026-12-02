import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { rbacService, subscribeRbacChanges } from './rbacService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

describe('rbacService', () => {
  describe('subscribeRbacChanges', () => {
    it('gọi listener khi có thay đổi và hủy đăng ký đúng cách', async () => {
      const listener = vi.fn()
      const unsubscribe = subscribeRbacChanges(listener)
      vi.mocked(apiClient.post).mockResolvedValue({ data: { id: '1', userId: 'u1', roleId: 'r1' } })
      await rbacService.addMember('u1', 'r1')
      expect(listener).toHaveBeenCalledTimes(1)
      unsubscribe()
      await rbacService.addMember('u1', 'r1')
      expect(listener).toHaveBeenCalledTimes(1)
    })
  })

  describe('unwrap kết quả API', () => {
    it('getSetup unwrap trường data', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: { users: [], roles: [], permissions: [], menus: [], memberships: [], rounds: [], ownPermissions: [] } })
      const result = await rbacService.getSetup()
      expect(result.users).toEqual([])
    })

    it('getUsers trả về mảng rỗng khi data không phải mảng', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: null })
      const result = await rbacService.getUsers()
      expect(result).toEqual([])
    })

    it('getUsers trả về mảng khi data hợp lệ', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: [{ id: '1' }] })
      const result = await rbacService.getUsers()
      expect(result).toEqual([{ id: '1' }])
    })
  })

  describe('phân trang (toPage)', () => {
    it('bọc mảng thuần thành PageResponse khi backend trả mảng', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: [{ id: '1' }, { id: '2' }] })
      const page = await rbacService.getUsersPage({ page: 1 })
      expect(page).toEqual({ content: [{ id: '1' }, { id: '2' }], totalElements: 2, page: 1, size: 2, totalPages: 1, first: true, last: true })
    })

    it('giữ nguyên PageResponse khi backend đã trả cấu trúc phân trang', async () => {
      const paged = { content: [], totalElements: 0, page: 1, size: 20, totalPages: 0, first: true, last: true }
      vi.mocked(apiClient.get).mockResolvedValue({ data: paged })
      const page = await rbacService.getRolesPage()
      expect(page).toEqual(paged)
    })
  })

  describe('CRUD người dùng', () => {
    it('createUser gọi POST /users và phát sự kiện thay đổi', async () => {
      const listener = vi.fn()
      const unsubscribe = subscribeRbacChanges(listener)
      vi.mocked(apiClient.post).mockResolvedValue({ data: { id: '1', username: 'sv1' } })
      const user = await rbacService.createUser({ username: 'sv1', fullName: 'A', email: 'a@b.com', userType: 'STUDENT' })
      expect(apiClient.post).toHaveBeenCalledWith('/users', expect.objectContaining({ username: 'sv1' }))
      expect(user.id).toBe('1')
      expect(listener).toHaveBeenCalled()
      unsubscribe()
    })

    it('updateUser gọi PUT theo id', async () => {
      vi.mocked(apiClient.put).mockResolvedValue({ data: { id: '1' } })
      await rbacService.updateUser('1', { fullName: 'A', email: 'a@b.com', status: 'ACTIVE', userType: 'STUDENT' })
      expect(apiClient.put).toHaveBeenCalledWith('/users/1', expect.objectContaining({ fullName: 'A' }))
    })

    it('assignRoleToUser và removeRoleFromUser gọi đúng endpoint', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({})
      vi.mocked(apiClient.delete).mockResolvedValue({})
      await rbacService.assignRoleToUser('u1', 'r1', 'round1')
      expect(apiClient.post).toHaveBeenCalledWith('/users/u1/roles', { roleId: 'r1', thesisRoundId: 'round1' })
      await rbacService.removeRoleFromUser('u1', 'r1')
      expect(apiClient.delete).toHaveBeenCalledWith('/users/u1/roles/r1')
    })
  })

  describe('import người dùng từ file', () => {
    it('importUsers gửi FormData và không phát sự kiện khi dryRun=true', async () => {
      const listener = vi.fn()
      const unsubscribe = subscribeRbacChanges(listener)
      vi.mocked(apiClient.post).mockResolvedValue({ data: { total: 1, valid: 1, invalid: 0, created: 0, failed: 0, dryRun: true, rows: [] } })
      const file = new File(['a,b'], 'users.csv', { type: 'text/csv' })
      const result = await rbacService.importUsers(file, true)
      expect(result.dryRun).toBe(true)
      expect(listener).not.toHaveBeenCalled()
      unsubscribe()
    })

    it('importUsers phát sự kiện thay đổi khi dryRun=false và có bản ghi được tạo', async () => {
      const listener = vi.fn()
      const unsubscribe = subscribeRbacChanges(listener)
      vi.mocked(apiClient.post).mockResolvedValue({ data: { total: 1, valid: 1, invalid: 0, created: 1, failed: 0, dryRun: false, rows: [] } })
      const file = new File(['a,b'], 'users.csv', { type: 'text/csv' })
      await rbacService.importUsers(file, false)
      expect(listener).toHaveBeenCalled()
      unsubscribe()
    })
  })

  describe('vai trò và quyền', () => {
    it('createRole, updateRole, deleteRole gọi đúng endpoint và phát sự kiện', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({ data: { id: '1' } })
      vi.mocked(apiClient.put).mockResolvedValue({ data: { id: '1' } })
      vi.mocked(apiClient.delete).mockResolvedValue({})
      await rbacService.createRole({ roleCode: 'SV', roleName: 'Sinh viên' })
      expect(apiClient.post).toHaveBeenCalledWith('/roles', { roleCode: 'SV', roleName: 'Sinh viên' })
      await rbacService.updateRole('1', { roleCode: 'SV', roleName: 'Sinh viên 2' })
      expect(apiClient.put).toHaveBeenCalledWith('/roles/1', { roleCode: 'SV', roleName: 'Sinh viên 2' })
      await rbacService.deleteRole('1')
      expect(apiClient.delete).toHaveBeenCalledWith('/roles/1')
    })

    it('assignRolePermissions gửi đúng payload', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({})
      await rbacService.assignRolePermissions('r1', ['p1', 'p2'], 3)
      expect(apiClient.post).toHaveBeenCalledWith('/roles/r1/permissions', { permissionIds: ['p1', 'p2'], expectedVersion: 3 })
    })

    it('getUserPermissions và saveUserPermissions hoạt động đúng', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: { version: 1, inheritedCodes: [], effectiveCodes: [], deniedPermissionIds: [], globalDeniedPermissionIds: [], protectedAdmin: false } })
      const snapshot = await rbacService.getUserPermissions('u1', 'round1')
      expect(snapshot.version).toBe(1)
      vi.mocked(apiClient.put).mockResolvedValue({ data: { ...snapshot, version: 2 } })
      const saved = await rbacService.saveUserPermissions('u1', ['p1'], 1)
      expect(saved.version).toBe(2)
      expect(apiClient.put).toHaveBeenCalledWith('/rbac/users/u1/permissions', { permissionIds: ['p1'], expectedVersion: 1, thesisRoundId: null })
    })
  })

  describe('menu', () => {
    it('getMyMenus gửi roundId khi có', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
      await rbacService.getMyMenus('round1')
      expect(apiClient.get).toHaveBeenCalledWith('/menus/my-menus', { params: { roundId: 'round1' } })
    })

    it('getMyMenus không gửi params khi không có roundId', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
      await rbacService.getMyMenus()
      expect(apiClient.get).toHaveBeenCalledWith('/menus/my-menus', { params: undefined })
    })

    it('createMenu, updateMenu, deleteMenu, updateMenuConfiguration hoạt động và phát sự kiện', async () => {
      const listener = vi.fn()
      const unsubscribe = subscribeRbacChanges(listener)
      vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'm1' } })
      vi.mocked(apiClient.put).mockResolvedValue({})
      vi.mocked(apiClient.delete).mockResolvedValue({})
      await rbacService.createMenu({ code: 'm1', label: 'Menu 1', path: '/m1' })
      await rbacService.updateMenu('m1', { label: 'Menu 1 updated' })
      await rbacService.deleteMenu('m1')
      await rbacService.updateMenuConfiguration('m1', { active: true })
      expect(listener).toHaveBeenCalledTimes(4)
      unsubscribe()
    })
  })

  describe('downloadUserImportTemplate', () => {
    it('tạo link tải file và thu hồi object URL', async () => {
      vi.mocked(apiClient.get).mockResolvedValue(new Blob(['x']))
      const createObjectURL = vi.fn().mockReturnValue('blob://x')
      const revokeObjectURL = vi.fn()
      vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      vi.useFakeTimers()
      await rbacService.downloadUserImportTemplate()
      expect(createObjectURL).toHaveBeenCalled()
      expect(clickSpy).toHaveBeenCalled()
      vi.advanceTimersByTime(1000)
      expect(revokeObjectURL).toHaveBeenCalledWith('blob://x')
      vi.useRealTimers()
      clickSpy.mockRestore()
      vi.unstubAllGlobals()
    })
  })
})
