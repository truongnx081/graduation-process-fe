import { RichTextView, SimpleDataTable } from '@/components/ui'
import type { StepVariable } from './stepVariables'

const dateText = (value: string) => { const [y, m, d] = value.split('-'); return y && m && d ? `${d}/${m}/${y}` : value }
type Row = Record<string, string>

/** One variable's value, by its type: text, a date, rich text, or the rows of a table. */
export function VariableValue({ variable }: { variable: Pick<StepVariable, 'type' | 'value'> & { columns?: { label: string; tag: string }[] } }) {
  const { type, value } = variable
  if (type === 'richtext') return <RichTextView html={String(value ?? '')} />
  if (type === 'table' && Array.isArray(value)) {
    const columns = variable.columns?.length ? variable.columns : Object.keys((value[0] ?? {}) as Row).map(tag => ({ label: tag, tag }))
    return <SimpleDataTable<Record<string, string | number>> rowKey="no" pagination={false} scroll={{ x: undefined }}
      dataSource={(value as Row[]).map((row, index) => ({ ...row, no: index + 1 }))}
      columns={[{ title: 'STT', dataIndex: 'no', width: 56 }, ...columns.map(column => ({ title: column.label, dataIndex: column.tag, render: (cell: string) => <span style={{ whiteSpace: 'pre-wrap' }}>{cell ?? ''}</span> }))]} />
  }
  if (type === 'date') return <span>{dateText(String(value ?? ''))}</span>
  return <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(value ?? '')}</div>
}

/** Labelled list of variables, each with the step that collected it. */
export function VariableList({ variables }: { variables: StepVariable[] }) {
  return <>{variables.map(variable => <div key={`${variable.stepKey}|${variable.tag}`} style={{ marginBottom: 10 }}>
    <div style={{ color: '#8a94a6', fontSize: 12 }}>{variable.label} · {variable.stepName || variable.stepKey}</div>
    <VariableValue variable={variable} />
  </div>)}</>
}
