import { useEffect, useState } from 'react'
import { Alert, App, Button, InputNumber, Space, Tag, Upload } from '@/components/ui'
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { workflowService, type SimilarityResult, type Task } from '@/services/api/workflowService'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'

export function SimilarityHistory({ thesisId }: { thesisId: string }) {
  const { message } = App.useApp()
  const [items, setItems] = useState<SimilarityResult[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setItems([])
    void workflowService.similarity.list(thesisId).then(rows => { if (active) setItems(rows) })
      .catch(e => { if (active) setError(friendlyError(e, 'Không tải được kết quả trùng lặp')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [thesisId])
  const download = async (item: SimilarityResult) => {
    try {
      const bytes = await workflowService.similarity.download(thesisId, item.id)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
      const link = document.createElement('a'); link.href = url; link.download = item.file_name; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (e) { message.error(friendlyError(e, 'Không tải được file kết quả')) }
  }
  return <>
    {error && <Alert type="error" showIcon title={error} />}
    {loading ? <p>Đang tải kết quả…</p> : !error && items.length === 0 ? <p>Chưa ghi nhận kết quả trùng lặp.</p> : items.map(item => <div key={item.id} style={{ marginBottom: 12 }}>
      <Space wrap><Tag color="blue">Trùng lặp: {Number(item.percentage)}%</Tag><span>{item.recorded_by} · {new Date(item.recorded_at).toLocaleString('vi-VN')}</span></Space>
      <div><Button type="link" icon={<DownloadOutlined />} onClick={() => void download(item)}>{item.file_name}</Button></div>
    </div>)}
  </>
}

export function SimilarityResultForm({ task, canClaim, disabled, onClaim, onSaved, onBusy }: {
  task: Task; canClaim: boolean; disabled: boolean; onClaim: () => void; onSaved: () => void; onBusy: (busy: boolean) => void
}) {
  const { message } = App.useApp()
  const [file, setFile] = useState<File>()
  const [percentage, setPercentage] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const valid = percentage !== null && Number.isFinite(percentage) && percentage >= 0 && percentage <= 100 && Math.abs(percentage * 100 - Math.round(percentage * 100)) < 0.000001
  const save = async () => {
    if (!file || !valid || disabled || saving) return
    setSaving(true); onBusy(true)
    try {
      await workflowService.similarity.save(task.id, percentage!, file)
      message.success('Đã lưu kết quả trùng lặp và chuyển sang bước tiếp theo')
      onSaved()
    } catch (e) { message.error(friendlyError(e, 'Không lưu được kết quả trùng lặp')) }
    finally { setSaving(false); onBusy(false) }
  }
  return <>
    <div className="report-review-panel-title">Ghi nhận kết quả trùng lặp</div>
    <p className="report-review-panel-hint">Tải kết quả từ hệ thống kiểm tra bên ngoài và nhập tỷ lệ ghi trên báo cáo.</p>
    <label style={{ display: 'block', marginBottom: 8 }}>1. File kết quả kiểm tra (PDF, tối đa 5MB)</label>
    <Upload accept=".pdf,application/pdf" maxCount={1} showUploadList={false} disabled={saving || disabled} beforeUpload={next => {
      if (!next.name.toLowerCase().endsWith('.pdf') || next.size === 0 || next.size > 5 * 1024 * 1024) message.error('Chọn file PDF không trống, tối đa 5MB')
      else setFile(next)
      return false
    }}><Button icon={<UploadOutlined />} disabled={saving || disabled}>{file ? 'Đổi file kết quả' : 'Tải file kết quả'}</Button></Upload>
    {file && <p style={{ overflowWrap: 'anywhere' }}>{file.name} <Button size="small" type="text" disabled={saving} onClick={() => setFile(undefined)}>Bỏ file</Button></p>}
    <label htmlFor="similarity-percentage" style={{ display: 'block', margin: '16px 0 8px' }}>2. Tỷ lệ trùng lặp (%)</label>
    <InputNumber id="similarity-percentage" min={0} max={100} step={0.01} value={percentage} onChange={setPercentage} disabled={saving || disabled} placeholder="Ví dụ: 15.5" style={{ width: '100%' }} />
    <p>Nhập từ 0 đến 100, tối đa 2 chữ số thập phân. Hệ thống chỉ lưu kết quả, không tự tính tỷ lệ hoặc kết luận đạt/không đạt.</p>
    {percentage !== null && !valid && <Alert type="error" title="Tỷ lệ không hợp lệ" />}
    <div className="report-review-submit">
      {canClaim && <Button block disabled={saving} onClick={onClaim}>Nhận tác vụ để nhập kết quả</Button>}
      <Button block type="primary" loading={saving} disabled={disabled || saving || !file || !valid} onClick={() => void save()}>Lưu kết quả & chuyển bước</Button>
    </div>
  </>
}
