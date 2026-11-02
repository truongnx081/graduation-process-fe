import { useEffect, useMemo, useState } from 'react'
import { App, Button, Empty, SimpleDataTable, Space } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type DocumentTemplate, type Thesis, type WorkflowStep } from '@/services/api/workflowService'
import { exportDocument } from './documentExport'
import { parseStepConfig } from './stepConfigParse'
import { TemplatePreviewModal } from './TemplatePreview'

interface Row { code: string; name: string; steps: string }

/**
 * The Word templates set on the steps of the thesis's process, filled with the thesis data: view as PDF or download as Word/PDF.
 * A template used by several steps is listed once. Templates that do not fit the group (1 or 2 students) are left out.
 */
export function ThesisDocumentsTab({ thesis }: { thesis: Thesis }) {
  const { message } = App.useApp()
  const [steps, setSteps] = useState<WorkflowStep[]>([])
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [groupSize, setGroupSize] = useState(1)
  const [hasExplanation, setHasExplanation] = useState(false)
  const [loading, setLoading] = useState(true)
  const [viewing, setViewing] = useState<Row | null>(null)
  const [busy, setBusy] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    void Promise.all([
      workflowService.core.roundSteps(thesis.phaseId), workflowService.documents.list(),
      workflowService.theses.members(thesis.id).catch(() => []), workflowService.theses.submissions(thesis.id).catch(() => []),
    ]).then(([stepRows, templateRows, members, submissions]) => {
      if (!active) return
      setSteps(stepRows); setTemplates(templateRows); setGroupSize(Math.min(Math.max(members.length, 1), 2)); setHasExplanation(submissions.some(item => !!item.explanation))
    }).catch(() => undefined).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [thesis.id, thesis.phaseId])

  const rows = useMemo<Row[]>(() => {
    const byCode = new Map<string, Row>()
    for (const step of steps) {
      for (const document of parseStepConfig(step.config)?.documents ?? []) {
        if (document.students && document.students !== groupSize) continue
        if (!hasExplanation && document.code.startsWith('GIAITRINH')) continue
        const existing = byCode.get(document.code)
        if (existing) existing.steps += `, ${step.label}`
        else byCode.set(document.code, { code: document.code, name: templates.find(template => template.code === document.code)?.name ?? document.code, steps: step.label })
      }
    }
    return [...byCode.values()]
  }, [steps, templates, groupSize, hasExplanation])

  const download = async (row: Row, format: 'docx' | 'pdf') => {
    setBusy(`${row.code}:${format}`)
    try { await exportDocument(thesis.id, row.code, format) }
    catch (error) { message.error(friendlyError(error, 'Không xuất được file. Vui lòng thử lại.')) }
    finally { setBusy('') }
  }

  return <>
    {rows.length === 0 && !loading
      ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Quy trình chưa gán mẫu văn bản nào cho các bước" />
      : <SimpleDataTable<Row> rowKey="code" dataSource={rows} loading={loading} pagination={false} scroll={{ x: undefined }} columns={[
        { title: 'Mẫu văn bản', dataIndex: 'name' },
        { title: 'Dùng ở bước', dataIndex: 'steps' },
        { title: '', key: 'actions', width: 280, render: (_: unknown, row) => <Space size={4} style={{ whiteSpace: 'nowrap', flexWrap: 'nowrap' }}>
          <Button size="small" onClick={() => setViewing(row)}>Xem PDF</Button>
          <Button size="small" loading={busy === `${row.code}:docx`} onClick={() => void download(row, 'docx')}>Word</Button>
          <Button size="small" loading={busy === `${row.code}:pdf`} onClick={() => void download(row, 'pdf')}>PDF</Button>
        </Space> },
      ]} />}
    <TemplatePreviewModal code={viewing?.code ?? null} name={viewing?.name} thesisId={thesis.id} onClose={() => setViewing(null)} />
  </>
}
