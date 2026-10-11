/**
 * Converts the proposal's rich-text HTML (headings, lists, tables, bold/italic) into WordprocessingML
 * paragraphs and tables, so it can be dropped into the {@content} tag of the Word template.
 */

const FONT_SIZE = 24 // half-points: 12pt, same as the school's sample
const HEADING_SIZE: Record<string, number> = { H1: 30, H2: 28, H3: 26, H4: 24, H5: 24, H6: 24 }
const TABLE_WIDTH = 9000 // twips; Word shrinks or stretches it to the cell it sits in

interface RunStyle { bold?: boolean; italic?: boolean; underline?: boolean; size?: number }

const xml = (value: string) => value
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function runProps(style: RunStyle): string {
  const size = style.size ?? FONT_SIZE
  return `<w:rPr>${style.bold ? '<w:b/><w:bCs/>' : ''}${style.italic ? '<w:i/><w:iCs/>' : ''}${style.underline ? '<w:u w:val="single"/>' : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr>`
}

const textRun = (text: string, style: RunStyle) => text ? `<w:r>${runProps(style)}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>` : ''

const BLOCK_TAGS = ['UL', 'OL', 'TABLE', 'P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']

/** Runs for one inline node: text, <strong>/<em>/<u>, <br>; block elements are handled by the callers. */
function inlineNode(child: Node, style: RunStyle): string {
  if (child.nodeType === Node.TEXT_NODE) return textRun((child.textContent || '').replace(/\s+/g, ' '), style)
  if (child.nodeType !== Node.ELEMENT_NODE) return ''
  const el = child as HTMLElement
  const tag = el.tagName
  if (tag === 'BR') return '<w:r><w:br/></w:r>'
  if (BLOCK_TAGS.includes(tag)) return ''
  const next: RunStyle = { ...style }
  if (tag === 'STRONG' || tag === 'B') next.bold = true
  if (tag === 'EM' || tag === 'I') next.italic = true
  if (tag === 'U') next.underline = true
  return inlineRuns(el, next)
}

const inlineRuns = (parent: Node, style: RunStyle): string => [...parent.childNodes].map(child => inlineNode(child, style)).join('')

function paragraph(inner: string, options: { left?: number; hanging?: number; after?: number; before?: number; keepNext?: boolean } = {}): string {
  const indent = options.left !== undefined ? `<w:ind w:left="${options.left}"${options.hanging ? ` w:hanging="${options.hanging}"` : ''}/>` : ''
  return `<w:p><w:pPr>${options.keepNext ? '<w:keepNext/>' : ''}<w:spacing w:before="${options.before ?? 0}" w:after="${options.after ?? 100}" w:line="300" w:lineRule="auto"/>${indent}<w:jc w:val="both"/></w:pPr>${inner}</w:p>`
}

function listBlock(list: HTMLElement, depth: number): string {
  const ordered = list.tagName === 'OL'
  let index = 0
  let out = ''
  list.childNodes.forEach(child => {
    if (!(child instanceof HTMLElement) || child.tagName !== 'LI') return
    index += 1
    const marker = ordered ? `${index}.` : '•'
    const left = 360 + depth * 360 + 360
    // the item's own text goes on the marker line; nested lists/tables follow as separate blocks
    const head = child.cloneNode(true) as HTMLElement
    head.querySelectorAll('ul,ol,table').forEach(n => n.remove())
    out += paragraph(`<w:r>${runProps({})}<w:t xml:space="preserve">${xml(marker)}</w:t></w:r><w:r>${runProps({})}<w:tab/></w:r>${inlineBlocksText(head)}`, { left, hanging: 360, after: 60 })
    child.childNodes.forEach(nested => {
      if (nested instanceof HTMLElement && (nested.tagName === 'UL' || nested.tagName === 'OL')) out += listBlock(nested, depth + 1)
      else if (nested instanceof HTMLElement && nested.tagName === 'TABLE') out += tableBlock(nested)
    })
  })
  return out
}

/** A list item may wrap its text in <p>; flatten those into one run sequence. */
function inlineBlocksText(el: HTMLElement): string {
  return [...el.childNodes].map(child =>
    child instanceof HTMLElement && (child.tagName === 'P' || child.tagName === 'DIV') ? inlineRuns(child, {}) : inlineNode(child, {})).join('')
}

function tableBlock(table: HTMLElement): string {
  const rows = [...table.querySelectorAll(':scope > tbody > tr, :scope > thead > tr, :scope > tr')] as HTMLElement[]
  if (rows.length === 0) return ''
  const columns = Math.max(...rows.map(row => [...row.children].reduce((sum, cell) => sum + (Number((cell as HTMLElement).getAttribute('colspan')) || 1), 0)), 1)
  const width = Math.floor(TABLE_WIDTH / columns)
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`
  let out = `<w:tbl><w:tblPr><w:tblW w:w="${TABLE_WIDTH}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${Array.from({ length: columns }, () => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>`
  rows.forEach(row => {
    out += '<w:tr><w:trPr><w:cantSplit/></w:trPr>'
    ;[...row.children].forEach(cell => {
      const el = cell as HTMLElement
      const header = el.tagName === 'TH'
      const span = Number(el.getAttribute('colspan')) || 1
      const shading = header ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : ''
      const inner = blocks(el, { bold: header }, 0) || paragraph('')
      out += `<w:tc><w:tcPr><w:tcW w:w="${width * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${shading}</w:tcPr>${inner}</w:tc>`
    })
    out += '</w:tr>'
  })
  return out + '</w:tbl>' + paragraph('', { after: 60 })
}

/** Block-level content of a container (document body or table cell). */
function blocks(container: HTMLElement, style: RunStyle, depth: number): string {
  let out = ''
  let loose = ''
  const flush = () => { if (loose.trim()) out += paragraph(loose); loose = '' }
  container.childNodes.forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) { loose += textRun((child.textContent || '').replace(/\s+/g, ' '), style); return }
    if (!(child instanceof HTMLElement)) return
    const tag = child.tagName
    if (tag === 'P' || tag === 'DIV') {
      flush()
      const hasBlocks = [...child.children].some(c => ['UL', 'OL', 'TABLE', 'P', 'DIV'].includes(c.tagName))
      out += hasBlocks ? blocks(child, style, depth) : paragraph(inlineRuns(child, style))
    } else if (/^H[1-6]$/.test(tag)) {
      flush()
      out += paragraph(inlineRuns(child, { ...style, bold: true, size: HEADING_SIZE[tag] }), { before: 160, after: 80, keepNext: true })
    } else if (tag === 'UL' || tag === 'OL') {
      flush(); out += listBlock(child, depth)
    } else if (tag === 'TABLE') {
      flush(); out += tableBlock(child)
    } else if (tag === 'HR') {
      flush()
    } else {
      loose += inlineNode(child, style)
    }
  })
  flush()
  return out
}

/** HTML -> WordprocessingML body content. Always ends with a paragraph so it can sit inside a table cell. */
export function htmlToWordXml(html: string): string {
  const body = new DOMParser().parseFromString(html || '', 'text/html').body
  const content = blocks(body, {}, 0)
  return (content || '') + paragraph('')
}
