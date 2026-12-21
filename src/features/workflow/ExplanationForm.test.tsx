import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { emptyExplanationRow, type ExplanationRow } from '@/components/ui'
import { ExplanationForm } from './ExplanationForm'

describe('ExplanationForm', () => {
  it('hiển thị đúng số dòng và tiêu đề cột', () => {
    renderWithProviders(<ExplanationForm value={[emptyExplanationRow(), emptyExplanationRow()]} onChange={vi.fn()} />)
    expect(screen.getByText('Nội dung HĐ yêu cầu chỉnh sửa')).toBeInTheDocument()
    expect(screen.getByText('Nội dung đã chỉnh sửa')).toBeInTheDocument()
    expect(screen.getByText('Lý do không chỉnh sửa')).toBeInTheDocument()
    expect(screen.getAllByLabelText(/Nội dung HĐ yêu cầu chỉnh sửa/)).toHaveLength(2)
  })

  it('gọi onChange với nội dung đã nhập khi gõ vào ô', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithProviders(<ExplanationForm value={[emptyExplanationRow()]} onChange={onChange} />)
    await user.type(screen.getByLabelText('Nội dung HĐ yêu cầu chỉnh sửa (dòng 1)'), 'x')
    expect(onChange).toHaveBeenCalledWith([{ request: 'x', revised: '', reason: '' }])
  })

  it('thêm một dòng mới khi bấm "Thêm dòng"', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const rows: ExplanationRow[] = [emptyExplanationRow()]
    renderWithProviders(<ExplanationForm value={rows} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Thêm dòng/ }))
    expect(onChange).toHaveBeenCalledWith([emptyExplanationRow(), emptyExplanationRow()])
  })

  it('xóa dòng khi có nhiều hơn 1 dòng', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const rows: ExplanationRow[] = [emptyExplanationRow(), { request: 'r', revised: '', reason: '' }]
    renderWithProviders(<ExplanationForm value={rows} onChange={onChange} />)
    await user.click(screen.getByLabelText('Xóa dòng 1'))
    expect(onChange).toHaveBeenCalledWith([{ request: 'r', revised: '', reason: '' }])
  })

  it('reset về dòng rỗng khi xóa dòng cuối cùng còn lại', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithProviders(<ExplanationForm value={[{ request: 'a', revised: '', reason: '' }]} onChange={onChange} />)
    await user.click(screen.getByLabelText('Xóa dòng 1'))
    expect(onChange).toHaveBeenCalledWith([emptyExplanationRow()])
  })

  it('vô hiệu hóa toàn bộ control khi disabled', () => {
    renderWithProviders(<ExplanationForm value={[emptyExplanationRow()]} onChange={vi.fn()} disabled />)
    expect(screen.getByLabelText('Nội dung HĐ yêu cầu chỉnh sửa (dòng 1)')).toBeDisabled()
    expect(screen.getByRole('button', { name: /Thêm dòng/ })).toBeDisabled()
    expect(screen.getByLabelText('Xóa dòng 1')).toBeDisabled()
  })

  it('nút xóa bị vô hiệu khi chỉ có 1 dòng rỗng duy nhất (không disabled prop)', () => {
    renderWithProviders(<ExplanationForm value={[emptyExplanationRow()]} onChange={vi.fn()} />)
    expect(screen.getByLabelText('Xóa dòng 1')).toBeDisabled()
  })
})
