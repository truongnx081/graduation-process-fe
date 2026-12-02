import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Empty, Segmented, Select, TextArea, Tag, Timeline } from '@/components/ui'
import { apiClient } from '@/services/api/apiClient'

type Role = 'STUDENT' | 'LECTURER' | 'FACULTY'
type Audience = Role | 'ALL'
interface ThesisMessage { id: string; authorId: string; authorName: string; authorRole: Role; audience: Audience; body: string; createdAt: string }

const ROLE: Record<ThesisMessage['authorRole'], { label: string; color: string }> = {
  STUDENT: { label: 'Sinh viên', color: 'blue' },
  LECTURER: { label: 'Giảng viên', color: 'green' },
  FACULTY: { label: 'Văn phòng Khoa', color: 'purple' },
}
const AUDIENCE_LABEL: Record<Audience, string> = { ALL: 'Tất cả', STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', FACULTY: 'Văn phòng Khoa' }
const unwrap = <T,>(response: unknown) => (response as { data: T }).data
const errorText = (e: unknown) => (e as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const stamp = (value: string) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`)
  .toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false })

/** Append-only notes log per thesis, newest first. Entries cannot be edited or deleted so they stay usable as evidence. */
export function ThesisMessagesPanel({ thesisId, currentUserId, viewerRoles, initialAudience, initialText }: { thesisId: string; currentUserId: string; viewerRoles: Role[]; initialAudience?: Role; initialText?: string }) {
  const { message } = App.useApp()
  const [items, setItems] = useState<ThesisMessage[]>([])
  const [text, setText] = useState(initialText ?? '')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [audience, setAudience] = useState<Audience>(initialAudience && !viewerRoles.includes(initialAudience) ? initialAudience : 'ALL')
  const [onlyMine, setOnlyMine] = useState<'all' | 'mine'>('all')

  const load = useCallback(async () => {
    try { setItems(unwrap<ThesisMessage[]>(await apiClient.get(`/theses/${thesisId}/messages`))); setError('') }
    catch (e) { setError(errorText(e)) }
  }, [thesisId])
  useEffect(() => { void load() }, [load])

  const send = async () => {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    try {
      const created = unwrap<ThesisMessage>(await apiClient.post(`/theses/${thesisId}/messages`, { body, audience }))
      setItems(prev => [...prev, created]); setText('')
      message.success('Đã lưu ghi chú')
    } catch (e) { message.error(errorText(e)) } finally { setSending(false) }
  }

  const toMe = (m: ThesisMessage) => m.authorId !== currentUserId && viewerRoles.includes(m.audience as Role)
  const addressable = (['ALL', 'STUDENT', 'LECTURER', 'FACULTY'] as Audience[]).filter(a => a === 'ALL' || !viewerRoles.includes(a) || viewerRoles.length > 1)
  const sorted = [...items].reverse().filter(m => onlyMine === 'all' || toMe(m))
  const unread = items.filter(toMe).length
  return (
    <div style={{ padding: '8px 4px' }}>
      {error ? <Alert type="error" title={error} style={{ marginBottom: 8 }} /> : null}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
        <label htmlFor="note-audience">Gửi tới:</label>
        <Select id="note-audience" value={audience} style={{ minWidth: 180 }} onChange={v => setAudience(v)}
          options={addressable.map(a => ({ value: a, label: a === 'ALL' ? 'Tất cả (SV, GV, Khoa)' : AUDIENCE_LABEL[a] }))} />
        <span style={{ fontSize: 12, color: '#64748b' }}>Mọi người trong đồ án đều xem được; người được chọn sẽ nhận thông báo và thấy ghi chú nổi bật.</span>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 8 }}>
        <TextArea value={text} maxLength={4000} autoSize={{ minRows: 2, maxRows: 6 }} placeholder="Ghi chú hoặc nội dung trao đổi (Ctrl+Enter để lưu)" aria-label="Nội dung ghi chú"
          onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void send() } }} />
        <Button type="primary" loading={sending} disabled={!text.trim()} onClick={() => void send()}>Thêm ghi chú</Button>
      </div>
      <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 12px' }}>Ghi chú được lưu kèm người viết và thời gian, không thể sửa hoặc xóa.</p>
      <Segmented value={onlyMine} onChange={v => setOnlyMine(v as 'all' | 'mine')} style={{ marginBottom: 12 }}
        options={[{ value: 'all', label: `Tất cả (${items.length})` }, { value: 'mine', label: `Gửi cho tôi (${unread})` }]} />
      {sorted.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={onlyMine === 'mine' ? 'Không có ghi chú nào gửi cho bạn' : 'Chưa có ghi chú nào'} /> : (
        <div style={{ maxHeight: 420, overflow: 'auto' }}>
          <Timeline items={sorted.map(m => ({
            color: ROLE[m.authorRole].color,
            content: (
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong>{m.authorName}</strong>
                  <span style={{ color: m.authorId === currentUserId ? '#1677ff' : '#8a94a6' }}>({m.authorId === currentUserId ? 'Bạn' : ROLE[m.authorRole].label})</span>
                  <Tag color={ROLE[m.authorRole].color} style={{ margin: 0 }}>{ROLE[m.authorRole].label}</Tag>
                  <small>{stamp(m.createdAt)}</small>
                  {toMe(m) ? <Tag color="gold" style={{ margin: 0 }}>Gửi cho bạn</Tag>
                    : m.audience !== 'ALL' ? <Tag style={{ margin: 0 }}>Gửi {AUDIENCE_LABEL[m.audience]}</Tag> : null}
                </div>
                <div style={{ marginTop: 6, padding: '4px 12px', background: toMe(m) ? '#fffbe6' : '#fafafa', border: `1px solid ${toMe(m) ? '#ffe58f' : '#f0f0f0'}`, borderLeft: toMe(m) ? '4px solid #faad14' : undefined, opacity: m.audience !== 'ALL' && !toMe(m) && m.authorId !== currentUserId ? 0.75 : 1, borderRadius: 4, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</div>
              </div>
            ),
          }))} />
        </div>
      )}
    </div>
  )
}

