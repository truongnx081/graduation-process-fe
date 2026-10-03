/**
 * Common entities and domain shared types
 */

export interface BaseEntity {
  id: string | number
  createdAt?: string
  updatedAt?: string
  createdBy?: string
  updatedBy?: string
}

export interface SelectOption<T = string | number> {
  label: string
  value: T
  disabled?: boolean
}

export type StatusType = 'idle' | 'loading' | 'success' | 'error'
