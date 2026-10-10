import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { ENV } from '@/config/env'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'
import type { ApiError, ApiResponse } from '@/types/api'

/**
 * Custom Axios Instance
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: ENV.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Request Interceptor - Auto attach Bearer token
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN)
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
      const user = storage.get<{ currentRoundId?: string }>(STORAGE_KEYS.USER_INFO)
      if (user?.currentRoundId) config.headers['X-Thesis-Round-Id'] = user.currentRoundId
    }
    return config
  },
  (error: unknown) => {
    return Promise.reject(error)
  },
)

/**
 * Response Interceptor - Standardize responses and handle errors
 */
apiClient.interceptors.response.use(
  (response) => {
    // Return backend ApiResponseWrapper structure
    return response.data
  },
  (error: AxiosError<ApiResponse<unknown>>) => {
    const status = error.response?.status
    const errorData = error.response?.data

    // Standardized ApiError structure
    const customError: ApiError = {
      status,
      code: errorData?.code || 'UNKNOWN_ERROR',
      message: errorData?.message || error.message || 'Đã xảy ra lỗi không xác định. Vui lòng thử lại!',
    }

    if (status === 403 && !error.config?.url?.includes('/auth/me')) window.dispatchEvent(new Event('auth-permissions-refresh'))

    // Auto logout / clear session on 401 Unauthorized
    if (status === 401) {
      storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.remove(STORAGE_KEYS.USER_INFO)
      
      // Optional: If running in browser and not on login page, redirect
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }

    return Promise.reject(customError)
  },
)
