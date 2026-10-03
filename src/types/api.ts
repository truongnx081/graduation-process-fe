/**
 * Standard API Response Wrapper matching Spring Boot Backend `ApiResponseWrapper<T>`
 */
export interface ApiResponse<T = unknown> {
  status?: 'SUCCESS' | 'FAILURE' | string
  code: string
  message: string
  data: T
}

/**
 * Standard Paginated Response matching Spring Boot Page<T>
 */
export interface PaginatedData<T> {
  content: T[]
  pageNumber: number
  pageSize: number
  totalElements: number
  totalPages: number
  last: boolean
  first: boolean
}

/**
 * Common pagination query parameters
 */
export interface PaginationParams {
  page?: number
  size?: number
  sort?: string
  search?: string
}

/**
 * Standard API Error format
 */
export interface ApiError {
  code?: string
  message: string
  status?: number
  errors?: Record<string, string[]>
}
