import { describe, expect, it } from 'vitest'
import { readPdf, savePdf } from './pdfCache'

// jsdom does not implement indexedDB; both functions must degrade gracefully instead of throwing.
describe('pdfCache (môi trường không có IndexedDB)', () => {
  it('readPdf trả về undefined thay vì ném lỗi', async () => {
    await expect(readPdf('hash-1')).resolves.toBeUndefined()
  })

  it('savePdf không ném lỗi khi IndexedDB không khả dụng', async () => {
    await expect(savePdf('hash-1', new Blob(['x']))).resolves.toBeUndefined()
  })
})
