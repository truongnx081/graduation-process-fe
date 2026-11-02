import { useEffect, useState } from 'react'
import { Alert, App, Button, Modal, Skeleton, Space } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { downloadTemplate, exportDocument, previewDocument, previewTemplateFile } from './documentExport'

/** The Word template itself as a PDF, with its tags as written (nothing filled in yet), and downloads of it as PDF or Word. */
export function TemplatePreviewModal({ code, name, onClose, thesisId }: { code: string | null; name?: string; onClose: () => void; /** When given, the template is shown filled with this thesis's data instead of as uploaded. */ thesisId?: string }) {
  const { message } = App.useApp()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!code) return
    let active = true
    let objectUrl = ''
    setUrl(''); setError('')
    void (thesisId ? previewDocument(thesisId, code) : previewTemplateFile(code))
      .then(blob => { objectUrl = URL.createObjectURL(blob); if (active) setUrl(objectUrl); else URL.revokeObjectURL(objectUrl) })
      .catch(err => { if (active) setError(friendlyError(err, 'Không tạo được bản xem. Mẫu có thể chưa có tệp Word.')) })
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [code, thesisId])

  const download = async (format: 'pdf' | 'docx') => {
    if (!code) return
    setBusy(true)
    try { await (thesisId ? exportDocument(thesisId, code, format) : downloadTemplate(code, format)) }
    catch (err) { message.error(friendlyError(err, 'Không tải được file. Vui lòng thử lại.')) }
    finally { setBusy(false) }
  }

  return <Modal open={!!code} onCancel={onClose} width="min(96vw, 1000px)" centered destroyOnHidden title={`${thesisId ? 'Xem tài liệu' : 'Xem mẫu'}${name ? `: ${name}` : ''}`}
    footer={<Space><Button loading={busy} onClick={() => void download('docx')}>Tải Word</Button><Button loading={busy} onClick={() => void download('pdf')}>Xuất PDF</Button><Button type="primary" onClick={onClose}>Đóng</Button></Space>}>
    <div style={{ height: '70vh', background: '#525659', borderRadius: 6, overflow: 'hidden' }}>
      {error ? <Alert type="error" showIcon title={error} style={{ margin: 16 }} />
        : url ? <iframe title="Xem mẫu PDF" src={`${url}#zoom=100`} style={{ width: '100%', height: '100%', border: 0 }} />
          : <div style={{ padding: 24, background: '#fff', height: '100%' }}><Skeleton active paragraph={{ rows: 8 }} /></div>}
    </div>
  </Modal>
}
