import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { DeadlineIndicator } from './index'

const NOW = new Date('2024-06-15T00:00:00Z').getTime()

describe('DeadlineIndicator', () => {
  it('hiển thị "Chưa có hạn xử lý" khi không có value', () => {
    renderWithProviders(<DeadlineIndicator value={null} now={NOW} />)
    expect(screen.getByText('Chưa có hạn xử lý')).toBeInTheDocument()
  })

  it('hiển thị "Chưa có hạn xử lý" khi value không hợp lệ', () => {
    renderWithProviders(<DeadlineIndicator value="not-a-date" now={NOW} />)
    expect(screen.getByText('Chưa có hạn xử lý')).toBeInTheDocument()
  })

  it('hiển thị "Quá hạn" khi hạn đã qua và chưa hoàn thành', () => {
    renderWithProviders(<DeadlineIndicator value="2024-06-01T00:00:00Z" now={NOW} />)
    expect(screen.getByText(/Quá hạn/)).toBeInTheDocument()
  })

  it('hiển thị "Sắp đến hạn" khi còn dưới 2 ngày', () => {
    renderWithProviders(<DeadlineIndicator value="2024-06-16T00:00:00Z" now={NOW} />)
    expect(screen.getByText(/Sắp đến hạn/)).toBeInTheDocument()
  })

  it('hiển thị "Hạn xử lý" khi còn nhiều thời gian', () => {
    renderWithProviders(<DeadlineIndicator value="2024-12-01T00:00:00Z" now={NOW} />)
    expect(screen.getByText(/^Hạn xử lý/)).toBeInTheDocument()
  })

  it('hiển thị "Hạn xử lý" (không phải Quá hạn) khi đã completed dù hạn đã qua', () => {
    renderWithProviders(<DeadlineIndicator value="2024-06-01T00:00:00Z" completed now={NOW} />)
    expect(screen.getByText(/^Hạn xử lý/)).toBeInTheDocument()
  })
})
