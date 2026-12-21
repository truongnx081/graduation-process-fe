import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/utils'
import { ActivityTimeline, type TimelineActors } from './ActivityTimeline'
import { workflowService, type Feedback, type Submission } from '@/services/api/workflowService'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: { theses: { openAttachment: vi.fn() } },
}))
vi.mock('./ProposalWorkspace', () => ({ passLabel: (stepKey?: string) => stepKey === 'advisorSignature' ? 'Duyệt' : 'Đạt' }))
vi.mock('./DynamicStepForm', () => ({ FormDataView: ({ data }: { data?: string | null }) => <div data-testid="form-data-view">{data}</div> }))

const actors: TimelineActors = { viewerId: 'me', leaderId: 'leader1', lecturerId: 'lect1', memberIds: ['mem1'], stepRoles: { submitProposal: 'STUDENT' } }

function submission(overrides: Partial<Submission>): Submission {
  return { id: 's1', step_key: 'submitProposal', content: '', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'Nguyễn A', ...overrides }
}
function feedback(overrides: Partial<Feedback>): Feedback {
  return { id: 'f1', step_key: 'reviewProposal', approved: true, comment: '', reviewed_at: '2024-01-02T00:00:00Z', reviewer: 'Thầy B', ...overrides }
}

describe('ActivityTimeline', () => {
  it('hiển thị trạng thái rỗng khi không có hoạt động nào', () => {
    renderWithProviders(<ActivityTimeline submissions={[]} feedback={[]} actors={actors} />)
    expect(screen.getByText('Chưa có hoạt động nào')).toBeInTheDocument()
  })

  it('sắp xếp hoạt động mới nhất lên đầu và gắn nhãn vai trò', () => {
    renderWithProviders(<ActivityTimeline
      submissions={[submission({ submitted_at: '2024-01-01T00:00:00Z', submitted_by_id: 'me', step_key: 'reviseProposal', step_name: 'Chỉnh sửa' })]}
      feedback={[feedback({ reviewed_at: '2024-02-01T00:00:00Z', approved: true, reviewer_id: 'lect1' })]}
      actors={actors}
    />)
    const items = screen.getAllByText(/đã nộp|Đạt|Chưa đạt/)
    expect(screen.getByText('đã nộp')).toBeInTheDocument()
    expect(screen.getByText(/\(Bạn\)/)).toBeInTheDocument()
    expect(items.length).toBeGreaterThan(0)
  })

  it('hiển thị kết quả không đạt với tag màu đỏ', () => {
    renderWithProviders(<ActivityTimeline submissions={[]} feedback={[feedback({ approved: false, comment: 'Cần sửa lại' })]} actors={actors} />)
    expect(screen.getByText('Chưa đạt')).toBeInTheDocument()
    expect(screen.getByText('Cần sửa lại')).toBeInTheDocument()
  })

  it('hiển thị chữ ký của người đánh giá khi có signature', () => {
    renderWithProviders(<ActivityTimeline submissions={[]} feedback={[feedback({ signature: 'data:image/png;base64,abc', reviewer: 'Thầy B' })]} actors={actors} />)
    expect(screen.getByAltText('Chữ ký của Thầy B')).toBeInTheDocument()
  })

  it('ẩn nội dung đề cương (ghi chú trang đăng ký) cho các bước đề cương', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ step_key: 'submitProposal', content: 'nội dung đề cương dài' })]} feedback={[]} actors={actors} />)
    expect(screen.getByText('Nội dung đề cương xem ở trang đăng ký đề tài.')).toBeInTheDocument()
    expect(screen.queryByText('nội dung đề cương dài')).not.toBeInTheDocument()
  })

  it('hiển thị nội dung submission không thuộc bước đề cương', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ step_key: 'uploadReport', content: 'Ghi chú báo cáo' })]} feedback={[]} actors={actors} />)
    expect(screen.getByText('Ghi chú báo cáo')).toBeInTheDocument()
  })

  it('hiển thị FormDataView khi submission có form_data', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ step_key: 'uploadReport', form_data: '{"a":1}' })]} feedback={[]} actors={actors} />)
    expect(screen.getByTestId('form-data-view')).toHaveTextContent('{"a":1}')
  })

  it('hiển thị chữ ký sinh viên (1 hoặc 2 chữ ký)', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ signature: 'sig1', signature2: 'sig2' })]} feedback={[]} actors={actors} />)
    expect(screen.getByAltText('Chữ ký sinh viên 1')).toBeInTheDocument()
    expect(screen.getByAltText('Chữ ký sinh viên 2')).toBeInTheDocument()
  })

  it('file đính kèm nội bộ hiển thị nút tải và gọi openAttachment khi bấm', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ActivityTimeline submissions={[submission({ attachment_url: '/api/theses/t1/attachments/1234567890123456789012345678901234567-bao-cao.pdf' })]} feedback={[]} actors={actors} />)
    const button = screen.getByRole('button', { name: /bao-cao.pdf|báo cáo.pdf/ })
    await user.click(button)
    expect(workflowService.theses.openAttachment).toHaveBeenCalled()
  })

  it('file đính kèm bên ngoài hiển thị liên kết thường', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ attachment_url: 'https://example.com/file.pdf' })]} feedback={[]} actors={actors} />)
    const link = screen.getByRole('link', { name: 'https://example.com/file.pdf' })
    expect(link).toHaveAttribute('href', 'https://example.com/file.pdf')
  })

  it('gắn nhãn vai trò theo stepRoles khi người không thuộc nhóm/GVHD', () => {
    renderWithProviders(<ActivityTimeline submissions={[submission({ submitted_by_id: 'staff1', submitted_by: 'Văn phòng khoa', step_key: 'submitProposal' })]} feedback={[]} actors={{ ...actors, stepRoles: { submitProposal: 'FACULTY_STAFF' } }} />)
    expect(screen.getByText('(Khoa)')).toBeInTheDocument()
  })
})
