import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'

// Interceptor callbacks are not exposed directly; axios keeps them on interceptors.<type>.handlers.
const requestInterceptor = apiClient.interceptors.request as unknown as {
  handlers: { fulfilled: (c: unknown) => unknown; rejected: (e: unknown) => unknown }[]
}
const responseInterceptor = apiClient.interceptors.response as unknown as {
  handlers: { fulfilled: (r: unknown) => unknown; rejected: (e: unknown) => unknown }[]
}

describe('apiClient', () => {
  afterEach(() => {
    storage.clear()
    window.history.pushState({}, '', '/')
  })

  describe('request interceptor', () => {
    it('đính kèm Bearer token khi có token trong storage', () => {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, 'abc123')
      const config = requestInterceptor.handlers[0].fulfilled({ headers: {} }) as { headers: Record<string, string> }
      expect(config.headers.Authorization).toBe('Bearer abc123')
    })

    it('không có header Authorization khi không có token', () => {
      const config = requestInterceptor.handlers[0].fulfilled({ headers: {} }) as { headers: Record<string, string> }
      expect(config.headers.Authorization).toBeUndefined()
    })

    it('đính kèm X-Thesis-Round-Id khi user có currentRoundId', () => {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, 'abc123')
      storage.set(STORAGE_KEYS.USER_INFO, { currentRoundId: 'round-1' })
      const config = requestInterceptor.handlers[0].fulfilled({ headers: {} }) as { headers: Record<string, string> }
      expect(config.headers['X-Thesis-Round-Id']).toBe('round-1')
    })

    it('reject trả về lỗi gốc', async () => {
      await expect(requestInterceptor.handlers[0].rejected('boom')).rejects.toBe('boom')
    })
  })

  describe('response interceptor', () => {
    it('trả về response.data khi thành công', () => {
      const result = responseInterceptor.handlers[0].fulfilled({ data: { code: 'OK' } })
      expect(result).toEqual({ code: 'OK' })
    })

    it('chuẩn hóa lỗi với message từ backend', async () => {
      const error = {
        response: { status: 400, data: { code: 'BAD_REQUEST', message: 'Dữ liệu không hợp lệ' } },
        config: { url: '/thesis' },
      }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toEqual({
        status: 400,
        code: 'BAD_REQUEST',
        message: 'Dữ liệu không hợp lệ',
      })
    })

    it('dùng message mặc định khi backend không trả message', async () => {
      const error = { response: undefined, config: { url: '/thesis' }, message: undefined }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toMatchObject({
        code: 'UNKNOWN_ERROR',
        message: 'Đã xảy ra lỗi không xác định. Vui lòng thử lại!',
      })
    })

    it('xóa token và điều hướng về /login khi nhận lỗi 401', async () => {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, 'abc123')
      storage.set(STORAGE_KEYS.USER_INFO, { id: 1 })
      const error = { response: { status: 401, data: {} }, config: { url: '/thesis' } }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toBeTruthy()
      expect(storage.get(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
      expect(storage.get(STORAGE_KEYS.USER_INFO)).toBeNull()
    })

    it('không điều hướng lại khi đã ở trang /login', async () => {
      window.history.pushState({}, '', '/login')
      const error = { response: { status: 401, data: {} }, config: { url: '/thesis' } }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toBeTruthy()
      expect(window.location.pathname).toBe('/login')
    })

    it('phát sự kiện auth-permissions-refresh khi lỗi 403 (không phải /auth/me)', async () => {
      const handler = vi.fn()
      window.addEventListener('auth-permissions-refresh', handler)
      const error = { response: { status: 403, data: {} }, config: { url: '/thesis' } }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toBeTruthy()
      expect(handler).toHaveBeenCalledTimes(1)
      window.removeEventListener('auth-permissions-refresh', handler)
    })

    it('không phát sự kiện auth-permissions-refresh khi lỗi 403 tại /auth/me', async () => {
      const handler = vi.fn()
      window.addEventListener('auth-permissions-refresh', handler)
      const error = { response: { status: 403, data: {} }, config: { url: '/auth/me' } }
      await expect(responseInterceptor.handlers[0].rejected(error)).rejects.toBeTruthy()
      expect(handler).not.toHaveBeenCalled()
      window.removeEventListener('auth-permissions-refresh', handler)
    })
  })
})
