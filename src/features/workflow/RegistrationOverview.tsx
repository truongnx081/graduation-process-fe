import { Alert, Card, Descriptions, Space, Steps, Tag, Timeline } from '@/components/ui'
import type { Feedback, Thesis, ThesisMember, Round } from '@/services/api/workflowService'

export const roundOptionLabel = (round: Round) => `${round.active ? 'Đang mở' : 'Đã đóng'} · ${round.name} · HK${round.semester_number}, ${round.academic_year_code}`

export const isPendingGuidance = (thesis: Thesis) => !thesis.processInstanceId && ['REGISTERED', 'PENDING_SUPERVISOR'].includes(thesis.currentStatus || '')
const labels: Record<string, string> = {
  REGISTERED: 'Chờ giảng viên xác nhận', PENDING_SUPERVISOR: 'Chờ giảng viên xác nhận', GUIDANCE_REJECTED: 'Giảng viên từ chối hướng dẫn',
  COMPLETED: 'Đã hoàn thành', submitProposal: 'Chỉnh sửa đề cương', reviewProposal: 'Khoa duyệt đề cương',
  midtermReport: 'Báo cáo giữa kỳ', reviewMidterm: 'GVHD nhận xét giữa kỳ', finalReport: 'Nộp báo cáo cuối',
  plagiarismCheck: 'Kiểm tra trùng lắp', defense: 'Bảo vệ đồ án', finalCorrection: 'Hiệu chỉnh sau bảo vệ', finalApproval: 'GVHD xác nhận hoàn thành',
}
export const thesisStatusLabel = (thesis: Thesis) => labels[thesis.currentStatus || ''] || (thesis.processInstanceId ? 'Đang thực hiện đồ án' : 'Chưa bắt đầu')
export const thesisStatusColor = (thesis: Thesis) => isPendingGuidance(thesis) ? 'gold' : thesis.currentStatus === 'GUIDANCE_REJECTED' ? 'red' : 'green'
const date = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

export function RegistrationOverview({ thesis, roundName, roundActive, members = [], decisions = [] }: { thesis: Thesis; roundName?: string; roundActive?: boolean; members?: ThesisMember[]; decisions?: Feedback[] }) {
  const pending = isPendingGuidance(thesis)
  const rejected = thesis.currentStatus === 'GUIDANCE_REJECTED'
  const started = !!thesis.processInstanceId
  const confirmed = thesis.guidanceApproved === true || started
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <Card size="small" title="Trạng thái đăng ký" extra={<Tag color={thesisStatusColor(thesis)}>{thesisStatusLabel(thesis)}</Tag>}>
      <Steps current={pending || rejected ? 1 : 2} status={rejected ? 'error' : undefined} items={[
        { title: 'Đã gửi đăng ký', description: date(thesis.createdDate) },
        { title: 'Giảng viên xác nhận', description: rejected ? 'Đăng ký bị từ chối' : confirmed ? 'Đã đồng ý hướng dẫn' : 'Đang chờ phản hồi' },
        { title: 'Thực hiện đồ án', description: started ? thesisStatusLabel(thesis) : 'Sau khi được đồng ý' },
      ]} />
      <Alert style={{ marginTop: 20 }} showIcon type={rejected ? 'error' : pending ? 'info' : 'success'}
        title={rejected ? 'Giảng viên đã từ chối nhận hướng dẫn' : pending ? `Đang chờ ${thesis.lecturer?.fullName || 'giảng viên'} xác nhận nhận hướng dẫn` : 'Đăng ký đã được xác nhận, nhóm có thể thực hiện đồ án'}
        description={rejected ? thesis.guidanceComment || 'Xem phản hồi bên dưới để biết lý do.' : pending ? 'Đăng ký đã được gửi. Quy trình thực hiện chưa bắt đầu; nhóm sẽ nhận trạng thái mới sau khi giảng viên phản hồi.' : thesis.guidanceComment || undefined} />
    </Card>
    <Card size="small" title="Thông tin đăng ký">
      <Descriptions column={{ xs: 1, sm: 2 }} items={[
        { key: 'title', label: 'Đề tài', children: thesis.title, span: 2 },
        { key: 'lecturer', label: 'Giảng viên hướng dẫn', children: thesis.lecturer?.fullName || '—' },
        { key: 'round', label: 'Đợt ĐATN', children: <Space wrap>{roundName || 'Đang tải tên đợt…'}{roundActive !== undefined && <Tag color={roundActive ? 'green' : 'default'}>{roundActive ? 'Đang mở' : 'Đã đóng'}</Tag>}</Space> },
        { key: 'student', label: 'Sinh viên đăng ký', children: thesis.student?.fullName || '—' },
        { key: 'date', label: 'Ngày phản hồi', children: date(thesis.guidanceRespondedAt) },
        { key: 'members', label: 'Thành viên nhóm', span: 2, children: <Space wrap>{(members.length ? members.map(m => m.user) : [thesis.student]).filter(Boolean).map(person => <Tag key={person!.id}>{person!.fullName} ({person!.username})</Tag>)}</Space> },
      ]} />
    </Card>
    {decisions.length > 0 && <Card size="small" title="Lịch sử xác nhận hướng dẫn"><Timeline items={decisions.map(d => ({ color: d.approved ? 'green' : 'red', children: <><strong>{d.reviewer} — {d.approved ? 'Đồng ý hướng dẫn' : 'Từ chối hướng dẫn'}</strong><div>{d.comment}</div><small>{date(d.reviewed_at)}</small></> }))} /></Card>}
  </div>
}
