import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, truncate } from './format'

describe('format utils', () => {
  describe('formatDate', () => {
    it('trả về chuỗi rỗng khi không có ngày', () => {
      expect(formatDate(undefined)).toBe('')
    })

    it('định dạng ngày theo locale vi-VN mặc định', () => {
      expect(formatDate('2024-03-05T00:00:00Z')).toMatch(/05\/03\/2024|04\/03\/2024/)
    })

    it('chấp nhận đối tượng Date', () => {
      const d = new Date(2024, 0, 15)
      expect(formatDate(d)).toContain('2024')
    })
  })

  describe('formatDateTime', () => {
    it('trả về chuỗi rỗng khi không có ngày', () => {
      expect(formatDateTime(undefined)).toBe('')
    })

    it('định dạng có giờ và phút', () => {
      const result = formatDateTime('2024-03-05T10:30:00')
      expect(result).toContain('2024')
      expect(result).toMatch(/:/)
    })
  })

  describe('truncate', () => {
    it('giữ nguyên chuỗi ngắn hơn giới hạn', () => {
      expect(truncate('abc', 10)).toBe('abc')
    })

    it('cắt bớt và thêm dấu ba chấm khi vượt giới hạn', () => {
      expect(truncate('abcdefgh', 4)).toBe('abcd...')
    })

    it('xử lý chuỗi rỗng an toàn', () => {
      expect(truncate('', 4)).toBe('')
    })
  })
})
