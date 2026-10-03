/**
 * Application Constants
 */

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'app_access_token',
  REFRESH_TOKEN: 'app_refresh_token',
  USER_INFO: 'app_user_info',
  THEME: 'app_theme',
} as const

export const ROUTE_PATHS = {
  HOME: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  DASHBOARD: '/dashboard',
  THESIS: '/thesis',
  COUNCIL: '/council',
  PROFILE: '/profile',
} as const
