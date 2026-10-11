/** One row of the "giải trình chỉnh sửa" table the student sends back to Faculty. */
export interface ExplanationRow { request: string; revised: string; reason: string }

export const emptyExplanationRow = (): ExplanationRow => ({ request: '', revised: '', reason: '' })

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const multiline = (value: string) => escapeHtml(value).replace(/\r?\n/g, '<br>')

/** Rows are stored as a JSON array; older free-form (HTML) explanations return null. */
export function parseExplanation(value?: string): ExplanationRow[] | null {
  if (!value) return null
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return null
    return parsed.map(item => {
      const row = (item && typeof item === 'object' ? item : {}) as Partial<ExplanationRow>
      return { request: String(row.request ?? ''), revised: String(row.revised ?? ''), reason: String(row.reason ?? '') }
    })
  } catch { return null }
}

/** Keeps rows with any text; a row is valid when Faculty's request is quoted and it was either changed or justified. */
export function cleanExplanation(rows: ExplanationRow[]): { rows: ExplanationRow[]; valid: boolean } {
  const filled = rows
    .map(r => ({ request: r.request.trim(), revised: r.revised.trim(), reason: r.reason.trim() }))
    .filter(r => r.request || r.revised || r.reason)
  return { rows: filled, valid: filled.length > 0 && filled.every(r => r.request && (r.revised || r.reason)) }
}

/** Table HTML for the reader, from JSON rows (or the stored HTML as-is for legacy values). */
export function explanationToHtml(value?: string): string {
  const rows = parseExplanation(value)
  if (!rows) return value || ''
  if (rows.length === 0) return ''
  const body = rows.map((r, i) => `<tr><td style="width:48px;text-align:center">${i + 1}</td><td>${multiline(r.request)}</td><td>${multiline(r.revised)}</td><td>${r.reason ? multiline(r.reason) : 'Không có'}</td></tr>`).join('')
  return `<table><thead><tr><th style="width:48px">STT</th><th>Nội dung HĐ yêu cầu chỉnh sửa</th><th>Nội dung đã chỉnh sửa</th><th>Lý do không chỉnh sửa</th></tr></thead><tbody>${body}</tbody></table>`
}
