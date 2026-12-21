import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type Thesis } from '@/services/api/workflowService'
import { ProposalWorkspace, loadLatestSubmission, loadProposalVersions, loadSignatures, passLabel } from './ProposalWorkspace'

vi.mock('@/services/api/workflowService', async () => {
  const actual = await vi.importActual<typeof import('@/services/api/workflowService')>('@/services/api/workflowService')
  return {
    ...actual,
    workflowService: {
      core: { roundSteps: vi.fn() },
      theses: {
        submissions: vi.fn(), feedback: vi.fn(), proposalSignatures: vi.fn(), tasks: vi.fn(), signProposal: vi.fn(),
      },
      tasks: { claim: vi.fn(), complete: vi.fn() },
    },
  }
})

vi.mock('./documentExport', () => ({
  exportDocument: vi.fn(), exportThesisDocument: vi.fn(), previewDocument: vi.fn(), previewThesisDocument: vi.fn(), warmProposalPdf: vi.fn(),
}))

function thesis(overrides: Partial<Thesis> = {}): Thesis {
  return {
    id: 't1', title: 'Hệ thống quản lý đồ án', titleEn: 'Thesis management system', description: 'Mô tả đề tài',
    phaseId: 'round1', processInstanceId: 'p1', currentStatus: 'submitProposal',
    ...overrides,
  }
}

describe('ProposalWorkspace', () => {
  afterEach(() => vi.clearAllMocks())

  function setupLoads({ submissions = [], feedback = [], tasks = [], proposalSignatures = [] }: {
    submissions?: unknown[]; feedback?: unknown[]; tasks?: unknown[]; proposalSignatures?: unknown[]
  } = {}) {
    vi.mocked(workflowService.theses.submissions).mockResolvedValue(submissions as never)
    vi.mocked(workflowService.theses.feedback).mockResolvedValue(feedback as never)
    vi.mocked(workflowService.theses.tasks).mockResolvedValue(tasks as never)
    vi.mocked(workflowService.theses.proposalSignatures).mockResolvedValue(proposalSignatures as never)
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([] as never)
  }

  it('hiển thị "Khoa chưa có phản hồi" khi chưa có feedback và chưa có tác vụ nộp', async () => {
    setupLoads()
    renderWithProviders(<ProposalWorkspace thesis={thesis()} userId="u1" onChanged={vi.fn()} />)
    expect(await screen.findByText('Khoa chưa có phản hồi cho đề cương này')).toBeInTheDocument()
    expect(screen.getByText('Hiện chưa có tác vụ nộp đề cương cho hồ sơ này')).toBeInTheDocument()
  })

  it('hiển thị lịch sử phản hồi của Khoa khi có feedback', async () => {
    setupLoads({
      feedback: [{ id: 'f1', step_key: 'reviewProposal', approved: false, comment: 'Cần sửa phần 2', reviewed_at: '2024-01-01T00:00:00Z', reviewer: 'Nguyễn Văn B' }],
    })
    renderWithProviders(<ProposalWorkspace thesis={thesis()} userId="u1" onChanged={vi.fn()} />)
    expect(await screen.findByText('Nguyễn Văn B')).toBeInTheDocument()
    expect(screen.getByText('Khoa kiểm tra đề cương')).toBeInTheDocument()
    expect(screen.getByText('Chưa đạt')).toBeInTheDocument()
  })

  it('báo lỗi khi gửi đề cương mà chưa nhập nội dung', async () => {
    setupLoads({ tasks: [{ id: 'task1', taskDefinitionKey: 'submitProposal', assignee: 'u1', canClaim: false, canComplete: true }] })
    const user = userEvent.setup()
    renderWithProviders(<ProposalWorkspace thesis={thesis({ description: '' })} userId="u1" onChanged={vi.fn()} />)
    const sendButton = await screen.findByRole('button', { name: /Gửi đề cương$/ })
    await user.click(sendButton)
    await waitFor(() => expect(screen.getAllByText('Vui lòng nhập nội dung đề cương.').length).toBeGreaterThan(0))
    expect(workflowService.tasks.complete).not.toHaveBeenCalled()
  }, 15000)

  it('đang chờ Khoa xem xét khi không editable và chưa có feedback', async () => {
    setupLoads()
    renderWithProviders(<ProposalWorkspace thesis={thesis({ currentStatus: 'reviewProposal' })} userId="u1" onChanged={vi.fn()} />)
    expect(await screen.findByText('Đã gửi đề cương')).toBeInTheDocument()
    expect(screen.getByText(/Khoa đang xem xét đề cương/)).toBeInTheDocument()
  })

  it('trạng thái đã khóa (submitSignedProposal) hiển thị nội dung đã duyệt và vùng ký tên', async () => {
    setupLoads({
      submissions: [{ id: 's1', step_key: 'submitProposal', content: '<p>Nội dung đã duyệt</p>', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'u1' }],
      tasks: [{ id: 'task2', taskDefinitionKey: 'submitSignedProposal', assignee: 'u1', canClaim: false, canComplete: true }],
      proposalSignatures: [{ userId: 'u1', fullName: 'Sinh viên A', signed: false }],
    })
    renderWithProviders(<ProposalWorkspace thesis={thesis({ currentStatus: 'submitSignedProposal' })} userId="u1" onChanged={vi.fn()} />)
    expect(await screen.findByText('Nộp đề cương đã được duyệt')).toBeInTheDocument()
    expect(screen.getByText('Đã khóa')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Gửi đề cương đã ký$/ })).toBeDisabled()
  })

  it('passLabel trả về nhãn phù hợp theo bước', () => {
    expect(passLabel('plagiarismCheck')).toBe('Đã ghi nhận')
    expect(passLabel('advisorSignature')).toBe('Duyệt')
    expect(passLabel('reviewProposal')).toBe('Đạt')
  })
})

describe('loadLatestSubmission / loadProposalVersions / loadSignatures', () => {
  afterEach(() => vi.clearAllMocks())

  it('loadLatestSubmission trả về nội dung mới nhất từ submissions khớp bước nộp đề cương', async () => {
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([
      { id: 's1', step_key: 'submitProposal', content: 'Nội dung 1', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'u1' },
      { id: 's2', step_key: 'reviseProposal', content: 'Nội dung 2', submitted_at: '2024-02-01T00:00:00Z', submitted_by: 'u1' },
    ] as never)
    const result = await loadLatestSubmission({ id: 't1', description: 'Mô tả gốc' })
    expect(result.content).toBe('Nội dung 2')
  })

  it('loadLatestSubmission rơi về description khi API lỗi', async () => {
    vi.mocked(workflowService.theses.submissions).mockRejectedValue(new Error('fail'))
    const result = await loadLatestSubmission({ id: 't1', description: 'Mô tả gốc' })
    expect(result.content).toBe('Mô tả gốc')
  })

  it('loadProposalVersions rơi về description khi chưa có submission nào', async () => {
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([] as never)
    const result = await loadProposalVersions({ id: 't1', description: 'Mô tả gốc' })
    expect(result).toEqual([{ id: 'description', content: 'Mô tả gốc' }])
  })

  it('loadSignatures trả về chữ ký giảng viên khi advisorSignature đã duyệt', async () => {
    vi.mocked(workflowService.theses.feedback).mockResolvedValue([
      { id: 'f1', step_key: 'advisorSignature', approved: true, comment: '', reviewed_at: '2024-01-01', reviewer: 'GV A', signature: 'data:image/png;base64,xxx' },
    ] as never)
    const result = await loadSignatures('t1')
    expect(result).toEqual([{ label: 'Giảng viên hướng dẫn: GV A', image: 'data:image/png;base64,xxx' }])
  })

  it('loadSignatures trả về mảng rỗng khi API lỗi', async () => {
    vi.mocked(workflowService.theses.feedback).mockRejectedValue(new Error('fail'))
    expect(await loadSignatures('t1')).toEqual([])
  })
})
