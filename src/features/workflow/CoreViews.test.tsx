import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService } from '@/services/api/workflowService'
import { LecturerDirectoryView, OverdueView, RoundManagementView, StudentProposalView, WorkflowEditorView } from './CoreViews'
import type { User } from '@/features/auth/types'

vi.mock('@/services/api/workflowService', async () => {
  const actual = await vi.importActual<typeof import('@/services/api/workflowService')>('@/services/api/workflowService')
  return {
    ...actual,
    workflowService: {
      core: {
        overdue: vi.fn(), rounds: vi.fn(), lecturers: vi.fn(), years: vi.fn(), semesters: vi.fn(), templates: vi.fn(),
        lecturerCandidates: vi.fn(), addYear: vi.fn(), addSemester: vi.fn(), addRound: vi.fn(), updateRound: vi.fn(),
        addLecturer: vi.fn(), removeLecturer: vi.fn(), assign: vi.fn(), studentCandidates: vi.fn(), roundSteps: vi.fn(),
        steps: vi.fn(), draft: vi.fn(), saveSteps: vi.fn(), saveStepConfig: vi.fn(), publish: vi.fn(), windows: vi.fn().mockResolvedValue([]),
      },
      theses: { search: vi.fn(), create: vi.fn(), retryRegistration: vi.fn(), members: vi.fn(), feedback: vi.fn(), tasks: vi.fn(), history: vi.fn().mockResolvedValue([]) },
      documents: { list: vi.fn() },
    },
  }
})

vi.mock('./documentExport', () => ({ warmProposalPdf: vi.fn() }))
vi.mock('./ProposalWorkspace', () => ({ ProposalWorkspace: () => <div>ProposalWorkspaceStub</div> }))

const emptyPage = { content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 }

const student: User = { id: 's1', username: 'sv001', email: 'a@b.com', fullName: 'Sinh viên A', userType: 'STUDENT' }

describe('OverdueView', () => {
  afterEach(() => vi.clearAllMocks())

  it('hiển thị danh sách hồ sơ trễ hạn', async () => {
    vi.mocked(workflowService.core.overdue).mockResolvedValue([
      { id: 'o1', title: 'Đề tài A', student_name: 'Sinh viên A', lecturer_name: 'Giảng viên B', task_id: 'task1', task_name: 'Nộp báo cáo', due_date: '2024-01-01T00:00:00Z' },
    ])
    renderWithProviders(<OverdueView />)
    expect(await screen.findByText('Đề tài A')).toBeInTheDocument()
    expect(screen.getByText('Nộp báo cáo')).toBeInTheDocument()
  })

  it('hiển thị lỗi khi tải hồ sơ trễ hạn thất bại', async () => {
    vi.mocked(workflowService.core.overdue).mockRejectedValue(new Error('Không tải được'))
    renderWithProviders(<OverdueView />)
    expect(await screen.findByText('Không tải được')).toBeInTheDocument()
  })
})

describe('LecturerDirectoryView', () => {
  afterEach(() => vi.clearAllMocks())

  it('hiển thị thông báo khi chưa có đợt ĐATN đang mở', async () => {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([])
    renderWithProviders(<LecturerDirectoryView />)
    expect(await screen.findByText('Hiện chưa có đợt ĐATN đang mở')).toBeInTheDocument()
  })

  it('hiển thị danh sách giảng viên đang hoạt động của đợt', async () => {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([
      { id: 'r1', code: 'R1', name: 'Đợt 1', active: true, semester_id: 'sm1', semester_number: 1, academic_year_code: '2025-2026', registration_opens_at: '2026-01-01', registration_closes_at: '2026-02-01' },
    ])
    vi.mocked(workflowService.core.lecturers).mockResolvedValue([
      { id: 'rl1', round_id: 'r1', lecturer_id: 'l1', full_name: 'Giảng viên B', email: 'b@b.com', orientation: 'AI', active: true },
    ])
    renderWithProviders(<LecturerDirectoryView />)
    expect(await screen.findByText('Giảng viên B')).toBeInTheDocument()
  })
})

describe('RoundManagementView', () => {
  afterEach(() => vi.clearAllMocks())

  it('section=years: hiển thị danh sách năm học', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue([{ id: 'y1', code: '2025-2026', start_year: 2025, end_year: 2026, starts_on: '2025-09-01', ends_on: '2026-08-31' }])
    renderWithProviders(<RoundManagementView section="years" />)
    expect(await screen.findByText('2025-2026')).toBeInTheDocument()
  })

  it('section=rounds: chọn đợt hiển thị danh sách giảng viên và cho phép áp dụng quy trình', async () => {
    const roundRow = { id: 'r1', code: 'R1', name: 'Đợt 1', active: true, semester_id: 'sm1', semester_number: 1, academic_year_code: '2025-2026', registration_opens_at: '2026-01-01T00:00:00Z', registration_closes_at: '2026-02-01T00:00:00Z' }
    vi.mocked(workflowService.core.rounds).mockResolvedValue([roundRow])
    vi.mocked(workflowService.core.years).mockResolvedValue([])
    vi.mocked(workflowService.core.semesters).mockResolvedValue([])
    vi.mocked(workflowService.core.templates).mockResolvedValue([{ id: 'tpl1', name: 'Quy trình chuẩn', version: 1, status: 'PUBLISHED', process_definition_id: 'def1' }])
    vi.mocked(workflowService.core.lecturerCandidates).mockResolvedValue([])
    vi.mocked(workflowService.core.lecturers).mockResolvedValue([
      { id: 'rl1', round_id: 'r1', lecturer_id: 'l1', full_name: 'Giảng viên B', email: 'b@b.com', orientation: 'AI', active: true },
    ])
    const user = userEvent.setup()
    renderWithProviders(<RoundManagementView />, { permissions: ['ROUNDS_UPDATE', 'ROUNDS_CREATE'] })
    await user.click(await screen.findByRole('row', { name: /Chọn đợt Đợt 1/ }))
    expect(await screen.findByText('Giảng viên B')).toBeInTheDocument()
    const assignButton = screen.getByRole('button', { name: 'Lưu quy trình' })
    expect(assignButton).toBeDisabled()
    const templateSelect = screen.getByRole('combobox', { name: 'Quy trình áp dụng cho đợt' })
    await user.click(templateSelect)
    await user.click(await screen.findByText('Quy trình chuẩn (v1)'))
    await waitFor(() => expect(assignButton).toBeEnabled())
    await user.click(assignButton)
    await waitFor(() => expect(workflowService.core.assign).toHaveBeenCalledWith('r1', 'tpl1'))
  }, 20000)

  it('hiển thị lỗi khi tải đợt thất bại', async () => {
    vi.mocked(workflowService.core.rounds).mockRejectedValue(new Error('Lỗi tải đợt'))
    renderWithProviders(<RoundManagementView />)
    expect(await screen.findByText('Lỗi tải đợt')).toBeInTheDocument()
  })
})

describe('StudentProposalView', () => {
  afterEach(() => vi.clearAllMocks())

  it('hiển thị thông báo khi chưa có đợt ĐATN đang mở', async () => {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([])
    vi.mocked(workflowService.theses.search).mockResolvedValue(emptyPage)
    renderWithProviders(<StudentProposalView currentUser={student} />)
    expect(await screen.findByText('Hiện chưa có đợt ĐATN đang mở')).toBeInTheDocument()
  })

  it('hiển thị các trang đăng ký và báo lỗi khi bỏ trống trường bắt buộc ở trang đầu', async () => {
    const roundRow = {
      id: 'r1', code: 'R1', name: 'Đợt 1', active: true, semester_id: 'sm1', semester_number: 1, academic_year_code: '2025-2026',
      registration_opens_at: new Date(Date.now() - 86400000).toISOString(), registration_closes_at: new Date(Date.now() + 86400000).toISOString(),
    }
    vi.mocked(workflowService.core.rounds).mockResolvedValue([roundRow])
    vi.mocked(workflowService.theses.search).mockResolvedValue(emptyPage)
    vi.mocked(workflowService.core.lecturers).mockResolvedValue([{ id: 'rl1', round_id: 'r1', lecturer_id: 'l1', full_name: 'Giảng viên B', email: 'b@b.com', orientation: 'AI', active: true }])
    vi.mocked(workflowService.core.studentCandidates).mockResolvedValue([])
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([])
    const user = userEvent.setup()
    renderWithProviders(<StudentProposalView currentUser={student} />, { permissions: ['THESIS_CREATE'] })
    expect(await screen.findByText('Đợt ĐATN đang mở')).toBeInTheDocument()
    const nextButton = await screen.findByRole('button', { name: 'Tiếp tục' })
    await waitFor(() => expect(nextButton).toBeEnabled())
    await user.click(nextButton)
    expect(await screen.findByText('Vui lòng nhập Tên đề tài (tiếng Việt)')).toBeInTheDocument()
  }, 15000)

  it('đã đăng ký và đang chờ xác nhận hướng dẫn: xác nhận đăng ký giảng viên hướng dẫn', async () => {
    const roundRow = {
      id: 'r1', code: 'R1', name: 'Đợt 1', active: true, semester_id: 'sm1', semester_number: 1, academic_year_code: '2025-2026',
      registration_opens_at: new Date(Date.now() - 86400000).toISOString(), registration_closes_at: new Date(Date.now() + 86400000).toISOString(),
    }
    const registered = {
      id: 't1', title: 'Đề tài A', description: 'Mô tả', phaseId: 'r1', currentStatus: 'registerThesis',
      student: { id: 's1', fullName: 'Sinh viên A', username: 'sv001', userType: 'STUDENT' },
      lecturer: { id: 'l1', fullName: 'Giảng viên B', username: 'gv001', userType: 'LECTURER' },
    }
    vi.mocked(workflowService.core.rounds).mockResolvedValue([roundRow])
    vi.mocked(workflowService.theses.search).mockResolvedValue({ ...emptyPage, content: [registered], totalElements: 1 })
    vi.mocked(workflowService.core.lecturers).mockResolvedValue([])
    vi.mocked(workflowService.core.studentCandidates).mockResolvedValue([])
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([])
    vi.mocked(workflowService.theses.members).mockResolvedValue([])
    vi.mocked(workflowService.theses.feedback).mockResolvedValue([])
    vi.mocked(workflowService.theses.retryRegistration).mockResolvedValue({ ...registered, currentStatus: 'confirmGuidance' })
    const user = userEvent.setup()
    renderWithProviders(<StudentProposalView currentUser={student} />, { permissions: ['TASKS_UPDATE'] })
    const confirmButton = await screen.findByRole('button', { name: 'Xác nhận đăng ký giảng viên hướng dẫn' })
    await user.click(confirmButton)
    await waitFor(() => expect(workflowService.theses.retryRegistration).toHaveBeenCalledWith('t1'))
  }, 15000)
})

describe('WorkflowEditorView', () => {
  afterEach(() => vi.clearAllMocks())

  function setupTemplates() {
    vi.mocked(workflowService.core.templates).mockResolvedValue([{ id: 'tpl1', name: 'Quy trình chuẩn', version: 1, status: 'DRAFT' }])
    vi.mocked(workflowService.core.rounds).mockResolvedValue([])
    vi.mocked(workflowService.core.steps).mockResolvedValue([
      { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' },
      { step_key: 'reviewProposal', label: 'Khoa kiểm tra đề cương', sort_order: 2, kind: 'REVIEW', assignee_role: 'FACULTY_STAFF', reject_key: 'submitProposal' },
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([])
  }

  it('hiển thị danh sách bước của quy trình đã chọn', async () => {
    setupTemplates()
    renderWithProviders(<WorkflowEditorView />)
    expect(await screen.findByText('Nộp đề cương')).toBeInTheDocument()
    expect(screen.getByText('Khoa kiểm tra đề cương')).toBeInTheDocument()
    expect(screen.getByText('Phải duyệt')).toBeInTheDocument()
  })

  // Note: opening the "Form / mẫu" config modal for a step (its Form.List of fields with several
  // Form.Item[shouldUpdate] subscriptions re-rendering on every keystroke) was observed to make this
  // jsdom test run for minutes even without any interaction beyond the click that opens it, well past
  // any reasonable test timeout. That modal's own logic is therefore not covered here; the table of
  // steps itself (reviewer mode labels, phases, row actions) is covered by the test above.

  it('hiển thị lỗi khi tải quy trình thất bại', async () => {
    vi.mocked(workflowService.core.templates).mockRejectedValue(new Error('Không tải được quy trình'))
    renderWithProviders(<WorkflowEditorView />)
    expect(await screen.findByText('Không tải được quy trình')).toBeInTheDocument()
  })
})
