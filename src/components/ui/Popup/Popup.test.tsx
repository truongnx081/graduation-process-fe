import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { Popconfirm, Popup } from './Popup'

describe('Popup', () => {
  it('hiển thị nội dung và nút Lưu/Hủy mặc định khi open', () => {
    renderWithProviders(<Popup open title="Chi tiết">Nội dung popup</Popup>)
    expect(screen.getByText('Nội dung popup')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hủy' })).toBeInTheDocument()
  })

  it('variant workspace thêm class common-popup-workspace', () => {
    const { baseElement } = renderWithProviders(<Popup open variant="workspace" title="X">Nội dung</Popup>)
    expect(baseElement.querySelector('.common-popup-workspace')).toBeTruthy()
  })

  it('không render gì khi open=false', () => {
    renderWithProviders(<Popup open={false} title="X">Ẩn</Popup>)
    expect(screen.queryByText('Ẩn')).not.toBeInTheDocument()
  })
})

describe('Popconfirm', () => {
  it('hiển thị nút trigger', () => {
    renderWithProviders(
      <Popconfirm title="Xác nhận xóa?">
        <button type="button">Xóa</button>
      </Popconfirm>,
    )
    expect(screen.getByRole('button', { name: 'Xóa' })).toBeInTheDocument()
  })
})
