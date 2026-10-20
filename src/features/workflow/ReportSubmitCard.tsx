import { useState } from 'react'
import { Alert, App, Button, Input, Upload } from '@/components/ui'
import { FileTextOutlined, UploadOutlined } from '@ant-design/icons'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Task } from '@/services/api/workflowService'

const MAX_BYTES = 20 * 1024 * 1024

/** Student's report submission form for one SUBMIT step (a PDF plus an optional note); shown inside a popup on the thesis page. */
export function ReportSubmitForm({ task, userId, onDone }: { task: Task; userId: string; onDone: () => void }) {
  const { message } = App.useApp()
  const [pdf, setPdf] = useState<File | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const locked = !!task.lockedBy
  const pick = (file: File) => { if (file.size > MAX_BYTES) message.error('File tối đa 20MB'); else setPdf(file); return false }

  const submit = async () => {
    if (!pdf) { message.error('Vui lòng đính kèm file PDF báo cáo.'); return }
    if (!task.thesisId) { message.error('Không xác định được đề tài'); return }
    setSaving(true)
    try {
      const { url } = await workflowService.theses.uploadAttachment(task.thesisId, pdf)
      if (!task.canComplete && task.canClaim) await workflowService.tasks.claim(task.id, userId)
      await workflowService.tasks.complete(task.id, { content: note.trim() || `Đã nộp file đính kèm: ${pdf.name}`, attachmentUrl: url })
      message.success('Đã nộp báo cáo')
      setPdf(null); setNote(''); onDone()
    } catch (err) { message.error(friendlyError(err, 'Không nộp được báo cáo. Vui lòng thử lại.')) }
    finally { setSaving(false) }
  }

  return <div>
    {locked && <Alert type="warning" showIcon style={{ marginBottom: 12 }} title={`Bạn đang bị khóa nộp bởi ${task.lockedBy}. Bạn vẫn xem được hồ sơ nhưng không thể nộp.`} />}
    <div style={{ marginBottom: 6 }}>File PDF báo cáo <span style={{ color: '#ff4d4f' }}>*</span></div>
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
    <label htmlFor={`note-${task.id}`} style={{ display: 'block', margin: '16px 0 6px' }}>Ghi chú gửi giảng viên <span style={{ color: '#8a94a6' }}>(không bắt buộc)</span></label>
    <Input.TextArea id={`note-${task.id}`} rows={3} maxLength={2000} showCount value={note} disabled={locked} onChange={e => setNote(e.target.value)} placeholder="Tóm tắt nội dung đã làm, những điểm cần giảng viên lưu ý..." />
    <Button type="primary" style={{ marginTop: 16 }} loading={saving} disabled={locked || !pdf || !(task.canComplete || task.canClaim)} onClick={() => void submit()}>Nộp báo cáo</Button>
  </div>
}
