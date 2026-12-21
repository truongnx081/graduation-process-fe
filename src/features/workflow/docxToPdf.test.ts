import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { docxBlobToPdf } from './docxToPdf'

const renderAsync = vi.fn()
vi.mock('docx-preview', () => ({ renderAsync: (...args: unknown[]) => renderAsync(...args) }))

const html2canvasMock = vi.fn()
vi.mock('html2canvas', () => ({ default: (...args: unknown[]) => html2canvasMock(...args) }))

const addImage = vi.fn()
const addPage = vi.fn()
const save = vi.fn()
const output = vi.fn(() => new Blob(['pdf-bytes'], { type: 'application/pdf' }))
const jsPDFCtor = vi.fn()
vi.mock('jspdf', () => ({
  jsPDF: class {
    addImage = addImage
    addPage = addPage
    save = save
    output = output
    constructor(...args: unknown[]) { jsPDFCtor(...args) }
  },
}))

/** Builds one <section class="docx"> with fixed computed style/size so the paging math is deterministic. */
function section({ width = 800, minHeight = 1100, padding = [40, 50, 60, 50], rectHeight = 1000 }: { width?: number; minHeight?: number; padding?: [number, number, number, number]; rectHeight?: number } = {}) {
  const el = document.createElement('section')
  el.className = 'docx'
  el.style.width = `${width}px`
  el.style.minHeight = `${minHeight}px`
  el.style.padding = `${padding[0]}px ${padding[1]}px ${padding[2]}px ${padding[3]}px`
  // jsdom has no layout engine; stub the one measurement the function needs.
  el.getBoundingClientRect = () => ({ top: 0, bottom: rectHeight, height: rectHeight, left: 0, right: width, width, x: 0, y: 0, toJSON: () => ({}) })
  return el
}

describe('docxBlobToPdf', () => {
  beforeEach(() => {
    renderAsync.mockReset()
    html2canvasMock.mockReset().mockResolvedValue({ width: 10, height: 10 })
    addImage.mockReset(); addPage.mockReset(); save.mockReset(); output.mockReset().mockReturnValue(new Blob(['pdf-bytes'], { type: 'application/pdf' })); jsPDFCtor.mockReset()
    // jsdom's canvas has no real 2D backend; stub just enough of the API the function calls.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,xxx')
  })
  afterEach(() => vi.restoreAllMocks())

  it('báo lỗi khi không dựng được section nào (tài liệu rỗng)', async () => {
    renderAsync.mockImplementation(async () => undefined)
    await expect(docxBlobToPdf(new Blob(['x']))).rejects.toThrow('Không dựng được nội dung để xuất PDF.')
  })

  it('báo lỗi khi không đọc được khổ giấy (width/height = 0)', async () => {
    renderAsync.mockImplementation(async (_blob: Blob, host: HTMLElement) => { host.appendChild(section({ width: 0, minHeight: 0 })) })
    await expect(docxBlobToPdf(new Blob(['x']))).rejects.toThrow('Không đọc được khổ giấy của mẫu Word.')
  })

  it('tạo PDF một trang, gọi html2canvas và addImage đúng một lần, không save khi không có fileName', async () => {
    renderAsync.mockImplementation(async (_blob: Blob, host: HTMLElement) => { host.appendChild(section()) })
    const result = await docxBlobToPdf(new Blob(['x']))
    expect(result).toBeInstanceOf(Blob)
    expect(html2canvasMock).toHaveBeenCalledTimes(1)
    expect(addImage).toHaveBeenCalledTimes(1)
    expect(addPage).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
    expect(jsPDFCtor).toHaveBeenCalledWith(expect.objectContaining({ orientation: 'portrait' }))
  })

  it('lưu file (pdf.save) khi truyền fileName', async () => {
    renderAsync.mockImplementation(async (_blob: Blob, host: HTMLElement) => { host.appendChild(section()) })
    await docxBlobToPdf(new Blob(['x']), 'ket-qua.pdf')
    expect(save).toHaveBeenCalledWith('ket-qua.pdf')
  })

  it('tạo nhiều trang PDF khi có nhiều section (nhiều trang Word)', async () => {
    renderAsync.mockImplementation(async (_blob: Blob, host: HTMLElement) => {
      host.appendChild(section()); host.appendChild(section())
    })
    await docxBlobToPdf(new Blob(['x']))
    expect(html2canvasMock).toHaveBeenCalledTimes(2)
    expect(addImage).toHaveBeenCalledTimes(2)
    expect(addPage).toHaveBeenCalledTimes(1)
  })

  it('chọn orientation landscape khi khổ giấy nằm ngang (rộng hơn cao)', async () => {
    renderAsync.mockImplementation(async (_blob: Blob, host: HTMLElement) => { host.appendChild(section({ width: 1100, minHeight: 800, rectHeight: 700 })) })
    await docxBlobToPdf(new Blob(['x']))
    expect(jsPDFCtor).toHaveBeenCalledWith(expect.objectContaining({ orientation: 'landscape' }))
  })

  it('dọn dẹp phần tử host tạm sau khi xử lý xong (kể cả khi lỗi)', async () => {
    const before = document.body.childElementCount
    renderAsync.mockImplementation(async () => undefined)
    await expect(docxBlobToPdf(new Blob(['x']))).rejects.toThrow()
    expect(document.body.childElementCount).toBe(before)
  })
})
