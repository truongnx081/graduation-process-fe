import { describe, expect, it } from 'vitest'
import { getButtonActionIcon } from './actions'

describe('getButtonActionIcon', () => {
  it('trả về phần tử React cho mỗi action hợp lệ', () => {
    const icon = getButtonActionIcon('delete')
    expect(icon).toBeTruthy()
    expect(icon.props['aria-hidden']).toBe(true)
  })

  it('mỗi action khác nhau trả về icon khác nhau', () => {
    const add = getButtonActionIcon('add')
    const save = getButtonActionIcon('save')
    expect(add.type).not.toBe(save.type)
  })
})
