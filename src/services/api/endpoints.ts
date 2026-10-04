/**
 * Centralized API Endpoints Dictionary
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/auth/refresh-token',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id: string | number) => `/users/${id}`,
  },
  THESIS: {
    BASE: '/thesis',
    BY_ID: (id: string | number) => `/thesis/${id}`,
  },
  COUNCILS: {
    BASE: '/councils',
    BY_ID: (id: string | number) => `/councils/${id}`,
  },
  DEPARTMENTS: {
    BASE: '/departments',
  },
} as const
