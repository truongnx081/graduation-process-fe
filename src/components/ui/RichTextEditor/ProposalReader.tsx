import { createPortal } from 'react-dom'
import { Spinner } from '../Spinner'
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import { Alert, App, Button, Dropdown, Empty, Select, Switch } from '../Controls'
import { DownloadOutlined, EditOutlined, FileSearchOutlined, VerticalAlignTopOutlined } from '@ant-design/icons'
import { DocumentToolbar } from '../PageLayout/DocumentToolbar'
import { DocumentReviewModal } from '../PageLayout/DocumentReviewModal'
import DOMPurify from 'dompurify'
import styles from './RichTextEditor.module.scss'
import { explanationToHtml, parseExplanation } from './explanation'
import { diffHtml } from './diff'

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const looksHtml = (value: string) => /<\/?(p|ul|ol|li|table|h\d|strong|em|br)\b/i.test(value)

/** Sanitise stored content; plain text from older records is kept as-is. */
function prepare(source?: string): { html: string; words: number } {
  if (!source) return { html: '', words: 0 }
  const html = looksHtml(source) ? DOMPurify.sanitize(source) : `<p style="white-space:pre-wrap">${escapeHtml(source)}</p>`
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent || ''
  return { html, words: text.trim().split(/\s+/).filter(Boolean).length }
}

/** One submitted version of the proposal, oldest first in the list given to the reader. */
export interface ProposalSignature { label: string; image: string }
export interface ProposalVersion { id: string; content: string; explanation?: string; signature?: string; signature2?: string; submittedAt?: string; stepKey?: string }

const versionDate = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : ''

export type ExportKind = 'proposal' | 'explanation'
export type ExportFormat = 'pdf' | 'docx'

export interface ProposalReaderProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: ReactNode
  html?: string
  /** Student's explanation of what was changed after Faculty feedback; shown above the proposal. */
  explanation?: string
  /** All submitted versions (oldest first). When there is more than one, the reader can switch versions and mark changes. */
  versions?: ProposalVersion[]
  /** Extra signatures to print under the proposal (e.g. the lecturer's); the student's own comes with the version. */
  signatures?: ProposalSignature[]
  /** When given, an "export" menu offers the proposal / explanation as PDF or Word for the version on screen. */
  onPreview?: (version?: ProposalVersion) => Promise<Blob>
  onExport?: (kind: ExportKind, format: ExportFormat, version?: ProposalVersion, documentCode?: string) => Promise<void>
  /** Templates set on the step. With more than one, the toolbar offers a picker and the export menu lists each of them. */
  documentChoices?: { value: string; label: string }[]
  documentCode?: string
  onDocumentChange?: (code: string) => void
  /** The process settings can keep the explanation of changes away from reviewers. */
  hideExplanation?: boolean
  /** Extra information for the reviewer, shown in the left column (answers to other form fields). */
  sideInfo?: ReactNode
  /** Sticky area under the paper, e.g. the reviewer's decision controls. */
  footer?: ReactNode
  /** Side panel on the right (e.g. review comment form); the reader can show or hide it. */
  aside?: ReactNode
  asideTitle?: string
}

/** Reader for long proposals: A4-width paper, reading progress and a back-to-top button. */
export function ProposalReader({ open, onClose, title, subtitle, html, explanation, versions, signatures, onExport, onPreview, documentChoices, documentCode, onDocumentChange, hideExplanation, sideInfo, footer, aside, asideTitle = 'Nhận xét' }: ProposalReaderProps) {
  const { message } = App.useApp()
  const [exporting, setExporting] = useState(false)
  const [asideOpen, setAsideOpen] = useState(true)
  const [explainOpen, setExplainOpen] = useState(true)
  const list = versions && versions.length > 0 ? versions : undefined
  const [picked, setPicked] = useState(-1)
  const [compare, setCompare] = useState(false)
  const [zoom, setZoom] = useState(100)
  useEffect(() => { if (open) { setPicked(-1); setCompare(false); setZoom(100) } }, [open])
  const currentIndex = list ? (picked < 0 ? list.length - 1 : Math.min(picked, list.length - 1)) : 0
  const current = list?.[currentIndex]
  const previous = list && currentIndex > 0 ? list[currentIndex - 1] : undefined
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewError, setPreviewError] = useState('')
  const previewAvailable = !!onPreview
  const loadPreview = useEffectEvent(() => onPreview?.(current))
  useEffect(() => {
    if (!open || !previewAvailable) return
    let active = true
    let url = ''
    setPreviewUrl(''); setPreviewError('')
    void loadPreview()?.then(blob => {
      if (!active) return
      url = URL.createObjectURL(blob)
      setPreviewUrl(url)
    }).catch(error => { if (active) setPreviewError(error instanceof Error ? error.message : 'Không tạo được bản xem PDF') })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [open, previewAvailable, current?.id, html, documentCode])
  const showingPdf = previewAvailable && !compare

  const sourceHtml = current ? current.content : html
  // The explanation belongs to a revision; the final signed copy carries none, so show the latest one given up to this version.
  const sourceExplanation = current
    ? (list ?? []).slice(0, currentIndex + 1).reverse().find(v => v.explanation)?.explanation
    : explanation
  const { html: plain, words } = useMemo(() => prepare(sourceHtml), [sourceHtml])
  const content = useMemo(() => compare && previous ? diffHtml(prepare(previous.content).html, plain) : plain, [compare, previous, plain])
  // The proposal carries the registering student's signature only; the second student's one belongs to the explanation sheet.
  const allSignatures = useMemo(() => [...(signatures ?? []), ...(current?.signature ? [{ label: 'Sinh viên', image: current.signature }] : [])], [signatures, current?.signature])
  const explainRows = useMemo(() => parseExplanation(sourceExplanation)?.filter(r => r.request || r.revised || r.reason), [sourceExplanation])
  const explainedHtml = useMemo(() => explainRows ? '' : prepare(explanationToHtml(sourceExplanation)).html, [explainRows, sourceExplanation])
  const hasExplanation = !hideExplanation && (explainRows ? explainRows.length > 0 : !!explainedHtml)
  const hasLeft = hasExplanation || !!sideInfo
  const leftOpen = hasLeft && explainOpen
  const canExportExplanation = !!list?.some(v => v.explanation) || !!explanation
  const runExport = async (kind: ExportKind, format: ExportFormat, code?: string) => {
    if (!onExport) return
    setExporting(true)
    try { await onExport(kind, format, current, code) }
    catch (error) { message.error(error instanceof Error ? error.message : 'Không xuất được file. Vui lòng thử lại.') }
    finally { setExporting(false) }
  }
  const scroller = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const pages = Math.max(1, Math.round(words / 450))

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    setProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100)
  }

  const waitingForPdf = open && showingPdf && !previewUrl && !previewError
  return (<>
    {waitingForPdf && createPortal(<div className="document-preview-pending" onClick={onClose}>
      <Button type="text" shape="circle" className="document-preview-spinner" aria-label="Đang tạo PDF, bấm để hủy chờ" onClick={onClose}><Spinner size="lg" /></Button>
    </div>, document.body)}
    <DocumentReviewModal className="proposal-document-review" open={open && !waitingForPdf} onClose={onClose} title={title} tools={<>
          {documentChoices && documentChoices.length > 1 && onDocumentChange && <Select size="small" style={{ minWidth: 220 }} value={documentCode ?? documentChoices[0].value} onChange={onDocumentChange} options={documentChoices} aria-label="Chọn mẫu văn bản" />}
          {onExport && <Dropdown trigger={['click']} menu={{
            onClick: ({ key }) => {
              if (key.startsWith('doc|')) { const [, code, format] = key.split('|'); void runExport('proposal', format as ExportFormat, code); return }
              const [kind, format] = key.split(':') as [ExportKind, ExportFormat]; void runExport(kind, format)
            },
            items: documentChoices && documentChoices.length > 0
              ? documentChoices.flatMap(choice => [{ key: `doc|${choice.value}|pdf`, label: `${choice.label} (PDF)` }, { key: `doc|${choice.value}|docx`, label: `${choice.label} (Word)` }])
              : [
              { type: 'group', label: 'Đề cương', children: [{ key: 'proposal:pdf', label: 'Tải file PDF' }, { key: 'proposal:docx', label: 'Tải file Word' }] },
              { type: 'group', label: 'Giải trình chỉnh sửa', children: [{ key: 'explanation:pdf', label: 'Tải file PDF', disabled: !canExportExplanation }, { key: 'explanation:docx', label: 'Tải file Word', disabled: !canExportExplanation }] },
            ],
          }}><Button size="small" type="primary" icon={<DownloadOutlined />} loading={exporting}>Xuất file</Button></Dropdown>}
          {hasLeft && <Button size="small" className="document-explanation-button" type="primary" icon={<FileSearchOutlined />} aria-pressed={explainOpen} onClick={() => setExplainOpen(v => !v)}>{explainOpen ? 'Ẩn giải trình' : 'Giải trình chỉnh sửa'}</Button>}
          {aside && <Button size="small" type={asideOpen ? 'primary' : 'default'} icon={<EditOutlined />} aria-pressed={asideOpen} onClick={() => setAsideOpen(v => !v)}>{asideOpen ? `Ẩn ${asideTitle.toLowerCase()}` : asideTitle}</Button>}
        </>}
      footer={footer ? <div className={styles.readerFooter}>{footer}</div> : undefined}>
      {!showingPdf && <DocumentToolbar title="Đề cương" summary={`${words.toLocaleString('vi-VN')} từ · khoảng ${pages} trang A4`} zoom={zoom} onZoom={setZoom} />}
      <div className={styles.progress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ đọc"><span style={{ width: `${progress}%` }} /></div>
      {subtitle && <div className={styles.readerSubtitle}>{subtitle}</div>}
      {list && list.length > 1 && <div className={styles.versionBar}>
        <span>Phiên bản:</span>
        <Select size="small" style={{ minWidth: 260 }} value={currentIndex} onChange={value => { setPicked(value); if (value === 0) setCompare(false) }}
          options={list.map((v, i) => ({ value: i, label: `Lần ${i + 1}${i === list.length - 1 ? ' (mới nhất)' : ''}${v.submittedAt ? ` · ${versionDate(v.submittedAt)}` : ''}` }))} />
        <Switch size="small" checked={compare && !!previous} disabled={!previous} onChange={setCompare} aria-label="Đánh dấu thay đổi so với lần trước" />
        <span>Đánh dấu thay đổi so với lần {currentIndex} (<span className={styles.legendIns}>thêm</span> / <span className={styles.legendDel}>xóa</span>)</span>
      </div>}
      <div className={`${styles.readerRow} ${styles.workspaceRow}`}>
        {leftOpen && <aside className={styles.explain} aria-label="Thông tin kèm theo">
          {hasExplanation && <div className={styles.asideTitle}>Giải trình chỉnh sửa</div>}
          {!hasExplanation ? null : explainRows
            ? explainRows.map((row, index) => <section key={index} className={styles.explainItem}>
              <div className={styles.explainNo}>{index + 1}</div>
              <div><b>Yêu cầu chỉnh sửa</b><p>{row.request || '—'}</p></div>
              <div><b>Đã chỉnh sửa</b><p>{row.revised || '—'}</p></div>
              <div><b>Lý do không chỉnh sửa</b><p>{row.reason || 'Không có'}</p></div>
            </section>)
            : <div className={styles.view} dangerouslySetInnerHTML={{ __html: explainedHtml }} />}
          {sideInfo && <>{hasExplanation && <div style={{ height: 12 }} />}<div className={styles.asideTitle}>Thông tin đã nhập</div>{sideInfo}</>}
        </aside>}
      {showingPdf ? <div className={styles.pdfCanvas}>
        {previewError ? <Alert type="error" showIcon title="Không tạo được bản xem PDF" description={previewError} action={<Button onClick={() => setCompare(true)}>Xem nội dung văn bản</Button>} />
          : previewUrl ? <iframe title="Đề cương PDF" src={`${previewUrl}#view=FitH&navpanes=0`} />
          : <div className={styles.previewLoading}><Spinner size="lg" /></div>}
      </div> : <div className={styles.scroller} ref={scroller} onScroll={onScroll}>
        {content
          ? <article style={{ zoom: zoom / 100 }} className={`${styles.paper} ${styles.view}`} dangerouslySetInnerHTML={{ __html: content }} />
          : <Empty style={{ marginTop: 80 }} description="Chưa có nội dung đề cương" />}
        {content && allSignatures.length > 0 && <div className={styles.signBlock}><div className={styles.signTitle}>Chữ ký xác nhận</div><div className={styles.signRow}>{allSignatures.map(sig => <figure key={sig.label}><img src={sig.image} alt={`Chữ ký: ${sig.label}`} /><figcaption>{sig.label}</figcaption></figure>)}</div></div>}
        {progress > 5 && <Button className={styles.toTop} shape="circle" icon={<VerticalAlignTopOutlined />} aria-label="Lên đầu trang" onClick={() => scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })} />}
      </div>}
        {aside && asideOpen && <aside className={styles.aside} aria-label={asideTitle}><div className={styles.asideTitle}>{asideTitle}</div>{aside}</aside>}
      </div>
    </DocumentReviewModal>
  </>)
}
