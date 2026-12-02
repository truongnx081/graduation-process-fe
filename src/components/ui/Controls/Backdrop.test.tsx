import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { Backdrop } from './Backdrop'

describe('Backdrop', () => {
  it('render nút với nhãn đóng bảng điều hướng và gọi onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Backdrop onClick={onClick} />)
    const button = screen.getByRole('button', { name: 'Đóng bảng điều hướng' })
    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
