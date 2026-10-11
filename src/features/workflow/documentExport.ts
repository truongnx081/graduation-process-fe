import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import ImageModule from 'docxtemplater-image-module-free'
import DOMPurify from 'dompurify'
import { parseExplanation } from '@/components/ui'
import { workflowService, type Submission, type Thesis } from '@/services/api/workflowService'
import { htmlToWordXml } from './htmlToWord'
import { docxBlobToPdf } from './docxToPdf'

export type DocumentKind = 'proposal' | 'explanation'
export type DocumentFormat = 'pdf' | 'docx'

export const TEMPLATE_CODE: Record<DocumentKind, string> = { proposal: 'DECUONG', explanation: 'GIAITRINH' }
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
async function collect(thesisId: string, kind: DocumentKind, versionId?: string): Promise<{ data: ExportData; baseName: string }> {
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
  const signer = signedVersion ? ordered.findIndex(p => p.fullName === signedVersion.submitted_by) : -1
  const signerIndex = signer >= 0 ? signer : 0
  const sheetDate = dateParts((signedVersion ?? picked)?.submitted_at)
  const round = rounds.find(r => r.id === thesis.phaseId)

  const data: ExportData = {
    title: thesis.title,
    title_en: '',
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
    sign_student: signedVersion?.signature ?? BLANK_PNG,
    sign_student1: signedVersion?.signature && signerIndex === 0 ? signedVersion.signature : BLANK_PNG,
    sign_student2: signedVersion?.signature && signerIndex === 1 ? signedVersion.signature : BLANK_PNG,
    content: htmlToWordXml(DOMPurify.sanitize(/<\/?(p|ul|ol|li|table|h\d|strong|em|br)\b/i.test(content) ? content : `<p>${content.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`)),
    rows: rows
      ? rows.map((r, i) => ({ no: i + 1, request: r.request, revised: r.revised, reason: r.reason || 'Không có' }))
      : withExplanation?.explanation ? [{ no: 1, request: '', revised: plainText(withExplanation.explanation), reason: 'Không có' }] : [],
  }
  const codes = students.map(s => s.code).filter(Boolean).join('_')
  return { data, baseName: `${kind === 'proposal' ? 'DECUONG' : 'GIAITRINH'}${codes ? `_${codes}` : ''}` }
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
    const doc = new Docxtemplater(new PizZip(template), { paragraphLoop: true, linebreaks: true, modules: [imageModule()], nullGetter: () => '' })
    doc.render(data)
    return doc.getZip().generate({ type: 'blob', mimeType: DOCX_MIME }) as Blob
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

/** Builds the document for a thesis from the stored data and the admin-editable template. */
export async function exportThesisDocument(thesisId: string, kind: DocumentKind, format: DocumentFormat, versionId?: string): Promise<void> {
  const [{ data, baseName }, template] = await Promise.all([collect(thesisId, kind, versionId), workflowService.documents.download(TEMPLATE_CODE[kind])])
  const filled = fillTemplate(template, data)
  if (format === 'docx') download(filled, `${baseName}.docx`)
  else await docxBlobToPdf(filled, `${baseName}.pdf`)
}
