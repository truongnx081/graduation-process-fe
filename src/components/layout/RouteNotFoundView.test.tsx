import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { RouteNotFoundView } from './RouteNotFoundView'

describe('RouteNotFoundView', () => {
  it('hiển thị path và nhãn menu truyền vào', () => {
    renderWithProviders(<RouteNotFoundView path="/committee/results" menuLabel="Kết quả hội đồng" permissionCode="VIEW_COMMITTEE" />)
    expect(screen.getByText('/committee/results')).toBeInTheDocument()
    expect(screen.getByText('Kết quả hội đồng')).toBeInTheDocument()
    expect(screen.getByText('VIEW_COMMITTEE')).toBeInTheDocument()
  })

  it('thêm dấu / phía trước khi path chưa có', () => {
    renderWithProviders(<RouteNotFoundView path="committee" />)
    expect(screen.getByText('/committee')).toBeInTheDocument()
  })

  it('hiển thị "Không yêu cầu" khi không có permissionCode', () => {
    renderWithProviders(<RouteNotFoundView path="/committee" />)
    expect(screen.getByText('Không yêu cầu (Menu công khai / Menu cha)')).toBeInTheDocument()
  })

  it('gọi onBackToDashboard khi bấm nút Về Trang chủ', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    renderWithProviders(<RouteNotFoundView path="/committee" onBackToDashboard={onBack} />)
    await user.click(screen.getByRole('button', { name: /Về Trang chủ/ }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('gọi onGoToMenuConfig khi bấm nút Quản lý Menu', async () => {
    const user = userEvent.setup()
    const onGo = vi.fn()
    renderWithProviders(<RouteNotFoundView path="/committee" onGoToMenuConfig={onGo} />)
    await user.click(screen.getByRole('button', { name: /Quản lý Menu/ }))
    expect(onGo).toHaveBeenCalledTimes(1)
  })
})
