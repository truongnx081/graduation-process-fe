import { apiClient } from '@/services/api/apiClient'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { STORAGE_KEYS } from '@/config/constants'
import { storage } from '@/utils/storage'
import type { ApiResponse } from '@/types/api'
import type { LoginRequest, LoginResponse, User } from '../types'

/**
 * Authentication Service connecting directly to Spring Boot Backend API
 * Uses BE JWT authentication: POST /api/auth/login
 */
export const authService = {
  async registerStudent(payload: { username: string; email: string; fullName: string; password: string }): Promise<ApiResponse<User>> {
    return apiClient.post<unknown, ApiResponse<User>>(API_ENDPOINTS.AUTH.REGISTER, { ...payload, userType: 'STUDENT' })
  },
  /**
   * Login with username/studentId/lecturerId and password
   * Sends credentials to Backend API and saves received JWT accessToken & User info
   */
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    const rawUsername = (credentials.username || credentials.identifier || '').trim()

    const response = await apiClient.post<unknown, ApiResponse<LoginResponse>>(
      API_ENDPOINTS.AUTH.LOGIN,
      {
        username: rawUsername,
        password: credentials.password,
      },
    )

    if (response?.data?.accessToken) {
      storage.set(STORAGE_KEYS.ACCESS_TOKEN, response.data.accessToken)
      if (response.data.user) {
        storage.set(STORAGE_KEYS.USER_INFO, response.data.user)
      }
    }

    return response
  },

  /**
   * Get current authenticated user details from Backend
   */
  async getCurrentUser(): Promise<ApiResponse<User>> {
    return apiClient.get<unknown, ApiResponse<User>>(API_ENDPOINTS.AUTH.ME)
  },

  /**
   * Logout user and clear tokens from storage
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT)
    } catch {
      // Ignore if backend logout endpoint is stateless
    } finally {
      storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.remove(STORAGE_KEYS.USER_INFO)
    }
  },
}
