import { readPdf, savePdf } from './pdfCache'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import ImageModule from 'docxtemplater-image-module-free'
import DOMPurify from 'dompurify'
import { parseExplanation } from '@/components/ui'
import { workflowService, type Submission, type Thesis } from '@/services/api/workflowService'
import { htmlToWordXml } from './htmlToWord'
import { variablesForTemplate, variablesOf } from './stepVariables'
import { docxBlobToPdf } from './docxToPdf'

export type DocumentKind = 'proposal' | 'explanation'
export type DocumentFormat = 'pdf' | 'docx'

/** The explanation has one template per group size, so a single student's sheet is not left lopsided. */
export const templateCode = (kind: DocumentKind, studentCount: number) => kind === 'proposal' ? 'DECUONG' : studentCount >= 2 ? 'GIAITRINH_2' : 'GIAITRINH_1'
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const PROPOSAL_STEPS = ['submitProposal', 'reviseProposal', 'submitSignedProposal']
/** Used when the student's department is unknown; the admin can also write the text straight into the template. */
const DEFAULT_MAJOR = 'Công Nghệ Thông Tin'
/** 1×1 transparent PNG, so an unsigned signature tag leaves nothing visible. */
const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII='

const pad = (value: number) => String(value).padStart(2, '0')
const dateParts = (value?: string) => {
  const date = value ? new Date(value) : new Date()
  return { day: pad(date.getDate()), month: pad(date.getMonth() + 1), year: String(date.getFullYear()) }
}
const shortDate = (value?: string) => { if (!value) return ''; const d = new Date(value); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` }

/** Plain text of stored rich text, for the single-row fallback of an old HTML explanation. */
const plainText = (html: string) => new DOMParser().parseFromString(DOMPurify.sanitize(html), 'text/html').body.innerText?.trim()
  || new DOMParser().parseFromString(DOMPurify.sanitize(html), 'text/html').body.textContent?.trim() || ''

export interface ExportData { [key: string]: unknown }

/** Everything the templates can use. Keys are the tags available to the admin who edits the Word templates. */
async function collect(thesisId: string, kind: DocumentKind, versionId?: string): Promise<{ data: ExportData; baseName: string; studentCount: number }> {
  const thesis: Thesis = await workflowService.theses.get(thesisId)
  const [members, submissions, feedback, rounds] = await Promise.all([
    workflowService.theses.members(thesisId).catch(() => []),
    workflowService.theses.submissions(thesisId).catch(() => [] as Submission[]),
    workflowService.theses.feedback(thesisId).catch(() => []),
    workflowService.core.rounds().catch(() => []),
  ])
  const versions = submissions.filter(s => PROPOSAL_STEPS.includes(s.step_key) && s.content?.trim())
  const picked = versions.find(v => v.id === versionId) ?? versions[versions.length - 1]
  const content = picked?.content || thesis.description
  if (!content) throw new Error('Đề tài chưa có nội dung đề cương để xuất.')

  // The explanation belongs to a revision; the final signed copy carries none, so look back to the latest one that has it.
  const withExplanation = picked?.explanation ? picked : [...versions].reverse().find(v => v.explanation)
  const rows = parseExplanation(withExplanation?.explanation)
  if (kind === 'explanation' && !withExplanation) throw new Error('Chưa có giải trình chỉnh sửa để xuất.')

  const people = (members.length ? members.map(m => m.user) : [thesis.student]).filter((p): p is NonNullable<typeof p> => !!p)
  const ordered = [...people].sort((a, b) => (a.id === thesis.student?.id ? -1 : 0) - (b.id === thesis.student?.id ? -1 : 0))
  const students = ordered.map(p => ({ name: p.fullName, code: p.username }))
  const label = (s?: { name: string; code: string }) => s ? `${s.name} - ${s.code}` : ''

  const signedVersion = [...versions].reverse().find(v => v.signature)
  const lecturerSignature = [...feedback].reverse().find(f => f.step_key === 'advisorSignature' && f.approved && f.signature)?.signature
  // The student who registered the thesis signs (first in the list); signature2 only exists on copies signed by both.
  const signerIndex = 0
  const signatureOf = (index: number) => (index === 0 ? signedVersion?.signature : signedVersion?.signature2) ?? BLANK_PNG
  const sheetDate = dateParts((signedVersion ?? picked)?.submitted_at)
  const round = rounds.find(r => r.id === thesis.phaseId)

  const data: ExportData = {
    title: thesis.title,
    title_en: thesis.titleEn ?? '',
    supervisor: thesis.lecturer?.fullName ?? '',
    major: DEFAULT_MAJOR,
    round_name: round?.name ?? '',
    start_date: shortDate(round?.registration_opens_at),
    end_date: shortDate(round?.registration_closes_at),
    ...sheetDate,
    students,
    student1: label(students[0]),
    student2: label(students[1]),
    student1_name: students[0]?.name ?? '',
    student2_name: students[1]?.name ?? '',
    student_name: students[signerIndex]?.name ?? '',
    sign_lecturer: lecturerSignature ?? BLANK_PNG,
    signers: students.slice(0, 1).map((st, i) => ({ name: st.name, sign: signatureOf(i) })),
    sign_student: signedVersion?.signature ?? BLANK_PNG,
    sign_student1: signatureOf(0),
    sign_student2: signatureOf(1),
    content: htmlToWordXml(DOMPurify.sanitize(/<\/?(p|ul|ol|li|table|h\d|strong|em|br)\b/i.test(content) ? content : `<p>${content.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`)),
    rows: rows
      ? rows.map((r, i) => ({ no: i + 1, request: r.request, revised: r.revised, reason: r.reason || 'Không có' }))
      : withExplanation?.explanation ? [{ no: 1, request: '', revised: plainText(withExplanation.explanation), reason: 'Không có' }] : [],
  }
  const codes = students.map(s => s.code).filter(Boolean).join('_')
  // Variables other steps collected through their form fields are available to the template too; the system tags win on a clash.
  const merged = { ...variablesForTemplate(variablesOf(submissions)), ...data } as ExportData
  return { data: merged, baseName: `${kind === 'proposal' ? 'DECUONG' : 'GIAITRINH'}${codes ? `_${codes}` : ''}`, studentCount: students.length }
}

function pngSize(bytes: Uint8Array): [number, number] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const width = bytes.byteLength > 24 ? view.getUint32(16) : 1
  const height = bytes.byteLength > 24 ? view.getUint32(20) : 1
  return [width, height]
}

const imageModule = () => new ImageModule({
  centered: false,
  getImage: (value: string) => {
    const binary = atob(String(value).replace(/^data:image\/\w+;base64,/, ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes.buffer
  },
  getSize: (image: ArrayBuffer) => {
    const [w, h] = pngSize(new Uint8Array(image))
    if (w <= 1 && h <= 1) return [1, 1]
    const scale = Math.min(150 / w, 70 / h)
    return [Math.round(w * scale), Math.round(h * scale)]
  },
})

/** Fills a Word template with the data. Throws a readable Error when the admin's template has a broken tag. */
export function fillTemplate(template: ArrayBuffer, data: ExportData): Blob {
  try {
    const doc = new Docxtemplater(new PizZip(template), { paragraphLoop: true, linebreaks: true, modules: [imageModule() as never], nullGetter: () => '' })
    doc.render(data)
    const zip = doc.getZip()
    // ZIP timestamps must not change the cache key when the rendered document is unchanged.
    for (const entry of Object.values(zip.files)) entry.date = new Date('2000-01-01T00:00:00Z')
    return zip.generate({ type: 'blob', mimeType: DOCX_MIME }) as Blob
  } catch (error) {
    const details = (error as { properties?: { errors?: { properties?: { explanation?: string } }[] } }).properties?.errors
    const reasons = details?.map(e => e.properties?.explanation).filter(Boolean).slice(0, 3).join('; ')
    throw new Error(`Mẫu Word có thẻ chưa hợp lệ${reasons ? `: ${reasons}` : ''}. Quản trị viên cần kiểm tra lại mẫu.`)
  }
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = fileName
  document.body.appendChild(link); link.click(); link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** PDF from the server when it can, otherwise rendered in the browser (flat image pages) so the button never dead-ends. */
async function convertPdfBlob(docx: Blob): Promise<Blob> {
  try {
    const pdf = await workflowService.documents.toPdf(docx)
    if (new TextDecoder().decode(pdf.slice(0, 5)) !== '%PDF-') throw new Error('Phản hồi không phải PDF')
    return new Blob([pdf], { type: 'application/pdf' })
  } catch (error) {
    console.warn('Server PDF conversion failed, rendering in the browser instead', error)
    return docxBlobToPdf(docx)
  }
}

const pendingPdfs = new Map<string, Promise<Blob>>()
async function pdfBlob(docx: Blob): Promise<Blob> {
  const digest = await crypto.subtle.digest('SHA-256', await docx.arrayBuffer())
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  const existing = pendingPdfs.get(hash)
  if (existing) return existing
  const pending = (async () => {
    const saved = await readPdf(hash)
    if (saved) return saved
    const pdf = await convertPdfBlob(docx)
    await savePdf(hash, pdf)
    return pdf
  })()
  pendingPdfs.set(hash, pending)
  try { return await pending } finally { pendingPdfs.delete(hash) }
}

/** Warm the PDF after a committed submission/signature without delaying the business action. */
export function warmProposalPdf(thesisId: string) {
  void previewThesisDocument(thesisId).catch(error => console.warn('Could not prepare proposal PDF', error))
}

/** Same filled template as export, returned without triggering a download. */
export async function previewThesisDocument(thesisId: string, versionId?: string): Promise<Blob> {
  const { data, studentCount } = await collect(thesisId, 'proposal', versionId)
  const template = await workflowService.documents.download(templateCode('proposal', studentCount))
  return pdfBlob(fillTemplate(template, data))
}

/** The data a template is filled from: the explanation sheets use the explanation data, every other template the proposal data. */
const kindOfTemplate = (code: string): DocumentKind => code.startsWith('GIAITRINH') ? 'explanation' : 'proposal'

/** PDF of any configured template (not only the bundled ones), filled with the thesis data. */
export async function previewDocument(thesisId: string, code: string, versionId?: string): Promise<Blob> {
  const { data } = await collect(thesisId, kindOfTemplate(code), versionId)
  return pdfBlob(fillTemplate(await workflowService.documents.download(code), data))
}

/** The Word template exactly as uploaded (tags unfilled) as a PDF, for checking it. */
export async function previewTemplateFile(code: string): Promise<Blob> {
  const bytes = await workflowService.documents.download(code)
  return pdfBlob(new Blob([bytes], { type: DOCX_MIME }))
}

/** Downloads the Word template as uploaded, or converted to PDF. */
export async function downloadTemplate(code: string, format: DocumentFormat): Promise<void> {
  const bytes = await workflowService.documents.download(code)
  const docx = new Blob([bytes], { type: DOCX_MIME })
  if (format === 'docx') download(docx, `${code}.docx`)
  else download(await pdfBlob(docx), `${code}.pdf`)
}

/** Downloads any configured template filled with the thesis data. */
export async function exportDocument(thesisId: string, code: string, format: DocumentFormat, versionId?: string): Promise<void> {
  const { data, baseName } = await collect(thesisId, kindOfTemplate(code), versionId)
  const filled = fillTemplate(await workflowService.documents.download(code), data)
  const name = code.startsWith('GIAITRINH') || code === 'DECUONG' ? baseName : `${code}${baseName.includes('_') ? baseName.slice(baseName.indexOf('_')) : ''}`
  if (format === 'docx') download(filled, `${name}.docx`)
  else download(await pdfBlob(filled), `${name}.pdf`)
}

/** Builds the document for a thesis from the stored data and the admin-editable template. */
export async function exportThesisDocument(thesisId: string, kind: DocumentKind, format: DocumentFormat, versionId?: string): Promise<void> {
  const { data, baseName, studentCount } = await collect(thesisId, kind, versionId)
  const template = await workflowService.documents.download(templateCode(kind, studentCount))
  const filled = fillTemplate(template, data)
  if (format === 'docx') download(filled, `${baseName}.docx`)
  else download(await pdfBlob(filled), `${baseName}.pdf`)
}
