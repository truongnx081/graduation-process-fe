import { Button, Input } from '@/components/ui'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { emptyExplanationRow, type ExplanationRow } from '@/components/ui'

const columns: { key: keyof ExplanationRow; label: string; placeholder: string }[] = [
  { key: 'request', label: 'Nội dung HĐ yêu cầu chỉnh sửa', placeholder: 'Chép lại ý Hội đồng/Khoa yêu cầu' },
  { key: 'revised', label: 'Nội dung đã chỉnh sửa', placeholder: 'Đã chỉnh sửa như thế nào, ở mục nào' },
  { key: 'reason', label: 'Lý do không chỉnh sửa', placeholder: 'Chỉ điền nếu không chỉnh sửa' },
]
const grid = '48px repeat(3, minmax(0, 1fr)) 40px'

/** Row-by-row form for explaining what was changed; each row is a requested change. */
export function ExplanationForm({ value, onChange, disabled }: { value: ExplanationRow[]; onChange: (rows: ExplanationRow[]) => void; disabled?: boolean }) {
  const update = (index: number, key: keyof ExplanationRow, text: string) => onChange(value.map((row, i) => i === index ? { ...row, [key]: text } : row))
  const remove = (index: number) => onChange(value.length > 1 ? value.filter((_, i) => i !== index) : [emptyExplanationRow()])
  return <div style={{ overflowX: 'auto' }}>
    <div style={{ minWidth: 760, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: grid, gap: 8, fontWeight: 600, fontSize: 12, color: '#536579' }}>
        <span style={{ textAlign: 'center' }}>STT</span>
        {columns.map(c => <span key={c.key}>{c.label}</span>)}
        <span />
      </div>
      {value.map((row, index) => <div key={index} style={{ display: 'grid', gridTemplateColumns: grid, gap: 8, alignItems: 'start' }}>
        <span style={{ textAlign: 'center', paddingTop: 5, fontWeight: 600 }}>{index + 1}</span>
        {columns.map(c => <Input.TextArea key={c.key} aria-label={`${c.label} (dòng ${index + 1})`} autoSize={{ minRows: 3, maxRows: 12 }} disabled={disabled} placeholder={c.placeholder} value={row[c.key]} onChange={e => update(index, c.key, e.target.value)} />)}
        <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa dòng ${index + 1}`} disabled={disabled || (value.length === 1 && !row.request && !row.revised && !row.reason)} onClick={() => remove(index)} />
      </div>)}
      <div><Button icon={<PlusOutlined />} disabled={disabled} onClick={() => onChange([...value, emptyExplanationRow()])}>Thêm dòng</Button></div>
    </div>
  </div>
}
