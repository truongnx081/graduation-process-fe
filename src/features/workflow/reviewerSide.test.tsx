import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService } from '@/services/api/workflowService'
import { useReviewerSide } from './reviewerSide'
import type { Submission, WorkflowStep } from '@/services/api/workflowService'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    core: { roundSteps: vi.fn() },
    theses: { submissions: vi.fn() },
  },
}))

function step(overrides: Partial<WorkflowStep>): WorkflowStep {
  return { step_key: 'reviseProposal', label: 'Chỉnh sửa', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', ...overrides }
}
function submission(overrides: Partial<Submission>): Submission {
  return { id: 's1', step_key: 'submit', content: '', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'u1', ...overrides }
}

describe('useReviewerSide', () => {
  beforeEach(() => {
    vi.mocked(workflowService.core.roundSteps).mockReset()
    vi.mocked(workflowService.theses.submissions).mockReset()
  })

  it('không tải gì khi enabled = false', () => {
    const { result } = renderHook(() => useReviewerSide({ id: 't1', phaseId: 'p1' }, false))
    expect(result.current.hideExplanation).toBe(false)
    expect(result.current.sideInfo).toBeUndefined()
    expect(workflowService.core.roundSteps).not.toHaveBeenCalled()
  })

  it('không tải gì khi thesis là null', () => {
    const { result } = renderHook(() => useReviewerSide(null, true))
    expect(result.current.sideInfo).toBeUndefined()
    expect(workflowService.core.roundSteps).not.toHaveBeenCalled()
  })

  it('ẩn giải trình khi cấu hình field rows có reviewerView=false, và lọc biến theo READER_TAGS', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      step({ step_key: 'reviseProposal', config: JSON.stringify({ fields: [{ label: 'Giải trình', type: 'table', tag: 'rows', reviewerView: false }] }) }),
    ])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([
      submission({ form_data: JSON.stringify({ title: 'Ẩn vì là reader tag', extra: 'Hiện ra' }), form_config: JSON.stringify({ fields: [{ label: 'Tiêu đề', type: 'text', tag: 'title' }, { label: 'Thông tin thêm', type: 'text', tag: 'extra' }] }) }),
    ])
    const { result } = renderHook(() => useReviewerSide({ id: 't1', phaseId: 'p1' }, true))
    await waitFor(() => expect(result.current.hideExplanation).toBe(true))
    expect(result.current.sideInfo).toBeDefined()
    renderWithProviders(<>{result.current.sideInfo}</>)
    expect(screen.queryByText(/Ẩn vì là reader tag/)).not.toBeInTheDocument()
    expect(screen.getByText(/Hiện ra/)).toBeInTheDocument()
  })

  it('trả về sideInfo undefined khi không có biến nào sau khi lọc', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([])
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    const { result } = renderHook(() => useReviewerSide({ id: 't1', phaseId: 'p1' }, true))
    await waitFor(() => expect(workflowService.theses.submissions).toHaveBeenCalled())
    expect(result.current.sideInfo).toBeUndefined()
    expect(result.current.hideExplanation).toBe(false)
  })

  it('bỏ qua lỗi khi tải dữ liệu thất bại', async () => {
    vi.mocked(workflowService.core.roundSteps).mockRejectedValue(new Error('network'))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    const { result } = renderHook(() => useReviewerSide({ id: 't1', phaseId: 'p1' }, true))
    await waitFor(() => expect(workflowService.core.roundSteps).toHaveBeenCalled())
    expect(result.current.sideInfo).toBeUndefined()
  })
})
