import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { renderHook, waitFor } from '@testing-library/react'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type Submission, type Thesis } from '@/services/api/workflowService'
import { SubmittedContentModal, useSubmittedStep, type SubmittedStep } from './SubmittedContent'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    core: { roundSteps: vi.fn() },
    theses: { members: vi.fn(), submissions: vi.fn() },
    documents: { list: vi.fn() },
  },
}))

vi.mock('./documentExport', () => ({
  exportDocument: vi.fn().mockResolvedValue(undefined),
}))

const thesis: Thesis = { id: 't1', title: 'Đề tài A', titleEn: 'Topic A', description: '', phaseId: 'ph1', lecturer: { id: 'l1', fullName: 'Nguyễn Văn Giáo', username: 'gv1' } }

beforeEach(() => {
  vi.mocked(workflowService.core.roundSteps).mockResolvedValue([])
  vi.mocked(workflowService.theses.members).mockResolvedValue([])
  vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
  vi.mocked(workflowService.documents.list).mockResolvedValue([])
})

afterEach(() => vi.restoreAllMocks())

describe('useSubmittedStep', () => {
  it('tải cấu hình bước, bạn cùng nhóm và danh sách mẫu khi enabled', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', config: JSON.stringify({ documents: [{ code: 'DECUONG' }], defaultDocument: 'DECUONG' }) },
    ])
    vi.mocked(workflowService.theses.members).mockResolvedValue([
      { userId: 's1', thesisId: 't1', user: { id: 's1', fullName: 'Sinh viên 1', username: 'sv1' } },
      { userId: 's2', thesisId: 't1', user: { id: 's2', fullName: 'Sinh viên 2', username: 'sv2' } },
    ])
    vi.mocked(workflowService.documents.list).mockResolvedValue([{ code: 'DECUONG', name: 'Đề cương', file_name: 'a.docx', is_default: true }])
    const { result } = renderHook(() => useSubmittedStep({ ...thesis, student: { id: 's1', fullName: 'Sinh viên 1', username: 'sv1' } }, true, false))
    await waitFor(() => expect(result.current.partner).toBe('Sinh viên 2'))
    expect(result.current.choices).toEqual([{ value: 'DECUONG', label: 'Đề cương' }])
  })

  it('không tải gì khi enabled=false', () => {
    const { result } = renderHook(() => useSubmittedStep(thesis, false, false))
    expect(result.current.config).toBeNull()
    expect(workflowService.core.roundSteps).not.toHaveBeenCalled()
  })

  it('lọc mẫu giải trình khi hasExplanation=false', async () => {
    vi.mocked(workflowService.core.roundSteps).mockResolvedValue([
      { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', config: JSON.stringify({ documents: [{ code: 'DECUONG' }, { code: 'GIAITRINH_1', students: 1 }] }) },
    ])
    const { result } = renderHook(() => useSubmittedStep(thesis, true, false))
    await waitFor(() => expect(result.current.config).not.toBeNull())
    expect(result.current.choices.map(c => c.value)).toEqual(['DECUONG'])
  })

  it('dùng cấu hình/field mặc định khi bước không có config', async () => {
    const { result } = renderHook(() => useSubmittedStep(thesis, true, true))
    await waitFor(() => expect(workflowService.theses.members).toHaveBeenCalled())
    expect(result.current.config).toBeNull()
    expect(result.current.choices.map(c => c.value).sort()).toEqual(['DECUONG', 'GIAITRINH_1'].sort())
  })
})

const stepFor = (config: SubmittedStep['config'], variables: SubmittedStep['variables'] = []): SubmittedStep => ({ config, partner: 'Bạn B', choices: [{ value: 'DECUONG', label: 'Đề cương' }], variables })

describe('SubmittedContentModal', () => {
  it('hiển thị các trường mặc định khi step không có config', () => {
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="<p>Trình bày chi tiết nội dung</p>" step={stepFor(null)} onClose={vi.fn()} onViewFile={vi.fn()} />)
    expect(screen.getByText('Tên đề tài (tiếng Việt)')).toBeInTheDocument()
    expect(screen.getByText('Đề tài A')).toBeInTheDocument()
    expect(screen.getByText('Tên đề tài (tiếng Anh)')).toBeInTheDocument()
    expect(screen.getByText('Topic A')).toBeInTheDocument()
    expect(screen.getByText('Giảng viên hướng dẫn')).toBeInTheDocument()
    expect(screen.getByText('Nguyễn Văn Giáo')).toBeInTheDocument()
    expect(screen.getByText('Sinh viên cùng nhóm')).toBeInTheDocument()
    expect(screen.getByText('Bạn B')).toBeInTheDocument()
    expect(screen.getByText('Nội dung đề cương')).toBeInTheDocument()
    expect(screen.getByText('Trình bày chi tiết nội dung')).toBeInTheDocument()
  })

  it('hiển thị trường tùy biến theo config và biến đã nộp', () => {
    const config = { fields: [{ label: 'Ghi chú thêm', tag: 'note', type: 'text' as const }] }
    const step = stepFor(config, [{ tag: 'note', value: 'Ghi chú nội dung', type: 'text', stepKey: 'submitProposal' }])
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="" step={step} onClose={vi.fn()} onViewFile={vi.fn()} />)
    expect(screen.getByText('Ghi chú thêm')).toBeInTheDocument()
    expect(screen.getByText('Ghi chú nội dung')).toBeInTheDocument()
  })

  it('tách trường theo trang khi config có nhiều pages', () => {
    const config = { pages: ['Trang 1', 'Trang 2'], fields: [{ label: 'Tên đề tài (tiếng Việt)', tag: 'title', type: 'text' as const, page: 1 }, { label: 'Nội dung đề cương', tag: 'content', type: 'richtext' as const, page: 2 }] }
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="<p>abc</p>" step={stepFor(config)} onClose={vi.fn()} onViewFile={vi.fn()} />)
    expect(screen.getByText('Trang 1')).toBeInTheDocument()
    expect(screen.getByText('Trang 2')).toBeInTheDocument()
  })

  it('nút Xem file/Xuất file bị vô hiệu khi không có choices', () => {
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="" step={{ ...stepFor(null), choices: [] }} onClose={vi.fn()} onViewFile={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Xem file' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Xuất file' })).toBeDisabled()
  })

  it('bấm Xem file gọi onViewFile', async () => {
    const user = userEvent.setup()
    const onViewFile = vi.fn()
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="" step={stepFor(null)} onClose={vi.fn()} onViewFile={onViewFile} />)
    await user.click(screen.getByRole('button', { name: 'Xem file' }))
    expect(onViewFile).toHaveBeenCalled()
  })

  it('xuất file qua menu Xuất file gọi exportDocument với định dạng đúng', async () => {
    const { exportDocument } = await import('./documentExport')
    const user = userEvent.setup()
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="" step={stepFor(null)} onClose={vi.fn()} onViewFile={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Xuất file' }))
    const item = await screen.findByText('Đề cương (Word)')
    await user.click(item)
    await waitFor(() => expect(exportDocument).toHaveBeenCalledWith('t1', 'DECUONG', 'docx'))
  })

  it('bấm Đóng gọi onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithProviders(<SubmittedContentModal open thesis={thesis} content="" step={stepFor(null)} onClose={onClose} onViewFile={vi.fn()} />)
    // The modal's own "×" close icon is also labelled "Đóng" via the vi_VN locale; target the footer's primary button instead.
    const closeButton = screen.getAllByRole('button', { name: 'Đóng' }).find(button => button.classList.contains('ant-btn-primary'))!
    await user.click(closeButton)
    expect(onClose).toHaveBeenCalled()
  })
})
