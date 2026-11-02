import DOMPurify from 'dompurify'
import type { StepField, Submission } from '@/services/api/workflowService'
import { htmlToWordXml } from './htmlToWord'
import { parseStepConfig } from './stepConfigParse'

/**
 * Variables of a thesis: every field a step's form defined (by its tag) with the value typed in. They are read back from the
 * saved submissions, newest answer winning, so a later step can use what an earlier one collected.
 */
export interface StepVariable {
  tag: string
  label: string
  type: StepField['type']
  stepKey: string
  stepName?: string
  reviewerView?: boolean
  columns?: StepField['columns']
  /** The value as typed in (text, rich text HTML, rows of a table, a date). */
  value: unknown
  submittedAt: string
}

const parseJson = (raw?: string | null): Record<string, unknown> | null => { try { return raw ? JSON.parse(raw) as Record<string, unknown> : null } catch { return null } }

/** Oldest submission first, so later answers replace earlier ones. */
export function variablesOf(submissions: Submission[]): StepVariable[] {
  const latest = new Map<string, StepVariable>()
  for (const submission of [...submissions].sort((a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime())) {
    const answers = parseJson(submission.form_data)
    if (!answers) continue
    const fields = parseStepConfig(submission.form_config)?.fields ?? []
    for (const [tag, value] of Object.entries(answers)) {
      const field = fields.find(item => item.tag === tag)
      latest.set(`${submission.step_key}|${tag}`, { tag, label: field?.label || tag, type: field?.type ?? 'text', reviewerView: field?.reviewerView, columns: field?.columns, stepKey: submission.step_key, stepName: submission.step_name, value, submittedAt: submission.submitted_at })
    }
  }
  return [...latest.values()]
}

const dateText = (value: string) => { const [y, m, d] = value.split('-'); return y && m && d ? `${d}/${m}/${y}` : value }

/** The value in the shape a Word template expects: rich text as Word XML (for {@tag}), tables as rows, dates as dd/mm/yyyy. */
function templateValue(variable: StepVariable): unknown {
  const value = variable.value
  if (variable.type === 'richtext') return htmlToWordXml(DOMPurify.sanitize(String(value ?? '')))
  if (variable.type === 'table' && Array.isArray(value)) return (value as Record<string, unknown>[]).map((row, index) => ({ no: index + 1, ...row }))
  if (variable.type === 'date') return dateText(String(value ?? ''))
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

/**
 * Data for a Word template: `{tag}` is the latest value of that variable, and `{step.tag}` (for example
 * `{midtermReport.note}`) picks the one a particular step collected.
 */
export function variablesForTemplate(variables: StepVariable[]): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  const byStep: Record<string, Record<string, unknown>> = {}
  for (const variable of variables) {
    const value = templateValue(variable)
    data[variable.tag] = value
    ;(byStep[variable.stepKey] ??= {})[variable.tag] = value
  }
  return { ...data, ...byStep }
}
