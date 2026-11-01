import { useMemo } from 'react'
import { Button, Empty, Space, Tag, Timeline } from '@/components/ui'
import { FileTextOutlined } from '@ant-design/icons'
import { RichTextView } from '@/components/ui'
import { workflowService, type Feedback, type Submission } from '@/services/api/workflowService'
import { passLabel } from './ProposalWorkspace'
import { FormDataView } from './DynamicStepForm'

const PROPOSAL_STEPS = ['submitProposal', 'reviseProposal', 'submitSignedProposal']
const AUTO_NOTE = 'Đã nộp file đính kèm:'
const date = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'
const fileNameOf = (url: string) => url.split('/').pop()?.slice(37) || 'báo cáo.pdf'

/** Who is who in this thesis, so every name can carry a short role hint in brackets. */
export interface TimelineActors { viewerId: string; leaderId?: string; lecturerId?: string; memberIds: string[]; stepRoles: Record<string, string> }

type Entry = { at: string } & ({ kind: 'submit'; item: Submission } | { kind: 'review'; item: Feedback })

/** Who sent what and who answered, newest first. The workflow history (steps passed) stays in its own tab. */
export function ActivityTimeline({ submissions, feedback, actors }: { submissions: Submission[]; feedback: Feedback[]; actors: TimelineActors }) {
  const hintOf = (id: string | undefined, stepKey: string) => {
    if (!id) return ''
    if (id === actors.viewerId) return 'Bạn'
    if (id === actors.leaderId) return 'Sinh viên · trưởng nhóm'
    if (actors.memberIds.includes(id)) return 'Sinh viên'
    if (id === actors.lecturerId) return 'Giảng viên hướng dẫn'
    const role = actors.stepRoles[stepKey]
    return role === 'FACULTY_STAFF' ? 'Khoa' : role === 'COMMITTEE' ? 'Hội đồng' : role === 'LECTURER' ? 'Giảng viên' : role === 'STUDENT' ? 'Sinh viên' : ''
  }
  const Who = ({ name, id, stepKey }: { name: string; id?: string; stepKey: string }) => {
    const hint = hintOf(id, stepKey)
    return <span><strong>{name}</strong>{hint && <span style={{ color: hint === 'Bạn' ? '#1677ff' : '#8a94a6' }}> ({hint})</span>}</span>
  }

  const entries = useMemo<Entry[]>(() => [
    ...submissions.map(item => ({ kind: 'submit' as const, item, at: item.submitted_at })),
    ...feedback.map(item => ({ kind: 'review' as const, item, at: item.reviewed_at })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()), [submissions, feedback])

  if (entries.length === 0) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có hoạt động nào" />
  return <Timeline items={entries.map(entry => {
    if (entry.kind === 'review') {
      const r = entry.item
      return {
        color: r.approved ? 'green' : 'red',
        content: <div>
          <Space wrap><Who name={r.reviewer} id={r.reviewer_id} stepKey={r.step_key} /><span>{r.step_name || r.step_key}</span><Tag color={r.approved ? 'green' : 'red'}>{r.approved ? passLabel(r.step_key) : 'Chưa đạt'}</Tag><small>{date(r.reviewed_at)}</small></Space>
          {r.comment?.trim() && <div style={{ marginTop: 6, padding: '4px 12px', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 4 }}><RichTextView html={r.comment} /></div>}
          {r.signature && <div style={{ marginTop: 8 }}><small style={{ color: '#536579' }}>Chữ ký xác nhận của {r.reviewer}</small><div><img src={r.signature} alt={`Chữ ký của ${r.reviewer}`} style={{ maxWidth: 220, border: '1px solid #f0f0f0', borderRadius: 4, background: '#fff' }} /></div></div>}
        </div>,
      }
    }
    const s = entry.item
    const note = s.content && !s.content.startsWith(AUTO_NOTE) && !PROPOSAL_STEPS.includes(s.step_key) ? s.content.trim() : ''
    const internalFile = s.attachment_url?.startsWith('/api/theses/')
    return {
      color: 'blue',
      content: <div>
        <Space wrap><Who name={s.submitted_by} id={s.submitted_by_id} stepKey={s.step_key} /><span>đã nộp</span><Tag color="blue">{s.step_name || s.step_key}</Tag><small>{date(s.submitted_at)}</small></Space>
        {PROPOSAL_STEPS.includes(s.step_key) && <div style={{ marginTop: 6, color: '#536579' }}>Nội dung đề cương xem ở trang đăng ký đề tài.</div>}
        {note && <div style={{ marginTop: 6, padding: '4px 12px', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 4, whiteSpace: 'pre-wrap' }}>{note}</div>}
        {s.form_data && <div style={{ marginTop: 6, padding: '8px 12px', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 4 }}><FormDataView data={s.form_data} config={s.form_config} /></div>}
        {(s.signature || s.signature2) && <Space align="start" size={16} wrap style={{ marginTop: 8 }}>
          {[s.signature, s.signature2].map((image, index) => image && <div key={index}><small style={{ color: '#536579' }}>{s.signature2 ? `Chữ ký sinh viên ${index + 1}` : 'Chữ ký sinh viên'}</small><div><img src={image} alt={`Chữ ký sinh viên ${index + 1}`} style={{ maxWidth: 220, border: '1px solid #f0f0f0', borderRadius: 4, background: '#fff' }} /></div></div>)}
        </Space>}
        {s.attachment_url && <div style={{ marginTop: 6 }}>{internalFile
          ? <Button size="small" icon={<FileTextOutlined />} onClick={() => void workflowService.theses.openAttachment(s.attachment_url!)}>{fileNameOf(s.attachment_url)}</Button>
          : <a href={s.attachment_url} target="_blank" rel="noreferrer">{s.attachment_url}</a>}</div>}
      </div>,
    }
  })} />
}
