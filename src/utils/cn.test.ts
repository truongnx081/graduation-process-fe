import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn util', () => {
  it('nối các class hợp lệ', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('bỏ qua giá trị falsy', () => {
    expect(cn('a', false, undefined, null, 'b')).toBe('a b')
  })

  it('gộp các class tailwind trùng lặp, giữ class sau cùng', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4')
  })
})
