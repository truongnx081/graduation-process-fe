import { describe, expect, it } from 'vitest'
import type { MenuItemData } from '@/services/api/rbacService'
import { convertApiMenusToMasterTree, convertMasterTreeToNavItems, filterMenusByPermissions, getMenuIcon, type MasterMenuItem } from './menuConfig'

function menu(overrides: Partial<MenuItemData>): MenuItemData {
  return { id: 'm1', code: 'm1', label: 'Menu 1', path: '/m1', sortOrder: 1, active: true, ...overrides }
}

describe('getMenuIcon', () => {
  it('trả về icon mặc định khi không truyền tên icon', () => {
    expect(getMenuIcon(undefined)).toBeTruthy()
  })
  it('trả về icon mặc định khi tên icon không tồn tại trong map', () => {
    expect(getMenuIcon('KhongTonTai')).toBeTruthy()
  })
  it('trả về đúng icon khi tên hợp lệ', () => {
    expect(getMenuIcon('DashboardOutlined')).toBeTruthy()
  })
})

describe('convertApiMenusToMasterTree', () => {
  it('lọc bỏ menu không active và sắp xếp theo sortOrder', () => {
    const result = convertApiMenusToMasterTree([
      menu({ code: 'b', sortOrder: 2 }),
      menu({ code: 'a', sortOrder: 1 }),
      menu({ code: 'c', active: false }),
    ])
    expect(result.map(r => r.key)).toEqual(['a', 'b'])
  })

  it('dùng path làm key khi menu không có code', () => {
    const result = convertApiMenusToMasterTree([menu({ code: '', path: '/no-code' })])
    expect(result[0].key).toBe('no-code')
  })

  it('đệ quy chuyển đổi menu con, loại bỏ children rỗng', () => {
    const result = convertApiMenusToMasterTree([
      menu({ code: 'parent', children: [menu({ code: 'child', sortOrder: 1 })] }),
    ])
    expect(result[0].children).toHaveLength(1)
    expect(result[0].children?.[0].key).toBe('child')
  })

  it('children là undefined khi menu không có con hợp lệ', () => {
    const result = convertApiMenusToMasterTree([menu({ code: 'parent', children: [menu({ code: 'child', active: false })] })])
    expect(result[0].children).toBeUndefined()
  })
})

describe('filterMenusByPermissions', () => {
  const tree: MasterMenuItem[] = [
    { key: 'public', label: 'Công khai' },
    { key: 'restricted', label: 'Hạn chế', permissionCode: 'VIEW_X' },
    { key: 'parent', label: 'Cha', children: [{ key: 'child', label: 'Con', permissionCode: 'VIEW_Y' }] },
  ]

  it('giữ menu không yêu cầu permission', () => {
    const result = filterMenusByPermissions(tree, [])
    expect(result.map(r => r?.key)).toEqual(['public'])
  })

  it('giữ menu có permission khớp', () => {
    const result = filterMenusByPermissions(tree, ['VIEW_X'])
    expect(result.map(r => r?.key)).toEqual(['public', 'restricted'])
  })

  it('ẩn menu cha khi không còn menu con nào khớp quyền', () => {
    const result = filterMenusByPermissions(tree, [])
    expect(result.find(r => r?.key === 'parent')).toBeUndefined()
  })

  it('giữ menu cha khi có ít nhất 1 menu con khớp quyền', () => {
    const result = filterMenusByPermissions(tree, ['VIEW_Y'])
    expect(result.find(r => r?.key === 'parent')).toBeTruthy()
  })

  it('trả về mảng rỗng khi không truyền tham số', () => {
    expect(filterMenusByPermissions()).toEqual([])
  })
})

describe('convertMasterTreeToNavItems', () => {
  it('dùng path làm "to" khi có path', () => {
    const result = convertMasterTreeToNavItems([{ key: 'a', label: 'A', path: '/a' }])
    expect(result[0].to).toBe('/a')
  })

  it('thêm dấu / vào key khi không có path', () => {
    const result = convertMasterTreeToNavItems([{ key: 'a', label: 'A' }])
    expect(result[0].to).toBe('/a')
  })

  it('giữ nguyên key đã có / làm "to"', () => {
    const result = convertMasterTreeToNavItems([{ key: '/already', label: 'A' }])
    expect(result[0].to).toBe('/already')
  })

  it('đệ quy chuyển children', () => {
    const result = convertMasterTreeToNavItems([{ key: 'parent', label: 'Cha', children: [{ key: 'child', label: 'Con' }] }])
    expect(result[0].children?.[0].key).toBe('child')
  })
})
