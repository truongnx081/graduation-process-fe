import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type Feedback, type Thesis, type WorkflowStep } from '@/services/api/workflowService'
import { RegistrationOverview } from './RegistrationOverview'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    core: { windows: vi.fn() },
    theses: { history: vi.fn(), submissions: vi.fn() },
  },
}))

vi.mock('./documentExport', () => ({
  exportThesisDocument: vi.fn().mockResolvedValue(undefined),
  previewThesisDocument: vi.fn().mockResolvedValue(new Blob(['x'])),
}))

const steps: WorkflowStep[] = [
  { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' },
  { step_key: 'reviewProposal', label: 'Khoa duyệt đề cương', sort_order: 2, kind: 'REVIEW', assignee_role: 'FACULTY_STAFF' },
  { step_key: 'midtermReport', label: 'Báo cáo giữa kỳ', sort_order: 3, kind: 'SUBMIT', assignee_role: 'STUDENT' },
]

const baseThesis: Thesis = {
  id: 't1', title: 'Hệ thống quản lý đồ án', description: 'Nội dung đề cương ban đầu', phaseId: 'phase1',
}

beforeEach(() => {
  vi.mocked(workflowService.core.windows).mockResolvedValue([])
  vi.mocked(workflowService.theses.history).mockResolvedValue([])
  vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn().mockReturnValue('blob://x'), revokeObjectURL: vi.fn() })
})

afterEach(() => vi.unstubAllGlobals())

describe('RegistrationOverview', () => {
  it('hiển thị trạng thái "Chưa bắt đầu" khi đồ án chưa có process instance', async () => {
    renderWithProviders(<RegistrationOverview thesis={baseThesis} steps={steps} />)
    expect(await screen.findAllByText('Chưa bắt đầu')).not.toHaveLength(0)
    expect(screen.getByText('Hệ thống quản lý đồ án')).toBeInTheDocument()
  })

  it('hiển thị việc cần làm khi tới lượt sinh viên', async () => {
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'submitProposal' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Việc cần làm: Nộp đề cương')).toBeInTheDocument()
  })

  it('hiển thị đang chờ vai trò khác khi chưa tới lượt viewer', async () => {
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'reviewProposal' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Đang chờ Khoa: Khoa duyệt đề cương')).toBeInTheDocument()
  })

  it('hiển thị đã hoàn thành khi currentStatus là COMPLETED', async () => {
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'COMPLETED' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} />)
    expect(await screen.findByText('Đồ án đã hoàn thành')).toBeInTheDocument()
    expect(screen.getAllByText('Đã hoàn thành').length).toBeGreaterThan(0)
  })

  it('hiển thị cảnh báo khi giảng viên từ chối hướng dẫn, kèm nhận xét', async () => {
    const thesis: Thesis = { ...baseThesis, currentStatus: 'GUIDANCE_REJECTED', guidanceComment: '<p>Không đủ điều kiện</p>' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} />)
    expect(await screen.findByText('Giảng viên đã từ chối nhận hướng dẫn')).toBeInTheDocument()
    expect(screen.getByText('Không đủ điều kiện')).toBeInTheDocument()
  })

  it('hiển thị quá hạn khi bước hiện tại đã qua closes_at', async () => {
    vi.mocked(workflowService.core.windows).mockResolvedValue([
      { id: 'w1', round_id: 'r1', step_key: 'midtermReport', opens_at: '2020-01-01', closes_at: '2020-01-02' },
    ])
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'midtermReport' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} />)
    expect(await screen.findAllByText('Quá hạn')).not.toHaveLength(0)
    expect(screen.getByText(/Bước này đã quá hạn từ/)).toBeInTheDocument()
  })

  it('hiển thị yêu cầu chỉnh sửa khi có phản hồi chưa đạt và bước hiện tại là của sinh viên', async () => {
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'submitProposal' }
    const lastFeedback: Feedback = { id: 'f1', step_key: 'reviewProposal', step_name: 'Khoa duyệt đề cương', approved: false, comment: 'Sửa lại', reviewed_at: '2024-01-01', reviewer: 'Nguyễn Văn B' }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} lastFeedback={lastFeedback} viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Khoa duyệt đề cương: cần chỉnh sửa')).toBeInTheDocument()
    expect(screen.getByText(/Nguyễn Văn B yêu cầu chỉnh sửa/)).toBeInTheDocument()
  })

  it('hiển thị thông tin đăng ký: đề tài, giảng viên, thành viên nhóm', async () => {
    const thesis: Thesis = {
      ...baseThesis, titleEn: 'Graduation management system',
      lecturer: { id: 'l1', fullName: 'Trần Thị C', username: 'gv01' },
      student: { id: 's1', fullName: 'Lê Văn D', username: 'sv01' },
    }
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} roundName="Đợt 1" roundActive members={[{ userId: 's1', thesisId: 't1', user: { id: 's1', fullName: 'Lê Văn D', username: 'sv01' } }]} />)
    expect(await screen.findByText('Graduation management system')).toBeInTheDocument()
    expect(screen.getByText('Trần Thị C')).toBeInTheDocument()
    expect(screen.getByText('Lê Văn D (sv01)')).toBeInTheDocument()
    expect(screen.getByText(/Đang mở/)).toBeInTheDocument()
  })

  it('mở popup xem nội dung đề cương khi bấm nút', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RegistrationOverview thesis={baseThesis} steps={steps} />)
    await user.click(screen.getByRole('button', { name: /Xem nội dung đề cương/ }))
    expect(await screen.findByText('Đề cương: Hệ thống quản lý đồ án')).toBeInTheDocument()
  })

  it('tải lịch sử các bước đã qua khi mở collapse', async () => {
    vi.mocked(workflowService.theses.history).mockResolvedValue([
      { activityId: 'submitProposal', activityType: 'userTask', endTime: '2024-01-01T00:00:00Z' },
    ])
    const thesis: Thesis = { ...baseThesis, processInstanceId: 'p1', currentStatus: 'midtermReport' }
    const user = userEvent.setup()
    renderWithProviders(<RegistrationOverview thesis={thesis} steps={steps} />)
    const header = await screen.findByText(/Các bước đã qua/)
    await user.click(header)
    await waitFor(() => expect(workflowService.theses.history).toHaveBeenCalledWith('t1'))
    expect(await within(document.body).findByText('Nộp đề cương')).toBeInTheDocument()
  })
})
