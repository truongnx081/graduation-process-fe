import { useEffect, useMemo, useState } from 'react'
import { Alert, App, Button, DatePicker, Input, RichTextEditor, RichTextView, Select, SignaturePad, SimpleDataTable, Space, Steps, Upload } from '@/components/ui'
import { FileTextOutlined, UploadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type StepConfig, type StepField, type Task } from '@/services/api/workflowService'
import { parseStepConfig } from './stepConfigParse'
import { variablesOf } from './stepVariables'

const MAX_BYTES = 20 * 1024 * 1024
type Answers = Record<string, unknown>
type Row = Record<string, string>

/** Settings of a step as saved by the admin. Steps without any keep the original report form: a PDF and an optional note. */
export { parseStepConfig }
const FALLBACK: StepConfig = { requireUpload: true, fields: [{ label: 'Ghi chú gửi giảng viên', tag: 'note', type: 'textarea' }] }

const isEmpty = (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0)

/** A select field: its choices are typed into the settings, or read from the round (lecturers, students). */
function SelectField({ field, phaseId, value, onChange, disabled }: { field: StepField; phaseId?: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const source = field.source ?? 'STATIC'
  const [loaded, setLoaded] = useState<string[]>([])
  useEffect(() => {
    if (source === 'STATIC' || !phaseId) return
    let active = true
    const load = source === 'LECTURERS'
      ? workflowService.core.lecturers(phaseId).then(rows => rows.filter(row => row.active).map(row => row.full_name))
      : workflowService.core.studentCandidates(phaseId).then(rows => rows.map(row => `${row.full_name} (${row.username})`))
    void load.then(names => { if (active) setLoaded(names) }).catch(() => undefined)
    return () => { active = false }
  }, [source, phaseId])
  const choices = source === 'STATIC' ? field.options ?? [] : loaded
  return <Select showSearch allowClear optionFilterProp="label" disabled={disabled} value={value || undefined} onChange={next => onChange(next ?? '')} placeholder="Chọn" options={choices.map(choice => ({ value: choice, label: choice }))} />
}

/** A table field: the user adds as many rows as needed, one input per column. */
function TableField({ field, value, onChange }: { field: StepField; value: Row[]; onChange: (rows: Row[]) => void }) {
  const columns = field.columns ?? []
  const rows = value.length ? value : [{}]
  const update = (index: number, tag: string, text: string) => onChange(rows.map((row, i) => i === index ? { ...row, [tag]: text } : row))
  return <div style={{ overflowX: 'auto' }}>
    <div style={{ minWidth: 120 * columns.length + 90, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `48px repeat(${columns.length}, minmax(0, 1fr)) 64px`, gap: 8, fontWeight: 600, fontSize: 12, color: '#536579' }}>
        <span style={{ textAlign: 'center' }}>STT</span>{columns.map(column => <span key={column.tag}>{column.label}</span>)}<span />
      </div>
      {rows.map((row, index) => <div key={index} style={{ display: 'grid', gridTemplateColumns: `48px repeat(${columns.length}, minmax(0, 1fr)) 64px`, gap: 8, alignItems: 'start' }}>
        <span style={{ textAlign: 'center', paddingTop: 5, fontWeight: 600 }}>{index + 1}</span>
        {columns.map(column => <Input.TextArea key={column.tag} aria-label={`${column.label} (dòng ${index + 1})`} autoSize={{ minRows: 2, maxRows: 10 }} value={row[column.tag] ?? ''} onChange={event => update(index, column.tag, event.target.value)} />)}
        <Button size="small" danger disabled={rows.length === 1 && !Object.values(row).some(Boolean)} onClick={() => onChange(rows.length > 1 ? rows.filter((_, i) => i !== index) : [])}>Xóa</Button>
      </div>)}
      <div><Button size="small" onClick={() => onChange([...rows, {}])}>Thêm dòng</Button></div>
    </div>
  </div>
}

/** The input for one form field, by its type. Used by every form the step settings describe. */
export function FieldInput({ field, value, onChange, disabled, phaseId }: { field: StepField; value: unknown; onChange: (value: unknown) => void; disabled?: boolean; phaseId?: string }) {
  switch (field.type) {
    case 'textarea': return <Input.TextArea rows={3} maxLength={4000} showCount disabled={disabled} value={(value as string) ?? ''} onChange={event => onChange(event.target.value)} />
    case 'richtext': return <RichTextEditor value={(value as string) ?? ''} onChange={text => onChange(text)} disabled={disabled} placeholder="Nhập nội dung. Có thể dùng danh sách và bảng." />
    case 'date': return <DatePicker style={{ width: '100%' }} disabled={disabled} value={value ? dayjs(value as string) : null} onChange={date => onChange(date ? date.format('YYYY-MM-DD') : '')} />
    case 'table': return <TableField field={field} value={(value as Row[]) ?? []} onChange={rows => onChange(rows)} />
    case 'select': return <SelectField field={field} phaseId={phaseId} disabled={disabled} value={(value as string) ?? ''} onChange={text => onChange(text)} />
    case 'file': return null
    default: return <Input maxLength={255} disabled={disabled} value={(value as string) ?? ''} onChange={event => onChange(event.target.value)} />
  }
}

/**
 * The student's form for one submit step, built from the step's settings: its fields (split over pages when there are
 * several), the PDF upload and the signature. Nothing here is specific to a step, so steps added in the editor work too.
 */
export function DynamicStepForm({ task, userId, onDone }: { task: Task; userId: string; onDone: () => void }) {
  const { message } = App.useApp()
  const config = useMemo(() => parseStepConfig(task.stepConfig) ?? FALLBACK, [task.stepConfig])
  const fields = useMemo(() => (config.fields ?? []).filter(field => field?.tag && field.label), [config])
  const pages = config.pages && config.pages.length > 1 ? config.pages : null
  const [page, setPage] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  // A tag shared with an earlier step is one variable: what was typed there is filled in here, and changing it here updates it.
  const [sharedFrom, setSharedFrom] = useState<Record<string, string>>({})
  const [pdf, setPdf] = useState<File | null>(null)
  const [signature, setSignature] = useState('')
  const [saving, setSaving] = useState(false)
  const locked = !!task.lockedBy
  const [phaseId, setPhaseId] = useState<string>()
  useEffect(() => {
    if (!task.thesisId) return
    let active = true
    void workflowService.theses.submissions(task.thesisId).then(rows => {
      if (!active) return
      const earlier = variablesOf(rows).filter(variable => variable.stepKey !== task.taskDefinitionKey)
      const filled: Answers = {}
      const from: Record<string, string> = {}
      for (const field of fields) {
        const shared = earlier.filter(variable => variable.tag === field.tag).at(-1)
        if (shared && shared.type === field.type) { filled[field.tag as string] = shared.value; from[field.tag as string] = shared.stepName || shared.stepKey }
      }
      setAnswers(current => ({ ...filled, ...current })); setSharedFrom(from)
    }).catch(() => undefined)
    return () => { active = false }
  }, [task.thesisId, task.taskDefinitionKey, fields])
  useEffect(() => { if (task.thesisId) void workflowService.theses.get(task.thesisId).then(thesis => setPhaseId(thesis.phaseId)).catch(() => undefined) }, [task.thesisId])
  const needsUpload = config.requireUpload ?? true
  const needsSignature = !!config.signatureMode && config.signatureMode !== 'NONE'
  const fieldsOf = (index: number) => fields.filter(field => !pages || Math.min(Math.max(field.page ?? 1, 1), pages.length) === index + 1)
  const set = (tag: string, value: unknown) => setAnswers(current => ({ ...current, [tag]: value }))
  const pick = (file: File) => { if (file.size > MAX_BYTES) message.error('File tối đa 20MB'); else setPdf(file); return false }
  const lastPage = !pages || page === pages.length - 1

  const missing = (list: StepField[]) => list.find(field => field.required && field.type !== 'file' && isEmpty(answers[field.tag as string]))
  const next = () => {
    const gap = missing(fieldsOf(page))
    if (gap) { message.error(`Cần nhập: ${gap.label}`); return }
    setPage(current => current + 1)
  }

  const submit = async () => {
    const gap = missing(fields)
    if (gap) { message.error(`Cần nhập: ${gap.label}`); return }
    if (needsUpload && !pdf) { message.error('Vui lòng đính kèm file PDF.'); return }
    if (needsSignature && !signature) { message.error('Vui lòng ký xác nhận trước khi nộp.'); return }
    if (!task.thesisId) { message.error('Không xác định được đề tài'); return }
    const data: Answers = {}
    for (const field of fields) { const value = answers[field.tag as string]; if (!isEmpty(value)) data[field.tag as string] = value }
    const firstText = fields.map(field => answers[field.tag as string]).find(value => typeof value === 'string' && value.trim()) as string | undefined
    setSaving(true)
    try {
      const attachmentUrl = pdf ? (await workflowService.theses.uploadAttachment(task.thesisId, pdf)).url : undefined
      if (!task.canComplete && task.canClaim) await workflowService.tasks.claim(task.id, userId)
      await workflowService.tasks.complete(task.id, {
        content: (firstText ?? '').replace(/<[^>]+>/g, '').trim().slice(0, 500) || (pdf ? `Đã nộp file đính kèm: ${pdf.name}` : 'Đã nộp biểu mẫu'),
        ...(attachmentUrl ? { attachmentUrl } : {}), formData: data, ...(needsSignature ? { signature } : {}),
      })
      message.success('Đã nộp bài')
      setPdf(null); setAnswers({}); setSignature(''); setPage(0); onDone()
    } catch (err) { message.error(friendlyError(err, 'Không nộp được bài. Vui lòng thử lại.')) }
    finally { setSaving(false) }
  }

  const control = (field: StepField) => field.type === 'file' ? null : <FieldInput field={field} value={answers[field.tag as string]} onChange={value => set(field.tag as string, value)} disabled={locked} phaseId={phaseId} />

  return <div>
    {locked && <Alert type="warning" showIcon style={{ marginBottom: 12 }} title={`Bạn đang bị khóa nộp bởi ${task.lockedBy}. Bạn vẫn xem được hồ sơ nhưng không thể nộp.`} />}
    {pages && <Steps size="small" current={page} items={pages.map(title => ({ title }))} style={{ marginBottom: 20 }} />}
    {fieldsOf(page).filter(field => field.type !== 'file').map(field => <div key={field.tag} style={{ marginBottom: 16 }}>
      <div style={{ marginBottom: 6 }}>{field.label}{field.required && <span style={{ color: '#ff4d4f' }}> *</span>}</div>
      {field.hint && <small style={{ display: 'block', marginBottom: 6, color: '#536579' }}>{field.hint}</small>}
      {control(field)}
      {sharedFrom[field.tag as string] && <small style={{ display: 'block', marginTop: 4, color: '#8a94a6' }}>Lấy từ bước "{sharedFrom[field.tag as string]}". Sửa ở đây thì giá trị chung của các bước sau cũng đổi theo.</small>}
    </div>)}
    {lastPage && <>
      {needsUpload && <div style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 6 }}>File PDF <span style={{ color: '#ff4d4f' }}>*</span></div>
        {pdf
          ? <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '1px solid #d9d9d9', borderRadius: 8 }}>
            <FileTextOutlined style={{ fontSize: 22, color: '#d4380d' }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pdf.name}</div>
              <small style={{ color: '#8a94a6' }}>{(pdf.size / 1024 / 1024).toFixed(2)} MB</small>
            </div>
            <Upload accept=".pdf,application/pdf" maxCount={1} showUploadList={false} disabled={locked} beforeUpload={pick}><Button size="small" disabled={locked}>Đổi file</Button></Upload>
            <Button size="small" danger disabled={locked} onClick={() => setPdf(null)}>Xóa</Button>
          </div>
          : <Upload.Dragger accept=".pdf,application/pdf" maxCount={1} multiple={false} showUploadList={false} disabled={locked} beforeUpload={pick}>
            <p className="ant-upload-drag-icon"><UploadOutlined /></p>
            <p className="ant-upload-text">Kéo thả file PDF vào đây hoặc bấm để chọn</p>
            <p className="ant-upload-hint">Chỉ nhận 1 file PDF, tối đa 20MB</p>
          </Upload.Dragger>}
      </div>}
      {needsSignature && <div style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 6 }}>Chữ ký xác nhận <span style={{ color: '#ff4d4f' }}>*</span></div>
        <SignaturePad value={signature} onChange={setSignature} disabled={locked} />
      </div>}
    </>}
    <Space style={{ marginTop: 8 }}>
      {pages && page > 0 && <Button onClick={() => setPage(current => current - 1)}>Quay lại</Button>}
      {lastPage
        ? <Button type="primary" loading={saving} disabled={locked || !(task.canComplete || task.canClaim)} onClick={() => void submit()}>Nộp bài</Button>
        : <Button type="primary" onClick={next}>Tiếp tục</Button>}
    </Space>
  </div>
}

/** Read-only view of what was typed into a step's form, labelled from the step's settings. */
export function FormDataView({ data, config }: { data?: string | null; config?: string | null }) {
  const answers = useMemo<Answers | null>(() => { try { return data ? JSON.parse(data) as Answers : null } catch { return null } }, [data])
  const fields = useMemo(() => (parseStepConfig(config)?.fields ?? []).filter(field => field?.tag), [config])
  if (!answers) return null
  const known = new Set(fields.map(field => field.tag))
  const entries = [...fields.filter(field => !isEmpty(answers[field.tag as string])), ...Object.keys(answers).filter(tag => !known.has(tag)).map(tag => ({ label: tag, tag, type: 'text' as const }))]
  if (entries.length === 0) return null
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
    {entries.map(field => {
      const value = answers[field.tag as string]
      return <div key={field.tag}>
        <div style={{ fontWeight: 600, fontSize: 12, color: '#536579', marginBottom: 2 }}>{field.label}</div>
        {field.type === 'richtext' ? <RichTextView html={String(value ?? '')} />
          : field.type === 'table' && Array.isArray(value) ? <SimpleDataTable<Record<string, string | number>> rowKey="no" pagination={false} scroll={{ x: undefined }}
            dataSource={(value as Row[]).map((row, index) => ({ ...row, no: index + 1 }))}
            columns={[{ title: 'STT', dataIndex: 'no', width: 56 }, ...(field.columns ?? []).map(column => ({ title: column.label, dataIndex: column.tag, render: (cell: string) => <span style={{ whiteSpace: 'pre-wrap' }}>{cell ?? ''}</span> }))]} />
          : <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(value ?? '')}</div>}
      </div>
    })}
  </div>
}
