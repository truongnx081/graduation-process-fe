import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { Button } from './Button'

describe('Button', () => {
  it('render và gọi onClick khi được phép (không yêu cầu permission)', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    renderWithProviders(<Button onClick={onClick}>Lưu</Button>)
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('bị vô hiệu hóa khi thiếu permission và có title cảnh báo', () => {
    renderWithProviders(<Button permission="USER_DELETE">Xóa</Button>, { permissions: [] })
    const button = screen.getByRole('button', { name: 'Xóa' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('title', 'Bạn không có quyền thực hiện thao tác này')
  })

  it('cho phép thao tác khi có đúng permission', () => {
    renderWithProviders(<Button permission="USER_DELETE">Xóa</Button>, { permissions: ['USER_DELETE'] })
    expect(screen.getByRole('button', { name: 'Xóa' })).toBeEnabled()
  })

  it('hiển thị icon theo action được cấu hình', () => {
    renderWithProviders(<Button action="delete">Xóa</Button>)
    const button = screen.getByRole('button', { name: /Xóa/ })
    expect(button.querySelector('.anticon-delete')).toBeTruthy()
  })

  it('isLoading hiển thị trạng thái loading', () => {
    renderWithProviders(<Button isLoading>Đang lưu</Button>)
    expect(screen.getByRole('button').className).toMatch(/loading/)
  })
})
