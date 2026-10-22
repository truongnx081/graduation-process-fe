import { useCallback, useEffect, useRef, useState } from 'react'
import { ContentColumns, Alert, App, Button, Card, Checkbox, Empty, Input, Space, Tag, Timeline } from '@/components/ui'
import { FileTextOutlined, SendOutlined } from '@ant-design/icons'
import { cleanExplanation, emptyExplanationRow, parseExplanation, ProposalReader, RichTextEditor, RichTextView, SignaturePad, type ExplanationRow, type ProposalSignature, type ProposalVersion } from '@/components/ui'
import { ExplanationForm } from './ExplanationForm'
import { exportThesisDocument, previewThesisDocument, warmProposalPdf } from './documentExport'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import { workflowService, type Feedback, type ProposalSigner, type Task, type Thesis } from '@/services/api/workflowService'

const PROPOSAL_SUBMIT_STEPS = ['submitProposal', 'reviseProposal', 'submitSignedProposal']
const PROPOSAL_REVIEW_STEPS = ['reviewProposal', 'facultyFinalApproval', 'advisorSignature']
const STEP_LABELS: Record<string, string> = {
  reviewProposal: 'Khoa kiểm tra đề cương', facultyFinalApproval: 'Khoa duyệt chính thức', advisorSignature: 'Giảng viên xác nhận đề cương',
}
const WAITING_LABELS: Record<string, string> = {
  reviewProposal: 'Khoa đang xem xét đề cương', facultyFinalApproval: 'Khoa đang xem xét đề cương', advisorSignature: 'Giảng viên đang xác nhận đề cương',
}
const EDIT_HINTS: Record<string, string> = {
  submitProposal: 'Kiểm tra nội dung đề cương rồi gửi để Khoa xem xét.',
  reviseProposal: 'Hoàn thiện đề cương theo phản hồi của Khoa rồi gửi lại.',
  submitSignedProposal: 'Giảng viên đã duyệt đề cương. Nội dung và tên đề tài đã được khóa, bạn chỉ cần ký tên rồi gửi đi.',
}
/** The lecturer "approves" (Duyệt) a proposal; Faculty marks it as passed (Đạt). */
export const passLabel = (stepKey?: string) => stepKey === 'advisorSignature' ? 'Duyệt' : 'Đạt'

const date = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

/** Steps where Faculty has already given feedback, so the student must explain what was changed. */

export interface LatestProposal { content: string; explanation?: string; submittedAt?: string }

/** Latest proposal text: resubmissions are stored as submissions, the thesis description only holds the first version. */
export async function loadLatestSubmission(thesis: Pick<Thesis, 'id' | 'description'>): Promise<LatestProposal> {
  try {
    const submissions = await workflowService.theses.submissions(thesis.id)
    const latest = [...submissions].reverse().find(s => PROPOSAL_SUBMIT_STEPS.includes(s.step_key) && s.content?.trim())
    return { content: latest?.content || thesis.description, explanation: latest?.explanation || undefined, submittedAt: latest?.submitted_at }
  } catch { return { content: thesis.description } }
}
/** Every submitted version of the proposal, oldest first (falls back to the thesis description when nothing was stored). */
export async function loadProposalVersions(thesis: Pick<Thesis, 'id' | 'description'>): Promise<ProposalVersion[]> {
  try {
    const submissions = await workflowService.theses.submissions(thesis.id)
    const versions = submissions.filter(s => PROPOSAL_SUBMIT_STEPS.includes(s.step_key) && s.content?.trim())
      .map(s => ({ id: s.id, content: s.content, explanation: s.explanation || undefined, submittedAt: s.submitted_at, stepKey: s.step_key, signature: s.signature || undefined, signature2: s.signature2 || undefined }))
    return versions.length > 0 ? versions : [{ id: 'description', content: thesis.description }]
  } catch { return [{ id: 'description', content: thesis.description }] }
}
/** The supervising lecturer's signature from the review that approved the proposal. */
export async function loadSignatures(thesisId: string): Promise<ProposalSignature[]> {
  try {
    const feedback = await workflowService.theses.feedback(thesisId)
    const signed = [...feedback].reverse().find(f => f.step_key === 'advisorSignature' && f.approved && f.signature)
    return signed?.signature ? [{ label: `Giảng viên hướng dẫn: ${signed.reviewer}`, image: signed.signature }] : []
  } catch { return [] }
}
export const loadLatestProposal = async (thesis: Pick<Thesis, 'id' | 'description'>) => (await loadLatestSubmission(thesis)).content

export function ProposalWorkspace({ thesis, userId, onChanged }: { thesis: Thesis; userId: string; onChanged: () => void }) {
  const { message } = App.useApp()
  const status = thesis.currentStatus || ''
  const editable = !!thesis.processInstanceId && PROPOSAL_SUBMIT_STEPS.includes(status)
  // Once the lecturer approved, the text and title are frozen: the student only signs and sends it on.
  const locked = editable && status === 'submitSignedProposal'
  const [reviews, setReviews] = useState<Feedback[]>([])
  const isRevision = status === 'reviseProposal' || (status === 'submitProposal' && reviews.some(review => !review.approved))
  const [task, setTask] = useState<Task | null>(null)
  const [content, setContent] = useState('')
  const [latest, setLatest] = useState('')
  const [latestExplanation, setLatestExplanation] = useState<string>()
  const [submittedAt, setSubmittedAt] = useState<string>()
  const [versions, setVersions] = useState<ProposalVersion[]>([])
  const [studentSignature, setStudentSignature] = useState('')
  /** Who still has to sign the approved proposal (from their own account), the thesis owner first. */
  const [signers, setSigners] = useState<ProposalSigner[]>([])
  const [lecturerSignatures, setLecturerSignatures] = useState<ProposalSignature[]>([])
  const [explanationRows, setExplanationRows] = useState<ExplanationRow[]>([emptyExplanationRow()])
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const seeded = useRef('')
  const [keptExplanation, setKeptExplanation] = useState(false)
  // A thesis registered before the English title existed has to provide it now, so the name section starts open.
  const missingTitleEn = !thesis.titleEn
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(thesis.title)
  const [titleEn, setTitleEn] = useState(thesis.titleEn ?? '')
  useEffect(() => { setTitle(thesis.title); setTitleEn(thesis.titleEn ?? ''); setRenaming(false) }, [thesis.title, thesis.titleEn, status])

  const load = useCallback(async () => {
    try {
      const [feedback, current, history, signerList] = await Promise.all([workflowService.theses.feedback(thesis.id), loadLatestSubmission(thesis), loadProposalVersions(thesis), locked ? workflowService.theses.proposalSignatures(thesis.id).catch(() => []) : Promise.resolve([])])
      setSigners(signerList)
      setVersions(history)
      setLecturerSignatures(await loadSignatures(thesis.id))
      setReviews(feedback.filter(f => PROPOSAL_REVIEW_STEPS.includes(f.step_key)).reverse())
      setLatest(current.content); setLatestExplanation(current.explanation); setSubmittedAt(current.submittedAt)
      // The page polls every 30s; only seed the editor once per step so typing is never overwritten.
      const key = `${thesis.id}:${status}`
      if (seeded.current !== key) {
        seeded.current = key; setContent(current.content)
        // Keep the explanation from the previous submission so the student only adds to it instead of retyping.
        const previous = parseExplanation(current.explanation)
        setExplanationRows(previous && previous.length > 0 ? previous : [emptyExplanationRow()])
        setKeptExplanation(!!previous && previous.length > 0)
      }
      if (editable) setTask((await workflowService.theses.tasks(thesis.id)).find(t => t.taskDefinitionKey === status) || null)
      else setTask(null)
    } catch (e) { message.error(friendlyError(e, 'Không tải được phản hồi của Khoa.')) }
  }, [thesis, status, editable, message])
  useEffect(() => { void load() }, [load])

  /** Signers still to sign: the student who registered the thesis, plus the other student when there is an explanation of changes. */
  const mine = signers.find(s => s.userId === userId)
  const pending = signers.filter(s => s.userId !== userId && !s.signed)
  const readyToSend = signers.length > 0 && pending.length === 0 && (!mine || mine.signed || !!studentSignature)

  const saveSignature = async () => {
    if (!studentSignature) return
    setSaving(true)
    try { setSigners(await workflowService.theses.signProposal(thesis.id, studentSignature)); setStudentSignature(''); warmProposalPdf(thesis.id); message.success('Đã lưu chữ ký của bạn') }
    catch (e) { message.error(friendlyError(e, 'Không lưu được chữ ký. Vui lòng thử lại.')) }
    finally { setSaving(false) }
  }

  const submit = async () => {
    if (!task) return
    if (locked && !readyToSend) { message.error(pending.length > 0 ? `Chưa thể gửi: ${pending.map(s => s.fullName).join(', ')} chưa ký xác nhận.` : 'Vui lòng ký tên trước khi gửi.'); return }
    if (!locked && !content.trim()) { message.error('Vui lòng nhập nội dung đề cương.'); return }
    const needsExplanation = !locked && isRevision
    const explained = cleanExplanation(explanationRows)
    if (needsExplanation && !explained.valid) { message.error('Vui lòng giải trình: mỗi dòng cần nêu nội dung được yêu cầu và nội dung đã chỉnh sửa (hoặc lý do không chỉnh sửa).'); return }
    const newTitle = title.trim()
    const newTitleEn = titleEn.trim()
    if (renaming && !newTitle) { message.error('Vui lòng nhập tên đề tài tiếng Việt.'); return }
    const editingTitleEn = renaming || missingTitleEn
    if (!locked && editingTitleEn && !newTitleEn) { message.error('Vui lòng nhập tên đề tài tiếng Anh.'); return }
    setSaving(true)
    try {
      if (!task.assignee) await workflowService.tasks.claim(task.id, userId)
      await workflowService.tasks.complete(task.id, locked ? { content: latest, ...(studentSignature ? { signature: studentSignature } : {}) } : { content, ...(needsExplanation ? { explanation: JSON.stringify(explained.rows) } : {}), ...(renaming && newTitle !== thesis.title ? { title: newTitle } : {}), ...(editingTitleEn && newTitleEn !== (thesis.titleEn ?? '') ? { titleEn: newTitleEn } : {}) })
      warmProposalPdf(thesis.id)
      message.success(locked ? 'Đã gửi đề cương đã ký' : isRevision ? 'Đã gửi lại đề cương' : 'Đã gửi đề cương')
      onChanged()
    } catch (e) { message.error(friendlyError(e, 'Không gửi được đề cương. Vui lòng thử lại.')) }
    finally { setSaving(false) }
  }

  return <>
    <ContentColumns>
    {/* Faculty feedback is only relevant while the student still has to act on it. */}
    {editable && <Card size="small" title="Phản hồi của Khoa" extra={<Button type="primary" size="small" icon={<FileTextOutlined />} onClick={() => setReading(true)}>Xem đề cương đã gửi</Button>}>
      {reviews.length === 0
        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Khoa chưa có phản hồi cho đề cương này" />
        : <Timeline items={reviews.map(r => ({
          color: r.approved ? 'green' : 'red',
          content: <div>
            <Space wrap><strong>{r.reviewer}</strong><span>{STEP_LABELS[r.step_key] || r.step_key}</span><Tag color={r.approved ? 'green' : 'red'}>{r.approved ? passLabel(r.step_key) : 'Chưa đạt'}</Tag><small>{date(r.reviewed_at)}</small></Space>
            <div style={{ marginTop: 6, padding: '4px 12px', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 4 }}><RichTextView html={r.comment} /></div>
            {r.signature && <div style={{ marginTop: 8 }}><small style={{ color: '#536579' }}>Chữ ký xác nhận của {r.reviewer}</small><div><img src={r.signature} alt={`Chữ ký của ${r.reviewer}`} style={{ maxWidth: 220, border: '1px solid #f0f0f0', borderRadius: 4, background: '#fff' }} /></div></div>}
          </div>,
        }))} />}
    </Card>}
    {!editable && WAITING_LABELS[status] && <Card size="small">
      <Alert type="success" showIcon
        title={reviews.length > 0 ? 'Đã gửi lại đề cương' : 'Đã gửi đề cương'}
        description={<div>{WAITING_LABELS[status]}. Bạn không cần làm gì thêm, hệ thống sẽ cập nhật khi có kết quả.{submittedAt && <div style={{ marginTop: 4, color: '#536579' }}>Gửi lúc {date(submittedAt)}</div>}</div>}
        action={<Button type="primary" size="small" icon={<FileTextOutlined />} onClick={() => setReading(true)}>Xem đề cương đã gửi</Button>} />
    </Card>}
    {editable && <Card size="small" title={locked ? 'Nộp đề cương đã được duyệt' : isRevision ? 'Chỉnh sửa đề cương' : 'Nộp đề cương'}>
      <Alert type="warning" showIcon style={{ marginBottom: 12 }} title={status === 'submitProposal' && isRevision ? 'Khoa yêu cầu nộp lại đề cương. Chỉnh sửa theo phản hồi rồi gửi lại.' : EDIT_HINTS[status]} />
      {task === null
        ? <Alert type="info" showIcon title="Hiện chưa có tác vụ nộp đề cương cho hồ sơ này" />
        : locked ? <>
          <div style={{ marginBottom: 12, color: '#536579' }}>Tên đề tài: <strong>{thesis.title}</strong> <Tag>Đã khóa</Tag>{thesis.titleEn && <div>Tiếng Anh: <strong>{thesis.titleEn}</strong></div>}</div>
          <div style={{ maxHeight: 280, overflow: 'auto', padding: '4px 12px', border: '1px solid #e5e5e5', borderRadius: 4, background: '#fafafa' }}><RichTextView html={latest} /></div>
          <Button size="small" type="link" icon={<FileTextOutlined />} onClick={() => setReading(true)}>Đọc toàn bộ đề cương</Button>
          {mine
            ? <>
              <div style={{ fontWeight: 600, margin: '12px 0 4px' }}>Chữ ký của bạn <span style={{ color: '#ff4d4f' }}>*</span>{mine.signed && <Tag color="success" style={{ marginLeft: 8 }}>Đã ký</Tag>}</div>
              {mine.signature && !studentSignature && <img src={mine.signature} alt="Chữ ký của bạn" style={{ display: 'block', maxWidth: 280, marginBottom: 8, border: '1px solid #e5e5e5', borderRadius: 4, background: '#fff' }} />}
              <SignaturePad value={studentSignature} onChange={setStudentSignature} disabled={saving} />
              {signers.length >= 2 && <Button style={{ marginTop: 8 }} disabled={!studentSignature} loading={saving} onClick={() => void saveSignature()}>Lưu chữ ký của tôi</Button>}
            </>
            : <Alert type="info" showIcon style={{ marginTop: 12 }} title={`Cần ${pending.map(s => s.fullName).join(', ') || 'sinh viên đăng ký'} đăng nhập và ký xác nhận trước khi gửi.`} />}
          {signers.length >= 2 && <div style={{ margin: '12px 0 4px', color: '#536579' }}>Đề tài có giải trình nên cần chữ ký của cả hai sinh viên. Tình trạng ký: {signers.map(s => <Tag key={s.userId} color={s.signed ? 'success' : 'warning'}>{s.fullName}: {s.signed ? 'đã ký' : 'chưa ký'}</Tag>)}</div>}
          {mine && pending.length > 0 && <Alert type="info" showIcon style={{ marginTop: 4 }} title={`Đang chờ ${pending.map(s => s.fullName).join(', ')} đăng nhập và ký.`} />}
          <Button type="primary" icon={<SendOutlined />} loading={saving} style={{ marginTop: 12 }} disabled={!readyToSend} onClick={() => void submit()}>Gửi đề cương đã ký</Button>
        </> : <>
          <div style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Checkbox checked={renaming} onChange={e => setRenaming(e.target.checked)}>Đổi tên đề tài</Checkbox>
            {renaming
              ? <div><Input value={title} maxLength={255} showCount onChange={e => setTitle(e.target.value)} placeholder="Tên đề tài (tiếng Việt)" aria-label="Tên đề tài (tiếng Việt)" /><small style={{ color: '#8a94a6' }}>Tên hiện tại: {thesis.title}</small></div>
              : <div style={{ color: '#536579' }}>Tên đề tài: <strong>{thesis.title}</strong></div>}
            {renaming || missingTitleEn
              ? <div>
                <Input value={titleEn} maxLength={255} showCount status={missingTitleEn && !titleEn.trim() ? 'warning' : undefined} onChange={e => setTitleEn(e.target.value)} placeholder="Tên đề tài (tiếng Anh) - bắt buộc" aria-label="Tên đề tài (tiếng Anh)" />
                <small style={{ color: '#8a94a6' }}>{missingTitleEn ? 'Đề tài này chưa có tên tiếng Anh, vui lòng bổ sung trước khi gửi.' : `Tên hiện tại: ${thesis.titleEn}`}</small>
              </div>
              : <div style={{ color: '#536579' }}>Tiếng Anh: <strong>{thesis.titleEn}</strong></div>}
          </div>
          <RichTextEditor value={content} onChange={setContent} placeholder="Nội dung đề cương..." />
          {isRevision && <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Giải trình chỉnh sửa <span style={{ color: '#ff4d4f' }}>*</span></div>
            <small style={{ display: 'block', marginBottom: 8, color: '#536579' }}>Mỗi ý Khoa yêu cầu một dòng. Ghi rõ đã chỉnh sửa gì; nếu không chỉnh sửa thì nêu lý do ở cột cuối. Bấm <b>Thêm dòng</b> để thêm ý.{keptExplanation && ' Giải trình lần gửi trước được giữ lại bên dưới, bạn chỉ cần bổ sung hoặc sửa các dòng liên quan.'}</small>
            <ExplanationForm value={explanationRows} onChange={setExplanationRows} disabled={saving} />
          </div>}
          <Space style={{ marginTop: 12 }}>
            <Button type="primary" icon={<SendOutlined />} loading={saving} onClick={() => void submit()}>{isRevision ? 'Gửi lại đề cương' : 'Gửi đề cương'}</Button>
            <Button disabled={saving || content === latest} onClick={() => setContent(latest)}>Hoàn tác nội dung</Button>
          </Space>
        </>}
    </Card>}
    </ContentColumns>
    <ProposalReader open={reading} onClose={() => setReading(false)} title={`Đề cương: ${thesis.title}`} html={latest} explanation={latestExplanation} versions={versions} signatures={lecturerSignatures} onExport={(kind, format, version) => exportThesisDocument(thesis.id, kind, format, version?.id)} onPreview={version => previewThesisDocument(thesis.id, version?.id)} />
  </>
}
