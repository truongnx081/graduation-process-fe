import { describe, expect, it, vi, beforeEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { ThesisDocumentsTab } from './ThesisDocuments'
import { workflowService, type Thesis, type WorkflowStep, type DocumentTemplate } from '@/services/api/workflowService'
import { exportDocument } from './documentExport'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    core: { roundSteps: vi.fn() },
    documents: { list: vi.fn() },
    theses: { members: vi.fn(), submissions: vi.fn() },
  },
}))
vi.mock('./documentExport', () => ({ exportDocument: vi.fn() }))
vi.mock('./TemplatePreview', () => ({
  TemplatePreviewModal: ({ code, name }: { code: string | null; name?: string }) => code ? <div data-testid="preview-modal">{code}|{name}</div> : null,
}))

const thesis: Thesis = { id: 't1', title: 'Đề tài A', description: '', phaseId: 'p1' }

function step(overrides: Partial<WorkflowStep>): WorkflowStep {
  return { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', ...overrides }
}
function template(overrides: Partial<DocumentTemplate>): DocumentTemplate {
  return { code: 'DECUONG', name: 'Đề cương', file_name: 'a.docx', is_default: true, ...overrides }
}

describe('ThesisDocumentsTab', () => {
  beforeEach(() => {
    vi.mocked(workflowService.core.roundSteps).mockReset()
    vi.mocked(workflowService.documents.list).mockReset()
    vi.mocked(workflowService.theses.members).mockReset()
    vi.mocked(workflowService.theses.submissions).mockReset()
    vi.mocked(exportDocument).mockReset()
  })

  it('hiển thị thông báo khi quy trình chưa gán mẫu nào', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([step({ config: null })])
    vi.mocked(workflowService.documents.list).mockResolvedValue([])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('Quy trình chưa gán mẫu văn bản nào cho các bước')).toBeInTheDocument()
  })

  it('liệt kê mẫu văn bản của các bước, gộp bước dùng chung 1 mẫu', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'submitProposal', label: 'Nộp đề cương', config: JSON.stringify({ documents: [{ code: 'DECUONG' }] }) }),
      step({ step_key: 'reviseProposal', label: 'Chỉnh sửa', config: JSON.stringify({ documents: [{ code: 'DECUONG' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'DECUONG', name: 'Mẫu đề cương' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('Mẫu đề cương')).toBeInTheDocument()
    expect(screen.getByText('Nộp đề cương, Chỉnh sửa')).toBeInTheDocument()
  })

  it('bỏ qua mẫu dành cho nhóm có số lượng sinh viên khác với nhóm hiện tại', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'submitProposal', label: 'Nộp đề cương', config: JSON.stringify({ documents: [{ code: 'GIAITRINH_2', students: 2 }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'GIAITRINH_2', name: 'Giải trình 2 SV' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([{ userId: 'u1', thesisId: 't1' }])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('Quy trình chưa gán mẫu văn bản nào cho các bước')).toBeInTheDocument()
  })

  it('bỏ qua mẫu giải trình (GIAITRINH) khi chưa có giải trình nào', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'reviseProposal', label: 'Chỉnh sửa', config: JSON.stringify({ documents: [{ code: 'GIAITRINH_1' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'GIAITRINH_1', name: 'Giải trình' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([{ id: 's1', step_key: 'reviseProposal', content: '', submitted_at: '2024-01-01', submitted_by: 'a' }])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('Quy trình chưa gán mẫu văn bản nào cho các bước')).toBeInTheDocument()
  })

  it('hiển thị mẫu giải trình khi có submission có explanation', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'reviseProposal', label: 'Chỉnh sửa', config: JSON.stringify({ documents: [{ code: 'GIAITRINH_1' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'GIAITRINH_1', name: 'Giải trình' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([{ id: 's1', step_key: 'reviseProposal', content: '', submitted_at: '2024-01-01', submitted_by: 'a', explanation: '[{"request":"x"}]' }])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('Giải trình')).toBeInTheDocument()
  })

  it('dùng mã mẫu làm tên khi không tìm thấy tên trong danh sách mẫu', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'submitProposal', label: 'Nộp đề cương', config: JSON.stringify({ documents: [{ code: 'KHONGTONTAI' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    expect(await screen.findByText('KHONGTONTAI')).toBeInTheDocument()
  })

  it('bấm Word gọi exportDocument với format docx, bấm PDF gọi với format pdf', async () => {
    const user = userEvent.setup()
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'submitProposal', label: 'Nộp đề cương', config: JSON.stringify({ documents: [{ code: 'DECUONG' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'DECUONG', name: 'Mẫu đề cương' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    vi.mocked(exportDocument).mockResolvedValue(undefined)
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    await screen.findByText('Mẫu đề cương')
    await user.click(screen.getByRole('button', { name: 'Word' }))
    await waitFor(() => expect(exportDocument).toHaveBeenCalledWith('t1', 'DECUONG', 'docx'))
    await user.click(screen.getByRole('button', { name: 'PDF' }))
    await waitFor(() => expect(exportDocument).toHaveBeenCalledWith('t1', 'DECUONG', 'pdf'))
  }, 15000)

  it('bấm Xem PDF mở TemplatePreviewModal với đúng mã mẫu', async () => {
    const user = userEvent.setup()
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'submitProposal', label: 'Nộp đề cương', config: JSON.stringify({ documents: [{ code: 'DECUONG' }] }) }),
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([template({ code: 'DECUONG', name: 'Mẫu đề cương' })])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    renderWithProviders(<ThesisDocumentsTab thesis={thesis} />)
    await screen.findByText('Mẫu đề cương')
    await user.click(screen.getByRole('button', { name: 'Xem PDF' }))
    expect(screen.getByTestId('preview-modal')).toHaveTextContent('DECUONG|Mẫu đề cương')
  })
})
