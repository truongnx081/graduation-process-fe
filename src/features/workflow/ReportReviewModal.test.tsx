import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type Feedback, type Submission, type Task } from '@/services/api/workflowService'
import { ReportReviewModal, reviewNeedsSignature, REPORT_REVIEW_STEPS } from './ReportReviewModal'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    theses: { feedback: vi.fn(), submissions: vi.fn(), attachmentBlobUrl: vi.fn() },
    similarity: { list: vi.fn(), save: vi.fn(), download: vi.fn() },
  },
}))

const task: Task = {
  canClaim: false, canComplete: true, id: 'task1', name: 'Duyệt báo cáo giữa kỳ', taskDefinitionKey: 'reviewMidterm',
  thesisId: 't1', thesisTitle: 'Đề tài A', studentName: 'Nguyễn Văn Sinh Viên', processInstanceId: 'p1', assigneeName: 'Giảng viên B',
}

const baseProps = {
  stepKey: 'midtermReport', decision: undefined as boolean | undefined, onDecision: vi.fn(), comment: '', onComment: vi.fn(),
  onClose: vi.fn(), onClaim: vi.fn(), onComplete: vi.fn(), onResultSaved: vi.fn(), canClaim: false, completeDisabled: false, signature: '', onSignature: vi.fn(),
}

beforeEach(() => {
  vi.mocked(workflowService.theses.feedback).mockResolvedValue([])
  vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
  vi.mocked(workflowService.similarity.list).mockResolvedValue([])
})

afterEach(() => vi.restoreAllMocks())

describe('REPORT_REVIEW_STEPS / reviewNeedsSignature', () => {
  it('ánh xạ đúng bước duyệt -> bước nộp', () => {
    expect(REPORT_REVIEW_STEPS.reviewMidterm).toBe('midtermReport')
    expect(REPORT_REVIEW_STEPS.advisorFinalReview).toBe('finalReport')
  })

  it('không cần chữ ký khi stepConfig không có hoặc signatureMode là NONE', () => {
    expect(reviewNeedsSignature(null)).toBe(false)
    expect(reviewNeedsSignature({ ...task, stepConfig: JSON.stringify({ signatureMode: 'NONE' }) })).toBe(false)
  })

  it('cần chữ ký khi signatureMode khác NONE', () => {
    expect(reviewNeedsSignature({ ...task, stepConfig: JSON.stringify({ signatureMode: 'REQUIRED' }) })).toBe(true)
  })
})

describe('ReportReviewModal', () => {
  it('hiển thị cảnh báo khi sinh viên chưa nộp bài', async () => {
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    expect(await screen.findByText('Sinh viên chưa có lần nộp nào cho bước này.')).toBeInTheDocument()
  })

  it('hiển thị lỗi khi tải bài nộp thất bại', async () => {
    vi.mocked(workflowService.theses.submissions).mockRejectedValue(new Error('Không tải được báo cáo. Vui lòng thử lại.'))
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    expect(await screen.findByText('Không tải được báo cáo. Vui lòng thử lại.')).toBeInTheDocument()
  })

  it('hiển thị nội dung bài nộp dạng file PDF và ghi chú của sinh viên', async () => {
    const sub: Submission = {
      id: 's1', step_key: 'midtermReport', content: 'Đã nộp file đính kèm: ghi chú riêng', attachment_url: '/api/theses/t1/attachments/1', submitted_at: '2024-05-01T00:00:00Z', submitted_by: 'Nguyễn Văn Sinh Viên',
    }
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([sub])
    vi.mocked(workflowService.theses.attachmentBlobUrl).mockResolvedValue('blob://pdf-1')
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    expect(await screen.findByText('Nguyễn Văn Sinh Viên · ' + new Date(sub.submitted_at).toLocaleString('vi-VN'))).toBeInTheDocument()
    expect(await screen.findByTitle('Báo cáo PDF')).toHaveAttribute('src', expect.stringContaining('blob://pdf-1'))
  })

  it('hiển thị ghi chú thường (không phải tự động) khi không có file', async () => {
    const sub: Submission = { id: 's1', step_key: 'midtermReport', content: 'Ghi chú tay của sinh viên', submitted_at: '2024-05-01T00:00:00Z', submitted_by: 'SV1' }
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([sub])
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    expect(await screen.findByText('Ghi chú tay của sinh viên')).toBeInTheDocument()
    expect(screen.getByText('Không có file PDF để hiển thị')).toBeInTheDocument()
  })

  it('hiển thị các nhận xét trước đó', async () => {
    const feedback: Feedback[] = [{ id: 'f1', step_key: 'reviewMidterm', step_name: 'Duyệt báo cáo giữa kỳ', approved: true, comment: '<p>Đạt yêu cầu</p>', reviewed_at: '2024-04-01T00:00:00Z', reviewer: 'GV A' }]
    vi.mocked(workflowService.theses.feedback).mockResolvedValue(feedback)
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    const info = await screen.findByLabelText('Thông tin hồ sơ')
    expect(within(info).getByText(/Nhận xét trước đó/)).toBeInTheDocument()
    expect(within(info).getByText('Đạt yêu cầu')).toBeInTheDocument()
    expect(within(info).getByText('Đạt')).toBeInTheDocument()
  })

  it('chọn Đạt/Cần chỉnh sửa gọi onDecision và nút lưu bị khoá khi chưa đủ điều kiện', async () => {
    const onDecision = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} onDecision={onDecision} />)
    await user.click(screen.getByRole('button', { name: 'Đạt' }))
    expect(onDecision).toHaveBeenCalledWith(true)
    await user.click(screen.getByRole('button', { name: 'Cần chỉnh sửa' }))
    expect(onDecision).toHaveBeenCalledWith(false)
    expect(screen.getByRole('button', { name: 'Lưu kết quả đánh giá' })).toBeDisabled()
  })

  it('cho phép lưu khi quyết định Đạt và không cần chữ ký', async () => {
    const onComplete = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} decision={true} onComplete={onComplete} />)
    const save = screen.getByRole('button', { name: 'Lưu kết quả đánh giá' })
    expect(save).not.toBeDisabled()
    await user.click(save)
    expect(onComplete).toHaveBeenCalled()
  })

  it('yêu cầu chữ ký khi quyết định Đạt và stepConfig cần chữ ký', async () => {
    const signedTask: Task = { ...task, stepConfig: JSON.stringify({ signatureMode: 'REQUIRED' }) }
    renderWithProviders(<ReportReviewModal {...baseProps} task={signedTask} decision={true} />)
    expect(screen.getByText('Chữ ký xác nhận')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lưu kết quả đánh giá' })).toBeDisabled()
  })

  it('hiển thị nút Nhận tác vụ khi canClaim=true và gọi onClaim khi bấm', async () => {
    const onClaim = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} canClaim onClaim={onClaim} />)
    await user.click(screen.getByRole('button', { name: 'Nhận tác vụ để đánh giá' }))
    expect(onClaim).toHaveBeenCalled()
  })

  it('mở PDF trong tab mới khi bấm Mở PDF', async () => {
    const sub: Submission = { id: 's1', step_key: 'midtermReport', content: 'x', attachment_url: '/api/theses/t1/attachments/1', submitted_at: '2024-05-01T00:00:00Z', submitted_by: 'SV1' }
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([sub])
    vi.mocked(workflowService.theses.attachmentBlobUrl).mockResolvedValue('blob://pdf-1')
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const user = userEvent.setup()
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} />)
    const openPdfButton = await screen.findByRole('button', { name: /Mở PDF/ })
    await waitFor(() => expect(openPdfButton).not.toBeDisabled())
    await user.click(openPdfButton)
    expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('blob://pdf-1'), '_blank', 'noopener,noreferrer')
  })

  it('hiển thị form Nhập kết quả trùng lặp khi task là plagiarismCheck', async () => {
    const plagiarismTask: Task = { ...task, taskDefinitionKey: 'plagiarismCheck' }
    renderWithProviders(<ReportReviewModal {...baseProps} task={plagiarismTask} stepKey="submitFaculty" />)
    expect(await screen.findByText('Ghi nhận kết quả trùng lặp')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Nhập kết quả/ })).toBeInTheDocument()
  })

  it('ẩn modal khi task null', () => {
    renderWithProviders(<ReportReviewModal {...baseProps} task={null} />)
    expect(screen.queryByText('Đánh giá báo cáo')).not.toBeInTheDocument()
  })

  it('hiển thị thông tin biến đã nhập ở các bước khác', async () => {
    const sub: Submission = { id: 's1', step_key: 'reviseFinalReport', content: 'x', submitted_at: '2024-05-01T00:00:00Z', submitted_by: 'SV1', form_data: JSON.stringify({ note: 'Giá trị khác' }), form_config: JSON.stringify({ fields: [{ label: 'Ghi chú', tag: 'note', type: 'text' }] }) }
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([
      { id: 's0', step_key: 'submitProposal', content: 'x', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'SV1', form_data: JSON.stringify({ other: 'A' }), form_config: JSON.stringify({ fields: [{ label: 'Trường khác', tag: 'other', type: 'text' }] }) },
      sub,
    ])
    renderWithProviders(<ReportReviewModal {...baseProps} task={task} stepKey="submitFaculty" />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Thông tin hồ sơ/ }))
    expect(await screen.findByText('Thông tin đã nhập ở các bước khác')).toBeInTheDocument()
  })
})
