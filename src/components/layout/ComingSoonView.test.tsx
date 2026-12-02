import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { ComingSoonView } from './ComingSoonView'

describe('ComingSoonView', () => {
  it('hiển thị thông báo mặc định khi không có title', () => {
    renderWithProviders(<ComingSoonView />)
    expect(screen.getByText('Chức năng này sẽ sớm được cập nhật.')).toBeInTheDocument()
  })

  it('hiển thị thông báo kèm tên tính năng khi có title', () => {
    renderWithProviders(<ComingSoonView title="Quản lý hội đồng" />)
    expect(screen.getByText('Quản lý hội đồng sẽ sớm được cập nhật.')).toBeInTheDocument()
  })
})
