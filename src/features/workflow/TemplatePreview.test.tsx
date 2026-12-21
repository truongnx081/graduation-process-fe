import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { TemplatePreviewModal } from './TemplatePreview'
import { downloadTemplate, exportDocument, previewDocument, previewTemplateFile } from './documentExport'

vi.mock('./documentExport', () => ({
  downloadTemplate: vi.fn(),
  exportDocument: vi.fn(),
  previewDocument: vi.fn(),
  previewTemplateFile: vi.fn(),
}))

describe('TemplatePreviewModal', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn().mockReturnValue('blob://x'), revokeObjectURL: vi.fn() })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('không hiển thị modal khi code là null', () => {
    renderWithProviders(<TemplatePreviewModal code={null} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('xem mẫu tĩnh (không có thesisId) dùng previewTemplateFile và hiển thị iframe', async () => {
    vi.mocked(previewTemplateFile).mockResolvedValue(new Blob(['x']))
    renderWithProviders(<TemplatePreviewModal code="DECUONG" name="Mẫu đề cương" onClose={vi.fn()} />)
    expect(await screen.findByTitle('Xem mẫu PDF')).toBeInTheDocument()
    expect(previewTemplateFile).toHaveBeenCalledWith('DECUONG')
    expect(screen.getByText('Xem mẫu')).toBeInTheDocument()
    expect(screen.getByText('Mẫu đề cương')).toBeInTheDocument()
  })

  it('xem tài liệu của thesis (có thesisId) dùng previewDocument', async () => {
    vi.mocked(previewDocument).mockResolvedValue(new Blob(['x']))
    renderWithProviders(<TemplatePreviewModal code="DECUONG" thesisId="t1" onClose={vi.fn()} />)
    await waitFor(() => expect(previewDocument).toHaveBeenCalledWith('t1', 'DECUONG'))
    expect(await screen.findByTitle('Xem mẫu PDF')).toBeInTheDocument()
    expect(screen.getByText('Xem tài liệu')).toBeInTheDocument()
  })

  it('hiển thị lỗi thân thiện khi không tạo được bản xem', async () => {
    vi.mocked(previewTemplateFile).mockRejectedValue({})
    renderWithProviders(<TemplatePreviewModal code="DECUONG" onClose={vi.fn()} />)
    expect(await screen.findByText('Không tạo được bản xem. Mẫu có thể chưa có tệp Word.')).toBeInTheDocument()
  })

  it('tải Word gọi downloadTemplate khi không có thesisId', async () => {
    const user = userEvent.setup()
    vi.mocked(previewTemplateFile).mockResolvedValue(new Blob(['x']))
    vi.mocked(downloadTemplate).mockResolvedValue(undefined)
    renderWithProviders(<TemplatePreviewModal code="DECUONG" onClose={vi.fn()} />)
    await screen.findByTitle('Xem mẫu PDF')
    await user.click(screen.getByRole('button', { name: 'Tải Word' }))
    await waitFor(() => expect(downloadTemplate).toHaveBeenCalledWith('DECUONG', 'docx'))
  })

  it('xuất PDF gọi exportDocument khi có thesisId', async () => {
    const user = userEvent.setup()
    vi.mocked(previewDocument).mockResolvedValue(new Blob(['x']))
    vi.mocked(exportDocument).mockResolvedValue(undefined)
    renderWithProviders(<TemplatePreviewModal code="DECUONG" thesisId="t1" onClose={vi.fn()} />)
    await screen.findByTitle('Xem mẫu PDF')
    await user.click(screen.getByRole('button', { name: 'Xuất PDF' }))
    await waitFor(() => expect(exportDocument).toHaveBeenCalledWith('t1', 'DECUONG', 'pdf'))
  })

  it('bấm Đóng gọi onClose', async () => {
    const user = userEvent.setup()
    vi.mocked(previewTemplateFile).mockResolvedValue(new Blob(['x']))
    const onClose = vi.fn()
    renderWithProviders(<TemplatePreviewModal code="DECUONG" onClose={onClose} />)
    await screen.findByTitle('Xem mẫu PDF')
    const closeButtons = screen.getAllByRole('button', { name: 'Đóng' })
    await user.click(closeButtons[closeButtons.length - 1])
    expect(onClose).toHaveBeenCalled()
  })
})
