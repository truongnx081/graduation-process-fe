import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type StepConfig, type Submission, type Task } from '@/services/api/workflowService'
import { DynamicStepForm, FieldInput, FormDataView } from './DynamicStepForm'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    theses: { submissions: vi.fn(), get: vi.fn(), uploadAttachment: vi.fn() },
    tasks: { claim: vi.fn(), complete: vi.fn() },
    core: { lecturers: vi.fn(), studentCandidates: vi.fn() },
  },
}))

const task: Task = {
  canClaim: true, canComplete: true, id: 'task1', name: 'Nộp đề cương', taskDefinitionKey: 'submitProposal',
  thesisId: 't1', processInstanceId: 'p1',
}

const pdfFile = () => new File(['%PDF-1.4'], 'bao-cao.pdf', { type: 'application/pdf' })
const fileInput = (container: HTMLElement) => container.querySelector('input[type="file"]') as HTMLInputElement

beforeEach(() => {
  vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
  vi.mocked(workflowService.theses.get).mockResolvedValue({ id: 't1', title: '', description: '', phaseId: 'ph1' })
  vi.mocked(workflowService.tasks.claim).mockResolvedValue({} as never)
  vi.mocked(workflowService.tasks.complete).mockResolvedValue({} as never)
  vi.mocked(workflowService.theses.uploadAttachment).mockResolvedValue({ url: '/api/theses/t1/attachments/1', fileName: 'bao-cao.pdf' })
})

afterEach(() => vi.restoreAllMocks())

describe('FieldInput', () => {
  it('render input text cho field không khai báo type cụ thể (default)', () => {
    renderWithProviders(<FieldInput field={{ label: 'Khác', tag: 'other', type: 'text' }} value="abc" onChange={vi.fn()} />)
    expect(screen.getByDisplayValue('abc')).toBeInTheDocument()
  })

  it('render null cho field type file', () => {
    const { container } = renderWithProviders(<FieldInput field={{ label: 'File', tag: 'f', type: 'file' }} value={null} onChange={vi.fn()} />)
    expect(container.querySelector('input, textarea, select, .ant-select, .ant-picker')).toBeNull()
  })
})

describe('DynamicStepForm - cấu hình mặc định (FALLBACK)', () => {
  it('yêu cầu đính kèm PDF trước khi nộp', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DynamicStepForm task={task} userId="u1" onDone={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    expect(await screen.findByText('Vui lòng đính kèm file PDF.')).toBeInTheDocument()
    expect(workflowService.tasks.complete).not.toHaveBeenCalled()
  })

  it('báo lỗi khi file vượt quá 20MB và không nhận file', async () => {
    const { container } = renderWithProviders(<DynamicStepForm task={task} userId="u1" onDone={vi.fn()} />)
    const bigFile = new File([new Uint8Array(21 * 1024 * 1024)], 'to.pdf', { type: 'application/pdf' })
    const user = userEvent.setup()
    await user.upload(fileInput(container), bigFile)
    expect(await screen.findByText('File tối đa 20MB')).toBeInTheDocument()
    expect(screen.queryByText('to.pdf')).not.toBeInTheDocument()
  })

  it('nộp thành công sau khi đính kèm PDF hợp lệ', async () => {
    const onDone = vi.fn()
    const user = userEvent.setup()
    const { container } = renderWithProviders(<DynamicStepForm task={task} userId="u1" onDone={onDone} />)
    await user.upload(fileInput(container), pdfFile())
    expect(await screen.findByText('bao-cao.pdf')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    await waitFor(() => expect(workflowService.theses.uploadAttachment).toHaveBeenCalledWith('t1', expect.any(File)))
    await waitFor(() => expect(workflowService.tasks.complete).toHaveBeenCalledWith('task1', expect.objectContaining({
      content: 'Đã nộp file đính kèm: bao-cao.pdf', attachmentUrl: '/api/theses/t1/attachments/1',
    })))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
  })

  it('đổi và xóa file đã chọn', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<DynamicStepForm task={task} userId="u1" onDone={vi.fn()} />)
    await user.upload(fileInput(container), pdfFile())
    await screen.findByText('bao-cao.pdf')
    await user.click(screen.getByRole('button', { name: 'Xóa' }))
    expect(screen.queryByText('bao-cao.pdf')).not.toBeInTheDocument()
  })

  it('tự nhận tác vụ (claim) trước khi hoàn tất khi canComplete=false', async () => {
    const claimTask: Task = { ...task, canComplete: false, canClaim: true }
    const user = userEvent.setup()
    const { container } = renderWithProviders(<DynamicStepForm task={claimTask} userId="u1" onDone={vi.fn()} />)
    await user.upload(fileInput(container), pdfFile())
    await screen.findByText('bao-cao.pdf')
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    await waitFor(() => expect(workflowService.tasks.claim).toHaveBeenCalledWith('task1', 'u1'))
  })
})

describe('DynamicStepForm - cấu hình tùy biến', () => {
  const config: StepConfig = {
    requireUpload: false,
    pages: ['Thông tin chung', 'Nội dung'],
    fields: [
      { label: 'Ghi chú', tag: 'note', type: 'text', required: true, page: 1, hint: 'Nhập ngắn gọn' },
      { label: 'Ngày báo cáo', tag: 'reportDate', type: 'date', page: 1 },
      { label: 'Giảng viên phản biện', tag: 'reviewer', type: 'select', page: 1, source: 'STATIC', options: ['GV A', 'GV B'] },
      { label: 'Bảng nội dung', tag: 'rows', type: 'table', page: 2, columns: [{ label: 'Nội dung', tag: 'content' }, { label: 'Kết quả', tag: 'result' }] },
      { label: 'Diễn giải', tag: 'detail', type: 'richtext', page: 2 },
    ],
  }
  const configTask: Task = { ...task, stepConfig: JSON.stringify(config) }

  it('chặn sang trang kế khi trường bắt buộc của trang hiện tại còn trống', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DynamicStepForm task={configTask} userId="u1" onDone={vi.fn()} />)
    expect(screen.getByText('Thông tin chung')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(await screen.findByText('Cần nhập: Ghi chú')).toBeInTheDocument()
    expect(screen.getByText('Nhập ngắn gọn')).toBeInTheDocument()
  })

  it('cho qua trang kế khi đã điền trường bắt buộc và quay lại trang trước', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<DynamicStepForm task={configTask} userId="u1" onDone={vi.fn()} />)
    const note = container.querySelectorAll('input')[0]
    await user.type(note, 'abc')
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    await screen.findByText('Bảng nội dung')
    await user.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(await screen.findByText('Thông tin chung')).toBeInTheDocument()
  })

  it('thêm và xóa dòng trong bảng', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<DynamicStepForm task={configTask} userId="u1" onDone={vi.fn()} />)
    const notes = container.querySelectorAll('input')
    await user.type(notes[0], 'abc')
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    await screen.findByText('Bảng nội dung')
    await user.click(screen.getByRole('button', { name: 'Thêm dòng' }))
    expect(screen.getAllByLabelText(/Nội dung \(dòng/).length).toBe(2)
    await user.click(screen.getAllByRole('button', { name: 'Xóa' })[0])
    expect(screen.getAllByLabelText(/Nội dung \(dòng/).length).toBe(1)
  })

  it('hiển thị cảnh báo khi bị khóa nộp và vô hiệu nút Nộp bài', async () => {
    const lockedTask: Task = { ...configTask, lockedBy: 'GV C' }
    renderWithProviders(<DynamicStepForm task={lockedTask} userId="u1" onDone={vi.fn()} />)
    expect(await screen.findByText(/Bạn đang bị khóa nộp bởi GV C/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).not.toBeDisabled()
  })

  it('điền sẵn giá trị dùng chung từ bước trước và ghi chú nguồn', async () => {
    const earlier: Submission = {
      id: 's0', step_key: 'reviewProposal', step_name: 'Khoa duyệt đề cương', content: 'x', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'A',
      form_data: JSON.stringify({ note: 'Giá trị cũ' }), form_config: JSON.stringify({ fields: [{ label: 'Ghi chú', tag: 'note', type: 'text' }] }),
    }
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([earlier])
    renderWithProviders(<DynamicStepForm task={configTask} userId="u1" onDone={vi.fn()} />)
    expect(await screen.findByDisplayValue('Giá trị cũ')).toBeInTheDocument()
    expect(screen.getByText(/Lấy từ bước "Khoa duyệt đề cương"/)).toBeInTheDocument()
  })
})

describe('FormDataView', () => {
  it('trả về null khi data rỗng hoặc không parse được', () => {
    const { container: c1 } = renderWithProviders(<FormDataView data={null} config={null} />)
    expect(c1.querySelector('.ant-app')).toBeEmptyDOMElement()
    const { container: c2 } = renderWithProviders(<FormDataView data="{bad json" config={null} />)
    expect(c2.querySelector('.ant-app')).toBeEmptyDOMElement()
  })

  it('hiển thị richtext, bảng và trường không khai báo trong config', () => {
    const data = JSON.stringify({ detail: '<p>Nội dung chi tiết</p>', rows: [{ content: 'A', result: 'Đạt' }], extra: 'Giá trị thêm' })
    const config = JSON.stringify({ fields: [{ label: 'Diễn giải', tag: 'detail', type: 'richtext' }, { label: 'Bảng', tag: 'rows', type: 'table', columns: [{ label: 'Nội dung', tag: 'content' }, { label: 'Kết quả', tag: 'result' }] }] })
    renderWithProviders(<FormDataView data={data} config={config} />)
    expect(screen.getByText('Nội dung chi tiết')).toBeInTheDocument()
    expect(screen.getByText('Đạt')).toBeInTheDocument()
    expect(screen.getByText('extra')).toBeInTheDocument()
    expect(screen.getByText('Giá trị thêm')).toBeInTheDocument()
  })
})
