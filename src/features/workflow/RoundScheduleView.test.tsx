import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService } from '@/services/api/workflowService'
import { notificationService } from '@/services/api/notificationService'
import { RoundScheduleView } from './RoundScheduleView'

vi.mock('@/services/api/workflowService', async () => {
  const actual = await vi.importActual<typeof import('@/services/api/workflowService')>('@/services/api/workflowService')
  return {
    ...actual,
    workflowService: {
      core: {
        rounds: vi.fn(), roundSteps: vi.fn(), windows: vi.fn(), mailCampaigns: vi.fn(), mailDeliveries: vi.fn(),
        notificationStudents: vi.fn(), saveNotificationStudents: vi.fn(), saveWindow: vi.fn(),
        scheduleMail: vi.fn(), previewMail: vi.fn(), cancelMail: vi.fn(),
      },
    },
  }
})

vi.mock('@/services/api/notificationService', async () => {
  const actual = await vi.importActual<typeof import('@/services/api/notificationService')>('@/services/api/notificationService')
  return { ...actual, notificationService: { campaignTemplates: vi.fn(), overviewTemplate: vi.fn() } }
})

const round = (overrides: Partial<import('@/services/api/workflowService').Round> = {}) => ({
  id: 'r1', code: 'R1', name: 'Đợt 1 - 2026', active: true, semester_id: 'sm1', semester_number: 1, academic_year_code: '2025-2026',
  registration_opens_at: '2026-01-01T00:00:00Z', registration_closes_at: '2026-02-01T00:00:00Z',
  ...overrides,
})

describe('RoundScheduleView', () => {
  afterEach(() => vi.clearAllMocks())

  it('hiển thị thông báo khi chưa có đợt ĐATN', async () => {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([])
    renderWithProviders(<RoundScheduleView />)
    expect(await screen.findByText('Chưa có đợt ĐATN. Hãy tạo đợt tại mục Các đợt ĐATN.')).toBeInTheDocument()
  })

  it('hiển thị lỗi khi tải đợt thất bại', async () => {
    vi.mocked(workflowService.core.rounds).mockRejectedValue(new Error('Không tải được'))
    renderWithProviders(<RoundScheduleView />)
    expect(await screen.findByText('Không tải được')).toBeInTheDocument()
  })

  it('chọn đợt đang mở theo mặc định và hiển thị chi tiết đợt', async () => {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([round({ id: 'r0', active: false, name: 'Đợt cũ' }), round()])
    vi.mocked(workflowService.core.windows).mockResolvedValue([])
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([{ step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' }])
    vi.mocked(workflowService.core.mailCampaigns).mockResolvedValue([])
    vi.mocked(workflowService.core.mailDeliveries).mockResolvedValue([])
    renderWithProviders(<RoundScheduleView />)
    expect(await screen.findByText('Đang mở')).toBeInTheDocument()
    expect(screen.getByText('Nộp đề cương')).toBeInTheDocument()
  })
})

describe('RoundScheduleDetails', () => {
  afterEach(() => vi.clearAllMocks())

  function setup({ windows = [], campaigns = [], deliveries = [] }: { windows?: unknown[]; campaigns?: unknown[]; deliveries?: unknown[] } = {}) {
    vi.mocked(workflowService.core.rounds).mockResolvedValue([round()])
    vi.mocked(workflowService.core.windows).mockResolvedValue(windows as never)
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([{ step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' }])
    vi.mocked(workflowService.core.mailCampaigns).mockResolvedValue(campaigns as never)
    vi.mocked(workflowService.core.mailDeliveries).mockResolvedValue(deliveries as never)
  }

  it('hiển thị trạng thái "Chưa thiết lập" khi bước chưa có mốc thời gian', async () => {
    setup()
    renderWithProviders(<RoundScheduleView />, { permissions: ['SCHEDULE_UPDATE', 'SCHEDULE_CREATE'] })
    expect(await screen.findByText('Chưa thiết lập')).toBeInTheDocument()
  })

  it('hiển thị trạng thái "Đã thiết lập" khi bước đã có mốc thời gian', async () => {
    setup({ windows: [{ id: 'w1', round_id: 'r1', step_key: 'submitProposal', opens_at: '2026-01-05T00:00:00Z', closes_at: '2026-01-20T00:00:00Z' }] })
    renderWithProviders(<RoundScheduleView />, { permissions: ['SCHEDULE_UPDATE', 'SCHEDULE_CREATE'] })
    expect(await screen.findByText('Đã thiết lập')).toBeInTheDocument()
  })

  it('chuyển sang tab Thông báo email và mở form soạn thông báo mới', async () => {
    setup({ campaigns: [{ id: 'c1', subject: 'Thông báo mở đăng ký', message: '<p>Nội dung</p>', scheduled_at: '2026-01-10T00:00:00Z', status: 'SCHEDULED', recipient_count: 5, created_at: '2026-01-01T00:00:00Z', audience: 'STUDENT', priority: 'NORMAL' }] })
    vi.mocked(notificationService.campaignTemplates).mockResolvedValue([])
    const user = userEvent.setup()
    renderWithProviders(<RoundScheduleView />, { permissions: ['SCHEDULE_UPDATE', 'SCHEDULE_CREATE'] })
    await screen.findByText('Chưa thiết lập')
    await user.click(screen.getByRole('tab', { name: 'Thông báo email' }))
    expect(await screen.findByText('Thông báo mở đăng ký')).toBeInTheDocument()
    expect(screen.getByText('Đang chờ')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tạo thông báo' }))
    expect(await screen.findByText('Soạn thông báo')).toBeInTheDocument()
  }, 20000)

  it('hiển thị lịch sử gửi với trạng thái gửi thất bại', async () => {
    setup({ deliveries: [{ id: 'd1', recipient_email: 'a@b.com', subject: 'Nhắc hạn', status: 'FAILED', attempts: 2, created_at: '2026-01-01T00:00:00Z', last_error: 'SMTP timeout' }] })
    const user = userEvent.setup()
    renderWithProviders(<RoundScheduleView />, { permissions: ['SCHEDULE_UPDATE', 'SCHEDULE_CREATE'] })
    await screen.findByText('Chưa thiết lập')
    await user.click(screen.getByRole('tab', { name: 'Thông báo email' }))
    await user.click(screen.getByRole('tab', { name: 'Lịch sử gửi' }))
    expect(await screen.findByText('Gửi thất bại')).toBeInTheDocument()
    expect(screen.getByText('SMTP timeout')).toBeInTheDocument()
  })

  it('mở danh sách sinh viên nhận thông báo', async () => {
    setup()
    vi.mocked(workflowService.core.notificationStudents).mockResolvedValue([
      { id: 'u1', username: 'sv001', full_name: 'Nguyễn Văn A', email: 'a@b.com', status: 'ACTIVE', selected: true },
    ])
    const user = userEvent.setup()
    renderWithProviders(<RoundScheduleView />, { permissions: ['SCHEDULE_CREATE'] })
    await screen.findByText('Chưa thiết lập')
    await user.click(screen.getByRole('button', { name: 'Sinh viên nhận thông báo' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Nguyễn Văn A')).toBeInTheDocument()
  })
})
