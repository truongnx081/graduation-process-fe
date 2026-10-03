import { apiClient } from './apiClient'
import type { ApiResponse, PaginatedData, PaginationParams } from '@/types/api'

/**
 * Base Service class providing standardized CRUD operations
 * T: Entity Model type
 * C: Create DTO type (defaults to Partial<T>)
 * U: Update DTO type (defaults to Partial<T>)
 */
export class BaseService<T, C = Partial<T>, U = Partial<T>> {
  protected readonly basePath: string

  constructor(basePath: string) {
    this.basePath = basePath
  }

  /**
   * Get paginated list of entities
   */
  async getPaginated(params?: PaginationParams): Promise<ApiResponse<PaginatedData<T>>> {
    return apiClient.get<unknown, ApiResponse<PaginatedData<T>>>(this.basePath, {
      params,
    })
  }

  /**
   * Get all entities (non-paginated)
   */
  async getAll(params?: Record<string, unknown>): Promise<ApiResponse<T[]>> {
    return apiClient.get<unknown, ApiResponse<T[]>>(this.basePath, { params })
  }

  /**
   * Get single entity by ID
   */
  async getById(id: string | number): Promise<ApiResponse<T>> {
    return apiClient.get<unknown, ApiResponse<T>>(`${this.basePath}/${id}`)
  }

  /**
   * Create new entity
   */
  async create(data: C): Promise<ApiResponse<T>> {
    return apiClient.post<unknown, ApiResponse<T>>(this.basePath, data)
  }

  /**
   * Update existing entity by ID
   */
  async update(id: string | number, data: U): Promise<ApiResponse<T>> {
    return apiClient.put<unknown, ApiResponse<T>>(`${this.basePath}/${id}`, data)
  }

  /**
   * Partially update entity (PATCH)
   */
  async patch(id: string | number, data: Partial<U>): Promise<ApiResponse<T>> {
    return apiClient.patch<unknown, ApiResponse<T>>(`${this.basePath}/${id}`, data)
  }

  /**
   * Delete entity by ID
   */
  async delete(id: string | number): Promise<ApiResponse<void>> {
    return apiClient.delete<unknown, ApiResponse<void>>(`${this.basePath}/${id}`)
  }
}
