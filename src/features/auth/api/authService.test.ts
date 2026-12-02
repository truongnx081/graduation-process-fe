import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'
import { authService } from './authService'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}))

describe('authService', () => {
  afterEach(() => storage.clear())

  it('registerStudent gửi payload kèm userType STUDENT', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 1 } })
    await authService.registerStudent({ username: 'sv1', email: 'a@b.com', fullName: 'A', password: '123456' })
    expect(apiClient.post).toHaveBeenCalledWith('/auth/register', {
      username: 'sv1', email: 'a@b.com', fullName: 'A', password: '123456', userType: 'STUDENT',
    })
  })

  describe('login', () => {
    it('đăng nhập thành công lưu accessToken và user vào storage', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({
        data: { accessToken: 'token-1', user: { id: 1, username: 'sv1', fullName: 'SV 1' } },
      })
      const res = await authService.login({ username: 'sv1', password: '123456' })
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBe('token-1')
      expect(storage.get(STORAGE_KEYS.USER_INFO)).toEqual({ id: 1, username: 'sv1', fullName: 'SV 1' })
      expect(res.data.accessToken).toBe('token-1')
    })

    it('dùng identifier khi không có username', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({ data: { accessToken: 't', user: { id: 1 } } })
      await authService.login({ identifier: ' gv1 ', password: '123456' })
      expect(apiClient.post).toHaveBeenCalledWith('/auth/login', { username: 'gv1', password: '123456' })
    })

    it('không lưu storage khi đăng nhập thất bại (promise reject)', async () => {
      vi.mocked(apiClient.post).mockRejectedValue({ message: 'Sai mật khẩu' })
      await expect(authService.login({ username: 'sv1', password: 'wrong' })).rejects.toEqual({ message: 'Sai mật khẩu' })
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
    })

    it('không lưu user khi response không có accessToken', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({ data: {} })
      await authService.login({ username: 'sv1', password: '123456' })
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
    })
  })

  it('getCurrentUser gọi GET /auth/me', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { id: 1 } })
    await authService.getCurrentUser()
    expect(apiClient.get).toHaveBeenCalledWith('/auth/me')
  })

  describe('logout', () => {
    it('xóa token và user dù API logout thành công', async () => {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, 't')
      storage.set(STORAGE_KEYS.USER_INFO, { id: 1 })
      vi.mocked(apiClient.post).mockResolvedValue({})
      await authService.logout()
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
      expect(storage.get(STORAGE_KEYS.USER_INFO)).toBeNull()
    })

    it('vẫn xóa token khi API logout lỗi', async () => {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, 't')
      vi.mocked(apiClient.post).mockRejectedValue(new Error('network'))
      await authService.logout()
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
    })
  })
})
