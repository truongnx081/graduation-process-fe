/**
 * Turns a filled Word file into a downloadable PDF entirely in the browser:
 * the file is rendered with docx-preview, captured with html2canvas and cut into pages on the template's paper size.
 * Page breaks are placed between lines of text, never through one.
 */

const SCALE = 2
const MAX_CANVAS_PX = 15000
/** A page may end early, but never before this share of its height, to avoid near-empty pages. */
const MIN_FILL = 0.55

interface Span { top: number; bottom: number }

/** Union of the vertical extents of every line of text and image inside the element (px, relative to its top). */
function occupiedSpans(root: HTMLElement): Span[] {
  const origin = root.getBoundingClientRect().top
  const spans: Span[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) if (rect.height > 0) spans.push({ top: rect.top - origin, bottom: rect.bottom - origin })
  }
  root.querySelectorAll('img').forEach(img => { const r = img.getBoundingClientRect(); if (r.height > 1) spans.push({ top: r.top - origin, bottom: r.bottom - origin }) })
  spans.sort((a, b) => a.top - b.top)
  const merged: Span[] = []
  for (const span of spans) {
    const last = merged[merged.length - 1]
    if (last && span.top < last.bottom - 1) last.bottom = Math.max(last.bottom, span.bottom)
    else merged.push({ ...span })
  }
  return merged
}

/** Page start offsets (px). A cut that would slice through a line moves up to just above that line. */
function pageStarts(totalHeight: number, pageHeight: number, spans: Span[]): number[] {
  const starts = [0]
  let start = 0
  while (totalHeight - start > pageHeight + 0.5) {
    let end = start + pageHeight
    const crossing = spans.find(s => s.top < end && s.bottom > end)
    if (crossing && crossing.top > start + pageHeight * MIN_FILL) end = crossing.top
    starts.push(end)
    start = end
  }
  return starts
}

export async function docxBlobToPdf(blob: Blob, fileName?: string): Promise<Blob> {
  const [{ renderAsync }, { default: html2canvas }, { jsPDF }] = await Promise.all([import('docx-preview'), import('html2canvas'), import('jspdf')])
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-20000px;top:0;background:#fff;'
  document.body.appendChild(host)
  try {
    await renderAsync(blob, host, host, { className: 'docx', inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: true, useBase64URL: true })
    const sections = [...host.querySelectorAll<HTMLElement>('section.docx')]
    if (sections.length === 0) throw new Error('Không dựng được nội dung để xuất PDF.')

    // paper size and margins come from the template itself
    const first = getComputedStyle(sections[0])
    // docx-preview writes the page size in pt; the computed style is always in px, which is what the maths below uses
    const pageW = parseFloat(first.width)
    const pageH = parseFloat(first.minHeight)
    if (!(pageW > 0 && pageH > 0)) throw new Error('Không đọc được khổ giấy của mẫu Word.')
    const pdf = new jsPDF({ unit: 'pt', format: [pageW * 0.75, pageH * 0.75], orientation: pageW > pageH ? 'landscape' : 'portrait', compress: true })
    let firstPage = true

    for (const section of sections) {
      const style = getComputedStyle(section)
      const margin = { top: parseFloat(style.paddingTop), right: parseFloat(style.paddingRight), bottom: parseFloat(style.paddingBottom), left: parseFloat(style.paddingLeft) }
      // Capture the full page width (side margins included) so anything that sticks out into the margins, such as a table
      // slightly wider than the text area, is not clipped. Top/bottom margins are re-applied on every PDF page instead.
      section.style.boxSizing = 'border-box'
      section.style.padding = `0 ${margin.right}px 0 ${margin.left}px`
      section.style.boxShadow = 'none'
      section.style.margin = '0'
      section.style.minHeight = '0'
      section.style.width = `${pageW}px`
      section.style.overflow = 'visible'
      // let fonts and images settle so measurements are final
      await document.fonts?.ready
      await new Promise(resolve => window.setTimeout(resolve, 150))

      const contentH = pageH - margin.top - margin.bottom
      const total = Math.ceil(section.getBoundingClientRect().height)
      const starts = pageStarts(total, contentH, occupiedSpans(section))
      const whole = total * SCALE <= MAX_CANVAS_PX
      const full = whole ? await html2canvas(section, { scale: SCALE, backgroundColor: '#ffffff', useCORS: true, logging: false }) : null

      for (let i = 0; i < starts.length; i++) {
        const top = starts[i]
        const height = Math.min((starts[i + 1] ?? total) - top, contentH)
        const slice = document.createElement('canvas')
        slice.width = Math.round(pageW * SCALE); slice.height = Math.max(1, Math.round(height * SCALE))
        const ctx = slice.getContext('2d')!
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, slice.width, slice.height)
        if (full) ctx.drawImage(full, 0, Math.round(top * SCALE), slice.width, slice.height, 0, 0, slice.width, slice.height)
        else {
          const part = await html2canvas(section, { scale: SCALE, backgroundColor: '#ffffff', useCORS: true, logging: false, y: top, height, windowHeight: total })
          ctx.drawImage(part, 0, 0)
        }
        if (!firstPage) pdf.addPage([pageW * 0.75, pageH * 0.75], pageW > pageH ? 'landscape' : 'portrait')
        firstPage = false
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, margin.top * 0.75, pageW * 0.75, height * 0.75, undefined, 'FAST')
      }
    }
    const result = pdf.output('blob')
    if (fileName) pdf.save(fileName)
    return result
  } finally {
    host.remove()
  }
}
