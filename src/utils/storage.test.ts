import { afterEach, describe, expect, it, vi } from 'vitest'
import { storage } from './storage'

describe('storage util', () => {
  afterEach(() => localStorage.clear())

  it('lưu và lấy lại giá trị dạng object', () => {
    storage.set('key', { a: 1 })
    expect(storage.get('key')).toEqual({ a: 1 })
  })

  it('trả về giá trị mặc định khi key không tồn tại', () => {
    expect(storage.get('missing', 'default')).toBe('default')
  })

  it('trả về null khi không có giá trị mặc định và key không tồn tại', () => {
    expect(storage.get('missing')).toBeNull()
  })

  it('trả về giá trị mặc định khi dữ liệu lưu bị lỗi JSON', () => {
    localStorage.setItem('broken', '{not-json')
    expect(storage.get('broken', 'fallback')).toBe('fallback')
  })

  it('xóa một key khỏi localStorage', () => {
    storage.set('toRemove', 1)
    storage.remove('toRemove')
    expect(storage.get('toRemove')).toBeNull()
  })

  it('xóa toàn bộ localStorage', () => {
    storage.set('a', 1)
    storage.set('b', 2)
    storage.clear()
    expect(storage.get('a')).toBeNull()
    expect(storage.get('b')).toBeNull()
  })

  it('không ném lỗi khi setItem thất bại (ví dụ quota đầy)', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => storage.set('x', 1)).not.toThrow()
    expect(errSpy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('không ném lỗi khi removeItem thất bại', () => {
    const spy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('fail')
    })
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => storage.remove('x')).not.toThrow()
    expect(errSpy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('không ném lỗi khi clear thất bại', () => {
    const spy = vi.spyOn(Storage.prototype, 'clear').mockImplementation(() => {
      throw new Error('fail')
    })
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => storage.clear()).not.toThrow()
    expect(errSpy).toHaveBeenCalled()
    spy.mockRestore()
  })
})
