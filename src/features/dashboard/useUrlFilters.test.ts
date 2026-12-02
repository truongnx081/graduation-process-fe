import { renderHook, act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useUrlFilters } from './useUrlFilters'

describe('useUrlFilters', () => {
  it('đọc giá trị ban đầu từ query string', () => {
    window.history.pushState({}, '', '/dashboard?stage=review')
    const { result } = renderHook(() => useUrlFilters(['stage', 'risk'] as const))
    expect(result.current[0]).toEqual({ stage: 'review', risk: '' })
  })

  it('cập nhật query string khi set giá trị mới', () => {
    window.history.pushState({}, '', '/dashboard')
    const { result } = renderHook(() => useUrlFilters(['stage'] as const))
    act(() => result.current[1]({ stage: 'done' }))
    expect(result.current[0]).toEqual({ stage: 'done' })
    expect(window.location.search).toBe('?stage=done')
  })

  it('xóa param khỏi URL khi set giá trị rỗng', () => {
    window.history.pushState({}, '', '/dashboard?stage=done')
    const { result } = renderHook(() => useUrlFilters(['stage'] as const))
    act(() => result.current[1]({ stage: '' }))
    expect(window.location.search).toBe('')
  })
})
