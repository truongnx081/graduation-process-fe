import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { outsideCalendarDay, validateCalendarTime } from './calendarDateRange'

describe('validateCalendarTime', () => {
  it('resolve khi value trống', async () => {
    await expect(validateCalendarTime(undefined)).resolves.toBeUndefined()
  })

  it('reject khi chưa thiết lập startsOn/endsOn', async () => {
    await expect(validateCalendarTime(dayjs('2024-05-01'))).rejects.toThrow('Cần thiết lập thời gian học kỳ trước')
  })

  it('reject khi ngày nằm ngoài khoảng học kỳ', async () => {
    await expect(validateCalendarTime(dayjs('2024-01-01'), '2024-09-01', '2025-08-31')).rejects.toThrow(/Thời gian phải nằm trong học kỳ/)
  })

  it('resolve khi ngày nằm trong khoảng học kỳ', async () => {
    await expect(validateCalendarTime(dayjs('2024-10-01'), '2024-09-01', '2025-08-31')).resolves.toBeUndefined()
  })
})

describe('outsideCalendarDay', () => {
  it('trả về true khi thiếu startsOn hoặc endsOn', () => {
    expect(outsideCalendarDay(dayjs('2024-10-01'))).toBe(true)
  })

  it('trả về true khi ngày trước startsOn', () => {
    expect(outsideCalendarDay(dayjs('2024-01-01'), '2024-09-01', '2025-08-31')).toBe(true)
  })

  it('trả về true khi ngày sau endsOn', () => {
    expect(outsideCalendarDay(dayjs('2026-01-01'), '2024-09-01', '2025-08-31')).toBe(true)
  })

  it('trả về false khi ngày nằm trong khoảng', () => {
    expect(outsideCalendarDay(dayjs('2024-10-01'), '2024-09-01', '2025-08-31')).toBe(false)
  })
})
