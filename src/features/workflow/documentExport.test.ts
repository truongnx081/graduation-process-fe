import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  templateCode, fillTemplate, warmProposalPdf, previewThesisDocument, previewDocument, previewTemplateFile,
  downloadTemplate, exportDocument, exportThesisDocument,
} from './documentExport'
import { workflowService, type Thesis, type Submission, type Feedback, type ThesisMember, type Round } from '@/services/api/workflowService'
import { docxBlobToPdf } from './docxToPdf'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    theses: { get: vi.fn(), members: vi.fn(), submissions: vi.fn(), feedback: vi.fn() },
    core: { rounds: vi.fn() },
    documents: { toPdf: vi.fn(), download: vi.fn() },
  },
}))
vi.mock('./docxToPdf', () => ({ docxBlobToPdf: vi.fn() }))

const render = vi.fn()
const generate = vi.fn(() => new Blob(['docx-bytes'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
const getZip = vi.fn(() => ({ files: {}, generate }))
let renderShouldThrow: unknown = null
vi.mock('docxtemplater', () => ({
  default: class {
    constructor(public zip: unknown, public opts: unknown) {}
    render(data: unknown) { render(data); if (renderShouldThrow) throw renderShouldThrow }
    getZip() { return getZip() }
  },
}))
vi.mock('pizzip', () => ({ default: class { constructor(public buf: unknown) {} } }))
vi.mock('docxtemplater-image-module-free', () => ({ default: class { constructor(public opts: unknown) {} } }))

function thesis(overrides: Partial<Thesis>): Thesis {
  return { id: 't1', title: 'Đề tài A', description: 'Mô tả mặc định', phaseId: 'p1', student: { id: 's1', fullName: 'Nguyễn Văn A', username: 'sv001' }, ...overrides }
}
function submission(overrides: Partial<Submission>): Submission {
  return { id: 'sub1', step_key: 'submitProposal', content: 'Nội dung đề cương', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'sv001', ...overrides }
}

describe('templateCode', () => {
  it('đề cương luôn dùng mẫu DECUONG bất kể số sinh viên', () => {
    expect(templateCode('proposal', 1)).toBe('DECUONG')
    expect(templateCode('proposal', 2)).toBe('DECUONG')
  })
  it('giải trình dùng mẫu theo số sinh viên (1 hoặc 2+)', () => {
    expect(templateCode('explanation', 1)).toBe('GIAITRINH_1')
    expect(templateCode('explanation', 2)).toBe('GIAITRINH_2')
  })
})

describe('fillTemplate', () => {
  beforeEach(() => { render.mockReset(); renderShouldThrow = null })

  it('trả về Blob khi render thành công', () => {
    const blob = fillTemplate(new ArrayBuffer(0), { title: 'A' })
    expect(render).toHaveBeenCalledWith({ title: 'A' })
    expect(blob).toBeInstanceOf(Blob)
  })

  it('ném lỗi thân thiện kèm chi tiết khi template có thẻ hỏng', () => {
    renderShouldThrow = { properties: { errors: [{ properties: { explanation: 'Thẻ {ten} không đóng' } }] } }
    expect(() => fillTemplate(new ArrayBuffer(0), {})).toThrow(/Mẫu Word có thẻ chưa hợp lệ: Thẻ \{ten\} không đóng/)
  })

  it('ném lỗi thân thiện không kèm chi tiết khi lỗi không có properties.errors', () => {
    renderShouldThrow = new Error('lỗi lạ')
    expect(() => fillTemplate(new ArrayBuffer(0), {})).toThrow('Mẫu Word có thẻ chưa hợp lệ. Quản trị viên cần kiểm tra lại mẫu.')
  })
})

describe('luồng xuất tài liệu (collect + fillTemplate + pdfBlob)', () => {
  beforeEach(() => {
    vi.mocked(workflowService.theses.get).mockReset()
    vi.mocked(workflowService.theses.members).mockReset().mockResolvedValue([] as ThesisMember[])
    vi.mocked(workflowService.theses.submissions).mockReset()
    vi.mocked(workflowService.theses.feedback).mockReset().mockResolvedValue([] as Feedback[])
    vi.mocked(workflowService.core.rounds).mockReset().mockResolvedValue([] as Round[])
    vi.mocked(workflowService.documents.toPdf).mockReset()
    vi.mocked(workflowService.documents.download).mockReset().mockResolvedValue(new ArrayBuffer(8))
    vi.mocked(docxBlobToPdf).mockReset().mockResolvedValue(new Blob(['rendered-pdf'], { type: 'application/pdf' }))
    render.mockReset(); renderShouldThrow = null
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn().mockReturnValue('blob://x'), revokeObjectURL: vi.fn() })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('previewThesisDocument báo lỗi khi đề tài chưa có nội dung đề cương', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({ description: '' }))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    await expect(previewThesisDocument('t1')).rejects.toThrow('Đề tài chưa có nội dung đề cương để xuất.')
  })

  it('previewThesisDocument dùng description của thesis khi không có submission đề cương', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({ description: 'Mô tả đề tài' }))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([])
    const toPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(toPdf)
    const blob = await previewThesisDocument('t1')
    expect(blob.type).toBe('application/pdf')
    expect(render).toHaveBeenCalled()
  })

  it('previewThesisDocument lấy nội dung từ submission đề cương mới nhất', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([
      submission({ id: 'a', content: 'Bản cũ', submitted_at: '2024-01-01T00:00:00Z' }),
      submission({ id: 'b', content: 'Bản mới nhất', submitted_at: '2024-02-01T00:00:00Z' }),
    ])
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    await previewThesisDocument('t1')
    const data = render.mock.calls[0][0] as { content: string }
    expect(data.content).toContain('Bản mới nhất')
  })

  it('dùng kết xuất trình duyệt khi toPdf của server trả về không phải PDF', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({})])
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([1, 2, 3]))
    const blob = await previewThesisDocument('t1')
    expect(docxBlobToPdf).toHaveBeenCalled()
    expect(blob.type).toBe('application/pdf')
  })

  it('dùng kết xuất trình duyệt khi server lỗi', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({})])
    vi.mocked(workflowService.documents.toPdf).mockRejectedValue(new Error('500'))
    await previewThesisDocument('t1')
    expect(docxBlobToPdf).toHaveBeenCalled()
  })

  it('previewDocument xuất giải trình báo lỗi khi chưa có giải trình', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({})])
    await expect(previewDocument('t1', 'GIAITRINH_1')).rejects.toThrow('Chưa có giải trình chỉnh sửa để xuất.')
  })

  it('previewDocument xuất giải trình thành công khi có explanation', async () => {
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({ explanation: JSON.stringify([{ request: 'Sửa mục 1', revised: 'Đã sửa', reason: '' }]) })])
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    const blob = await previewDocument('t1', 'GIAITRINH_1')
    expect(blob).toBeInstanceOf(Blob)
    const data = render.mock.calls[0][0] as { rows: { request: string }[] }
    expect(data.rows[0].request).toBe('Sửa mục 1')
  })

  it('previewTemplateFile trả về PDF của mẫu chưa điền', async () => {
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    const blob = await previewTemplateFile('DECUONG')
    expect(blob.type).toBe('application/pdf')
    expect(workflowService.documents.download).toHaveBeenCalledWith('DECUONG')
  })

  it('downloadTemplate tải file docx khi format=docx (không qua pdfBlob)', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await downloadTemplate('DECUONG', 'docx')
    expect(clickSpy).toHaveBeenCalled()
    expect(workflowService.documents.toPdf).not.toHaveBeenCalled()
    clickSpy.mockRestore()
  })

  it('downloadTemplate tải file pdf khi format=pdf', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    await downloadTemplate('DECUONG', 'pdf')
    expect(clickSpy).toHaveBeenCalled()
    clickSpy.mockRestore()
  })

  it('exportDocument tải tài liệu đã điền với tên file theo mã sinh viên', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({})])
    await exportDocument('t1', 'DECUONG', 'docx')
    expect(clickSpy).toHaveBeenCalled()
    clickSpy.mockRestore()
  })

  it('exportThesisDocument tải tài liệu dạng pdf khi được yêu cầu', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.mocked(workflowService.theses.get).mockResolvedValue(thesis({}))
    vi.mocked(workflowService.theses.submissions).mockResolvedValue([submission({})])
    vi.mocked(workflowService.documents.toPdf).mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    await exportThesisDocument('t1', 'proposal', 'pdf')
    expect(clickSpy).toHaveBeenCalled()
    clickSpy.mockRestore()
  })

  it('warmProposalPdf không ném lỗi kể cả khi việc tạo PDF thất bại', async () => {
    vi.mocked(workflowService.theses.get).mockRejectedValue(new Error('network'))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => warmProposalPdf('t1')).not.toThrow()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })
})
