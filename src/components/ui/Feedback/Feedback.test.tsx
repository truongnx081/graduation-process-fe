import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { AccessDenied, Alert, EmptyState, ErrorState, LoadingState } from './Feedback'

describe('Feedback components', () => {
  it('Alert hiển thị tiêu đề và icon', () => {
    renderWithProviders(<Alert type="success" title="Thành công" />)
    expect(screen.getByText('Thành công')).toBeInTheDocument()
  })

  it('EmptyState hiển thị thông báo mặc định chưa có dữ liệu', () => {
    renderWithProviders(<EmptyState />)
    expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument()
  })

  it('ErrorState hiển thị message lỗi và gọi onRetry khi bấm Thử lại', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    renderWithProviders(<ErrorState message="Không tải được dữ liệu" onRetry={onRetry} />)
    expect(screen.getByText('Không tải được dữ liệu')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('ErrorState không hiển thị nút khi không có onRetry', () => {
    renderWithProviders(<ErrorState message="Lỗi" />)
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument()
  })

  it('AccessDenied hiển thị message mặc định', () => {
    renderWithProviders(<AccessDenied />)
    expect(screen.getByText('Bạn chưa được cấp quyền truy cập màn hình này.')).toBeInTheDocument()
  })

  it('AccessDenied hiển thị message tùy chỉnh', () => {
    renderWithProviders(<AccessDenied message="Không đủ quyền xem báo cáo" />)
    expect(screen.getByText('Không đủ quyền xem báo cáo')).toBeInTheDocument()
  })

  it('LoadingState hiển thị label mặc định với role status', () => {
    renderWithProviders(<LoadingState />)
    expect(screen.getByRole('status', { name: 'Đang tải dữ liệu…' })).toBeInTheDocument()
  })
})
