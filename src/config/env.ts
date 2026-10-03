/**
 * Centralized and type-safe environment configuration
 */
export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Hệ Thống Quản Lý Đồ Án Tốt Nghiệp',
  API_TIMEOUT: Number(import.meta.env.VITE_API_TIMEOUT) || 30000,
  IS_DEV: import.meta.env.DEV,
  IS_PROD: import.meta.env.PROD,
} as const
