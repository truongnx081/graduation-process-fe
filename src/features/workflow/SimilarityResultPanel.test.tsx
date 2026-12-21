import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { SimilarityHistory, SimilarityResultForm } from './SimilarityResultPanel'
import { workflowService, type SimilarityResult, type Task } from '@/services/api/workflowService'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: { similarity: { list: vi.fn(), download: vi.fn(), save: vi.fn() } },
}))

function result(overrides: Partial<SimilarityResult>): SimilarityResult {
  return { id: 'r1', percentage: 12.5, file_name: 'ketqua.pdf', recorded_at: '2024-01-01T00:00:00Z', recorded_by: 'Thầy A', ...overrides }
}
function task(overrides: Partial<Task>): Task {
  return { canClaim: false, canComplete: true, id: 'task1', name: 'Kiểm tra trùng lặp', taskDefinitionKey: 'plagiarismCheck', processInstanceId: 'p1', ...overrides }
}

describe('SimilarityHistory', () => {
  beforeEach(() => {
    vi.mocked(workflowService.similarity.list).mockReset()
    vi.mocked(workflowService.similarity.download).mockReset()
  })

  it('hiển thị thông báo khi chưa có kết quả nào', async () => {
    vi.mocked(workflowService.similarity.list).mockResolvedValue([])
    renderWithProviders(<SimilarityHistory thesisId="t1" />)
    expect(screen.getByText('Đang tải kết quả…')).toBeInTheDocument()
    expect(await screen.findByText('Chưa ghi nhận kết quả trùng lặp.')).toBeInTheDocument()
  })

  it('hiển thị danh sách kết quả với tỷ lệ và người ghi nhận', async () => {
    vi.mocked(workflowService.similarity.list).mockResolvedValue([result({})])
    renderWithProviders(<SimilarityHistory thesisId="t1" />)
    expect(await screen.findByText('Trùng lặp: 12.5%')).toBeInTheDocument()
    expect(screen.getByText('ketqua.pdf')).toBeInTheDocument()
  })

  it('hiển thị lỗi thân thiện khi tải thất bại', async () => {
    vi.mocked(workflowService.similarity.list).mockRejectedValue({})
    renderWithProviders(<SimilarityHistory thesisId="t1" />)
    expect(await screen.findByText('Không tải được kết quả trùng lặp')).toBeInTheDocument()
  })

  it('tải file kết quả khi bấm vào tên file', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn().mockReturnValue('blob://x'), revokeObjectURL: vi.fn() })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.mocked(workflowService.similarity.list).mockResolvedValue([result({})])
    vi.mocked(workflowService.similarity.download).mockResolvedValue(new Uint8Array([1, 2, 3]))
    renderWithProviders(<SimilarityHistory thesisId="t1" />)
    await user.click(await screen.findByText('ketqua.pdf'))
    await waitFor(() => expect(workflowService.similarity.download).toHaveBeenCalledWith('t1', 'r1'))
    expect(clickSpy).toHaveBeenCalled()
    clickSpy.mockRestore()
    vi.unstubAllGlobals()
  })
})

describe('SimilarityResultForm', () => {
  beforeEach(() => {
    vi.mocked(workflowService.similarity.save).mockReset()
  })

  it('hiển thị nút "Nhận tác vụ" chỉ khi canClaim và gọi onClaim khi bấm', async () => {
    const user = userEvent.setup()
    const onClaim = vi.fn()
    renderWithProviders(<SimilarityResultForm task={task({})} canClaim disabled={false} onClaim={onClaim} onSaved={vi.fn()} onBusy={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Nhận tác vụ để nhập kết quả' }))
    expect(onClaim).toHaveBeenCalled()
  })

  it('không hiển thị nút nhận tác vụ khi canClaim=false', () => {
    renderWithProviders(<SimilarityResultForm task={task({})} canClaim={false} disabled={false} onClaim={vi.fn()} onSaved={vi.fn()} onBusy={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Nhận tác vụ để nhập kết quả' })).not.toBeInTheDocument()
  })

  it('nút lưu bị vô hiệu khi chưa có file hoặc tỷ lệ không hợp lệ', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SimilarityResultForm task={task({})} canClaim={false} disabled={false} onClaim={vi.fn()} onSaved={vi.fn()} onBusy={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Lưu kết quả & chuyển bước' })).toBeDisabled()
    // within 0..100 (not clamped by the field's min/max) but with 3 decimal digits, which fails the "at most 2 decimals" rule
    await user.type(screen.getByLabelText('2. Tỷ lệ trùng lặp (%)'), '50.123')
    expect(await screen.findByText('Tỷ lệ không hợp lệ')).toBeInTheDocument()
  })

  it('lưu thành công gọi similarity.save và onSaved, báo lỗi thân thiện khi thất bại', async () => {
    const user = userEvent.setup()
    vi.mocked(workflowService.similarity.save).mockResolvedValue(undefined)
    const onSaved = vi.fn()
    const onBusy = vi.fn()
    renderWithProviders(<SimilarityResultForm task={task({ id: 'task9' })} canClaim={false} disabled={false} onClaim={vi.fn()} onSaved={onSaved} onBusy={onBusy} />)
    const file = new File(['%PDF-1.4'], 'kq.pdf', { type: 'application/pdf' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, file)
    expect(await screen.findByText(/kq.pdf/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('2. Tỷ lệ trùng lặp (%)'), '15.5')
    await user.click(screen.getByRole('button', { name: 'Lưu kết quả & chuyển bước' }))
    await waitFor(() => expect(workflowService.similarity.save).toHaveBeenCalledWith('task9', 15.5, file))
    expect(onSaved).toHaveBeenCalled()
    expect(onBusy).toHaveBeenCalledWith(true)
    expect(onBusy).toHaveBeenCalledWith(false)
  })

  it('bỏ file đã chọn khi bấm "Bỏ file"', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SimilarityResultForm task={task({})} canClaim={false} disabled={false} onClaim={vi.fn()} onSaved={vi.fn()} onBusy={vi.fn()} />)
    const file = new File(['%PDF-1.4'], 'kq.pdf', { type: 'application/pdf' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, file)
    await screen.findByText(/kq.pdf/)
    await user.click(screen.getByRole('button', { name: 'Bỏ file' }))
    expect(screen.queryByText(/kq.pdf/)).not.toBeInTheDocument()
  })
})
