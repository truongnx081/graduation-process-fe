export interface User {
  id: number | string
  username: string
  email: string
  fullName: string
  role?: string
  roles?: string[]
  permissions?: string[]
  userType?: 'STUDENT' | 'LECTURER' | 'STAFF' | 'ADMIN' | string
  currentRoundId?: string
  departmentName?: string
  avatarUrl?: string
}

export interface LoginRequest {
  username?: string
  identifier?: string
  password?: string
  remember?: boolean
}

export interface LoginResponse {
  accessToken: string
  tokenType?: string
  user?: User
}
