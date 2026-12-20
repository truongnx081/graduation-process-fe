import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { authService } from '../../api/authService'
import { LoginPage } from './LoginPage'

vi.mock('../../api/authService', () => ({
  authService: { login: vi.fn(), registerStudent: vi.fn() },
}))

describe('LoginPage', () => {
  afterEach(() => vi.useRealTimers())

  it('báo lỗi khi bỏ trống tên đăng nhập', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)
    await user.click(screen.getByRole('button', { name: /Đăng nhập/ }))
    expect(await screen.findByText('Vui lòng nhập tên đăng nhập.')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('báo lỗi khi bỏ trống mật khẩu', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<LoginPage />)
    await user.type(within(container).getByLabelText(/^Tên đăng nhập/), 'sv001')
    await user.click(screen.getByRole('button', { name: /Đăng nhập/ }))
    expect(await screen.findByText('Vui lòng nhập mật khẩu.')).toBeInTheDocument()
  })

  it('đăng nhập thành công gọi onLoginSuccess với user trả về', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ delay: null })
    vi.mocked(authService.login).mockResolvedValue({
      code: 'OK', message: 'ok', data: { accessToken: 't1', user: { id: 1, username: 'sv001', fullName: 'Nguyễn Văn A', email: 'a@b.com' } },
    })
    const onLoginSuccess = vi.fn()
    const { container } = renderWithProviders(<LoginPage onLoginSuccess={onLoginSuccess} />)
    await user.type(within(container).getByLabelText(/^Tên đăng nhập/), 'sv001')
    await user.type(within(container).getByLabelText(/^Mật khẩu/), '123456')
    await user.click(screen.getByRole('button', { name: /Đăng nhập/ }))

    await waitFor(() => expect(screen.getAllByText(/Đăng nhập thành công/).length).toBeGreaterThan(0))
    expect(authService.login).toHaveBeenCalledWith({ username: 'sv001', identifier: 'sv001', password: '123456', remember: false })

    vi.advanceTimersByTime(700)
    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalledWith({ id: 1, username: 'sv001', fullName: 'Nguyễn Văn A', email: 'a@b.com' }))
  })

  it('hiển thị lỗi khi đăng nhập thất bại', async () => {
    const user = userEvent.setup()
    vi.mocked(authService.login).mockRejectedValue({ message: 'Sai tên đăng nhập hoặc mật khẩu' })
    const { container } = renderWithProviders(<LoginPage />)
    await user.type(within(container).getByLabelText(/^Tên đăng nhập/), 'sv001')
    await user.type(within(container).getByLabelText(/^Mật khẩu/), 'wrong')
    await user.click(screen.getByRole('button', { name: /Đăng nhập/ }))
    await waitFor(() => expect(screen.getAllByText('Sai tên đăng nhập hoặc mật khẩu').length).toBeGreaterThan(0))
  })

  it('hiển thị lỗi mặc định khi backend không trả message', async () => {
    const user = userEvent.setup()
    vi.mocked(authService.login).mockRejectedValue({})
    const { container } = renderWithProviders(<LoginPage />)
    await user.type(within(container).getByLabelText(/^Tên đăng nhập/), 'sv001')
    await user.type(within(container).getByLabelText(/^Mật khẩu/), 'wrong')
    await user.click(screen.getByRole('button', { name: /Đăng nhập/ }))
    await waitFor(() => expect(screen.getAllByText(/Đăng nhập không thành công/).length).toBeGreaterThan(0))
  })

  it('bật/tắt hiển thị mật khẩu khi bấm icon con mắt', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<LoginPage />)
    const passwordInput = within(container).getByLabelText(/^Mật khẩu/) as HTMLInputElement
    expect(passwordInput).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Hiện hoặc ẩn mật khẩu' }))
    expect(passwordInput).toHaveAttribute('type', 'text')
  })

  it('mở modal đăng ký sinh viên và đăng ký thành công', async () => {
    const user = userEvent.setup()
    vi.mocked(authService.registerStudent).mockResolvedValue({ code: 'OK', message: 'ok', data: { id: 2, username: 'sv002', email: 'b@b.com', fullName: 'B' } })
    renderWithProviders(<LoginPage />)
    await user.click(screen.getByRole('button', { name: 'Đăng ký tài khoản sinh viên' }))

    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Tên đăng nhập'), 'sv002')
    await user.type(within(dialog).getByLabelText('Họ và tên'), 'Trần Thị B')
    await user.type(within(dialog).getByLabelText('Email'), 'b@b.com')
    await user.type(within(dialog).getByLabelText('Mật khẩu'), '123456')
    await user.type(within(dialog).getByLabelText('Nhập lại mật khẩu'), '123456')
    await user.click(within(dialog).getByRole('button', { name: /Đăng ký/ }))

    await waitFor(() => expect(authService.registerStudent).toHaveBeenCalledWith(expect.objectContaining({ username: 'sv002', email: 'b@b.com' })))
  })
})
