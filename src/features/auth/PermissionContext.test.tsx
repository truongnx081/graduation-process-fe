import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PermissionContext, usePermissions } from './PermissionContext'

describe('usePermissions', () => {
  it('trả về true khi permission có trong danh sách', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: ({ children }) => <PermissionContext.Provider value={['USER_VIEW', 'USER_EDIT']}>{children}</PermissionContext.Provider>,
    })
    expect(result.current('USER_VIEW')).toBe(true)
  })

  it('trả về false khi permission không có trong danh sách', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: ({ children }) => <PermissionContext.Provider value={['USER_VIEW']}>{children}</PermissionContext.Provider>,
    })
    expect(result.current('USER_DELETE')).toBe(false)
  })

  it('mặc định danh sách rỗng khi không có Provider', () => {
    const { result } = renderHook(() => usePermissions())
    expect(result.current('ANY')).toBe(false)
  })
})
