import { useEffect, useState } from 'react'
import { App, Alert, Input, Modal, Skeleton, TextArea } from '@/components/ui'
import { dashboardService, type ReminderPreview } from '@/services/api/dashboardService'
import styles from './Dashboard.module.scss'

export interface ReminderTarget { groupIds: string[]; target: 'STUDENT' | 'LECTURER'; label: string }

const errorText = (e: unknown) => (e as { message?: string })?.message || 'Không thực hiện được yêu cầu'

export function ReminderDialog({ request, onClose, onSent }: { request: ReminderTarget | null; onClose: () => void; onSent: () => void }) {
  const { message } = App.useApp()
  const [preview, setPreview] = useState<ReminderPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!request) return
    let alive = true
    setPreview(null); setError(null)
    dashboardService.previewReminder({ groupIds: request.groupIds, target: request.target })
      .then(p => { if (alive) { setPreview(p); setSubject(p.subject); setBody(p.body) } })
      .catch(e => { if (alive) setError(errorText(e)) })
    return () => { alive = false }
  }, [request])

  const send = async () => {
    if (!request || sending || !preview || preview.recipientCount === 0) return
    setSending(true)
    try {
      const res = await dashboardService.sendReminder({ groupIds: request.groupIds, target: request.target, subject, body })
      message.success(res.skipped > 0 ? `Đã gửi ${res.sent} nhắc nhở (${res.skipped} người đã được nhắc trong giờ qua)` : `Đã gửi ${res.sent} nhắc nhở`)
      onSent()
      onClose()
    } catch (e) { message.error(errorText(e)) } finally { setSending(false) }
  }

  const empty = !!preview && preview.recipientCount === 0
  return (
    <Modal open={!!request} title={request?.label ?? 'Gửi nhắc nhở'} okText="Gửi nhắc nhở" cancelText="Hủy"
      okButtonProps={{ disabled: !preview || empty || !subject.trim() || !body.trim() }} confirmLoading={sending}
      onOk={() => void send()} onCancel={() => { if (!sending) onClose() }} destroyOnHidden>
      {error ? <Alert type="error" message={error} /> : !preview ? <Skeleton active paragraph={{ rows: 4 }} /> : (
        <div className={styles.list}>
          <Alert type={empty ? 'warning' : 'info'}
            message={empty ? 'Không có người nhận hợp lệ.' : `Sẽ gửi tới ${preview.recipientCount} người`}
            description={preview.sample.length ? `Ví dụ: ${preview.sample.join(', ')}${preview.recipientCount > preview.sample.length ? '…' : ''}` : undefined} />
          <label className={styles.muted} htmlFor="reminder-subject" style={{ marginTop: 12 }}>Tiêu đề</label>
          <Input id="reminder-subject" value={subject} maxLength={255} onChange={e => setSubject(e.target.value)} />
          <label className={styles.muted} htmlFor="reminder-body" style={{ marginTop: 12 }}>Nội dung</label>
          <TextArea id="reminder-body" rows={5} value={body} maxLength={2000} onChange={e => setBody(e.target.value)} />
        </div>
      )}
    </Modal>
  )
}
