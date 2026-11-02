import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { App, Button, Dropdown, Modal, RichTextView, Space } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type DocumentTemplate, type StepConfig, type StepDocument, type StepField, type Thesis } from '@/services/api/workflowService'
import { exportDocument } from './documentExport'
import { variablesOf, type StepVariable } from './stepVariables'
import { VariableValue } from './VariableList'
import { parseStepConfig } from './DynamicStepForm'

/** What the registration form asked for, used when the process has no settings saved for the first step. */
const DEFAULT_FIELDS: StepField[] = [
  { label: 'Tên đề tài (tiếng Việt)', tag: 'title', type: 'text' }, { label: 'Tên đề tài (tiếng Anh)', tag: 'title_en', type: 'text' },
  { label: 'Giảng viên hướng dẫn', tag: 'supervisor', type: 'select' }, { label: 'Sinh viên cùng nhóm', tag: 'student2', type: 'select' },
  { label: 'Nội dung đề cương', tag: 'content', type: 'richtext' },
]
/** Templates used when the process has none saved for the first step. */
const DEFAULT_DOCUMENTS: StepDocument[] = [{ code: 'DECUONG' }, { code: 'GIAITRINH_1', students: 1 }, { code: 'GIAITRINH_2', students: 2 }]

export interface SubmittedStep {
  config: StepConfig | null
  partner: string
  /** The templates set on the first step that fit this group (1 or 2 students) and have something to fill in. */
  choices: { value: string; label: string }[]
  /** Latest answers to the form fields (by tag), including the extra ones the process defines. */
  variables: StepVariable[]
}

/** Settings of the first step plus what is needed to read them for one thesis. Loads only while `enabled`. */
export function useSubmittedStep(thesis: Thesis, enabled: boolean, hasExplanation: boolean): SubmittedStep {
  const [config, setConfig] = useState<StepConfig | null>(null)
  const [partner, setPartner] = useState('')
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [variables, setVariables] = useState<StepVariable[]>([])
  useEffect(() => {
    if (!enabled) return
    let active = true
    void workflowService.core.roundSteps(thesis.phaseId).then(steps => { if (active) setConfig(parseStepConfig(steps.find(step => step.step_key === 'submitProposal')?.config)) }).catch(() => undefined)
    void workflowService.theses.members(thesis.id).then(members => { if (active) setPartner(members.find(member => member.userId !== thesis.student?.id)?.user?.fullName ?? '') }).catch(() => undefined)
    void workflowService.documents.list().then(items => { if (active) setTemplates(items) }).catch(() => undefined)
    void workflowService.theses.submissions(thesis.id).then(rows => { if (active) setVariables(variablesOf(rows)) }).catch(() => undefined)
    return () => { active = false }
  }, [enabled, thesis.id, thesis.phaseId, thesis.student?.id])
  const groupSize = partner ? 2 : 1
  const choices = useMemo(() => (config?.documents ?? DEFAULT_DOCUMENTS)
    .filter(item => !item.students || item.students === groupSize)
    .filter(item => hasExplanation || !item.code.startsWith('GIAITRINH'))
    .map(item => ({ value: item.code, label: templates.find(template => template.code === item.code)?.name ?? item.code }))
    .sort((a, b) => Number(b.value === config?.defaultDocument) - Number(a.value === config?.defaultDocument)),
  [config, groupSize, hasExplanation, templates])
  return { config, partner, choices, variables }
}

/**
 * "View what was sent": the first step's submission shown with the labels, order and pages the process settings give its
 * form, so the student sees the same fields they filled in (and nothing the settings leave out). "Xem file" opens the same
 * document reader lecturers and Faculty use; "Xuất file" downloads any of the templates set on the step.
 */
export function SubmittedContentModal({ open, onClose, thesis, content, step, onViewFile }: { open: boolean; onClose: () => void; thesis: Thesis; content: string; step: SubmittedStep; onViewFile: () => void }) {
  const { message } = App.useApp()
  const [exporting, setExporting] = useState(false)
  const fields = useMemo(() => (step.config?.fields?.length ? step.config.fields : DEFAULT_FIELDS).filter(field => field?.tag && field.label), [step.config])
  const pages = step.config?.pages && step.config.pages.length > 1 ? step.config.pages : null
  const pageOf = (field: StepField) => pages ? Math.min(Math.max(field.page ?? (field.tag === 'content' ? pages.length : 1), 1), pages.length) - 1 : 0
  const valueOf = (field: StepField): ReactNode => {
    switch (field.tag) {
      case 'title': return thesis.title
      case 'title_en': return thesis.titleEn
      case 'supervisor': return thesis.lecturer?.fullName
      case 'student2': return step.partner
      case 'content': return content && content.replace(/<[^>]+>/g, '').trim() ? <RichTextView html={content} /> : undefined
      default: { const variable = step.variables.filter(item => item.tag === field.tag).at(-1); return variable ? <VariableValue variable={{ type: field.type, value: variable.value, columns: field.columns }} /> : undefined }
    }
  }
  const SHOWN_BY_THESIS = ['title', 'title_en', 'supervisor', 'student2', 'content']
  // The fixed fields come from the thesis; every other field of the form is read back from the submitted answers by its tag.
  const known = fields.filter(field => field.type !== 'file' && (SHOWN_BY_THESIS.includes(field.tag as string) || step.variables.some(variable => variable.tag === field.tag)))
  const groups = (pages ?? ['']).map((title, index) => ({ title, items: known.filter(field => pageOf(field) === index) })).filter(group => group.items.length > 0)

  const exportFile = async (code: string, format: 'docx' | 'pdf') => {
    setExporting(true)
    try { await exportDocument(thesis.id, code, format) }
    catch (error) { message.error(friendlyError(error, 'Không xuất được file. Vui lòng thử lại.')) }
    finally { setExporting(false) }
  }

  return <Modal open={open} title="Nội dung đã gửi" width={760} onCancel={onClose} destroyOnHidden
    footer={<Space>
      <Button disabled={step.choices.length === 0} onClick={onViewFile}>Xem file</Button>
      <Dropdown trigger={['click']} disabled={step.choices.length === 0} menu={{
        items: step.choices.flatMap(choice => [{ key: `${choice.value}:docx`, label: `${choice.label} (Word)` }, { key: `${choice.value}:pdf`, label: `${choice.label} (PDF)` }]),
        onClick: ({ key }) => { const [code, format] = key.split(':'); void exportFile(code, format as 'docx' | 'pdf') },
      }}><Button loading={exporting} disabled={step.choices.length === 0}>Xuất file</Button></Dropdown>
      <Button type="primary" onClick={onClose}>Đóng</Button>
    </Space>}>
    {groups.map(group => <div key={group.title || 'all'} style={{ marginBottom: 16 }}>
      {pages && <div style={{ fontWeight: 600, margin: '0 0 8px', paddingBottom: 4, borderBottom: '1px solid #e5e7eb' }}>{group.title}</div>}
      {group.items.map(field => {
        const value = valueOf(field)
        return <div key={field.tag} style={{ display: 'flex', gap: 12, padding: '6px 0' }}>
          <div style={{ width: 200, flex: 'none', color: '#536579' }}>{field.label}</div>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{value || <span style={{ color: '#8a94a6' }}>—</span>}</div>
        </div>
      })}
    </div>)}
  </Modal>
}
