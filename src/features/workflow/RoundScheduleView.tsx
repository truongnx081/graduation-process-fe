import { schedulePermissions } from '@/features/workflow/RoundSchedule.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { useCallback, useEffect, useState } from 'react'
import dayjs from 'dayjs'
import {
  Alert, App, Button, EmailPreview, ManagementCard, ManagementTabs, DatePicker, ErrorState, FilterField, Form, Input,
  ManagementWorkspace, Modal, Popconfirm, Radio, RichTextEditor, Select, SimpleDataTable, Space, Tabs, Tag,
} from '@/components/ui'
import {
  workflowService, type MailAudience, type Round, type RoundMailCampaign, type RoundMailDelivery,
  type StepWindow, type WorkflowStep, type MailCampaignInput, type MailPreview, type NotificationStudent,
} from '@/services/api/workflowService'
import { notificationService, type NotificationTemplate, PRIORITY_OPTIONS, priorityOf, type NotificationPriority } from '@/services/api/notificationService'
import { roundOptionLabel } from './RegistrationOverview'
import styles from './RoundScheduleView.module.scss'
import { outsideCalendarDay, validateCalendarTime } from './calendarDateRange'

const errorText = (error: unknown) => (error as { message?: string })?.message || 'Không thực hiện được yêu cầu'
const date = (value?: string) => value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'
type WindowDraft = { opensAt: dayjs.Dayjs | null; closesAt: dayjs.Dayjs | null }
type CampaignValues = {
  stepKey?: string; audience: MailAudience; priority: NotificationPriority
  subject: string; message: string; cc?: string; bcc?: string
}
const AUDIENCES: { value: MailAudience; label: string }[] = [
  { value: 'STUDENT', label: 'Sinh viên' }, { value: 'LECTURER', label: 'Giảng viên' }, { value: 'ALL', label: 'Tất cả' },
]
const audienceLabel = (value?: string) => AUDIENCES.find(item => item.value === value)?.label ?? 'Sinh viên'
const CAMPAIGN_STATUS: Record<string, { color: string; label: string }> = {
  DRAFT: { color: 'default', label: 'Bản nháp' },
  SCHEDULED: { color: 'blue', label: 'Đang chờ' },
  QUEUED: { color: 'green', label: 'Đã đưa vào hàng gửi' },
  CANCELLED: { color: 'default', label: 'Đã huỷ' },
}
const DELIVERY_STATUS: Record<string, { color: string; label: string }> = {
  SENDING: { color: 'processing', label: 'Đang gửi' },
  SENT: { color: 'green', label: 'Đã gửi' }, FAILED: { color: 'red', label: 'Gửi thất bại' }, PENDING: { color: 'blue', label: 'Đang chờ gửi' },
}
const CAMPAIGN_VARIABLES = [
  { name: 'tenNguoiNhan', label: 'Họ tên người nhận', example: 'Nguyễn Văn An', detail: 'Tự thay theo từng sinh viên hoặc giảng viên nhận thông báo.' },
  { name: 'tenDot', label: 'Tên đợt ĐATN', example: 'HKI 2026', detail: 'Lấy từ đợt đang được chọn.' },
  { name: 'tenMoc', label: 'Tên mốc thực hiện', example: 'Sinh viên nộp báo cáo đồ án cho GVHD', detail: 'Cần chọn mốc ở phần thiết lập thông báo.' },
  { name: 'batDau', label: 'Thời gian mở mốc', example: '01/02/2026 00:00', detail: 'Lấy từ thời gian mở đã thiết lập của mốc.' },
  { name: 'hanChot', label: 'Hạn hoàn thành mốc', example: '07/11/2026 00:00', detail: 'Lấy từ thời gian đóng đã thiết lập của mốc.' },
  { name: 'link', label: 'Liên kết truy cập hệ thống', example: 'Đường dẫn đến hệ thống', detail: 'Hệ thống tự điền đường dẫn để người nhận mở xem.' },
]
const escapeHtml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const editorContent = (value: string) => /<(p|h[1-6]|table|ul|ol|blockquote)(\s|>)/i.test(value)
  ? value : value.split(/\r?\n/).map(line => `<p>${escapeHtml(line)}</p>`).join('')

export function RoundScheduleView() {
  const [rounds, setRounds] = useState<Round[]>([])
  const [roundId, setRoundId] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void workflowService.core.rounds().then(items => {
      if (!active) return
      setRounds(items)
      setRoundId(items.find(round => round.active)?.id ?? items[0]?.id)
    }).catch(e => { if (active) setError(errorText(e)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const selected = rounds.find(round => round.id === roundId)
  return <ManagementWorkspace title="Mốc nộp & thông báo" loading={loading}
    description="Chọn đợt ĐATN để quản lý thời hạn nộp hồ sơ và thông báo email."
    filters={<FilterField label="Đợt ĐATN" htmlFor="schedule-round"><Select id="schedule-round"
      showSearch optionFilterProp="label" placeholder="Chọn đợt ĐATN" value={roundId} onChange={setRoundId}
      options={rounds.map(round => ({ value: round.id, label: roundOptionLabel(round) }))} /></FilterField>}>
    {error && <ErrorState message={error} />}
    {!loading && !error && !selected && <Alert type="info" showIcon title="Chưa có đợt ĐATN. Hãy tạo đợt tại mục Các đợt ĐATN." />}
    {selected && <RoundScheduleDetails key={selected.id} round={selected} />}
  </ManagementWorkspace>
}

function RoundScheduleDetails({ round }: { round: Round }) {
  const can = usePermissions()
  const { message } = App.useApp()
  const [windows, setWindows] = useState<StepWindow[]>([])
  const [steps, setSteps] = useState<WorkflowStep[]>([])
  const [campaigns, setCampaigns] = useState<RoundMailCampaign[]>([])
  const [deliveries, setDeliveries] = useState<RoundMailDelivery[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [windowDrafts, setWindowDrafts] = useState<Record<string, WindowDraft>>({})
  const [windowErrors, setWindowErrors] = useState<Record<string, string>>({})
  const [campaignOpen, setCampaignOpen] = useState(false)
  const [emailTemplates, setEmailTemplates] = useState<NotificationTemplate[]>([])
  const [templateCode, setTemplateCode] = useState<string>()
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [templatesError, setTemplatesError] = useState('')
  useEffect(() => {
    if (!campaignOpen) return
    let active = true
    setTemplatesLoading(true); setTemplatesError('')
    void notificationService.campaignTemplates().then(items => { if (active) setEmailTemplates(items) })
      .catch(error => { if (active) { setEmailTemplates([]); setTemplatesError(errorText(error)) } })
      .finally(() => { if (active) setTemplatesLoading(false) })
    return () => { active = false }
  }, [campaignOpen])
  const [recipientsOpen, setRecipientsOpen] = useState(false)
  const [students, setStudents] = useState<NotificationStudent[]>([])
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [recipientsLoading, setRecipientsLoading] = useState(false)
  const [recipientsError, setRecipientsError] = useState('')
  const [studentQuery, setStudentQuery] = useState('')
  const openRecipients = async () => {
    setRecipientsOpen(true); setRecipientsLoading(true); setRecipientsError(''); setStudentQuery('')
    try {
      const items = await workflowService.core.notificationStudents(round.id)
      setStudents(items); setSelectedStudentIds(items.filter(item => item.selected).map(item => item.id))
    } catch (e) { setRecipientsError(errorText(e)) } finally { setRecipientsLoading(false) }
  }
  const saveRecipients = async () => {
    setSaving(true)
    try {
      await workflowService.core.saveNotificationStudents(round.id, selectedStudentIds)
      setRecipientsOpen(false); setPreview(undefined)
      message.success('Đã lưu danh sách sinh viên nhận thông báo của đợt')
    } catch (e) { setRecipientsError(errorText(e)) } finally { setSaving(false) }
  }
  const [draftId, setDraftId] = useState<string>()
  const [preview, setPreview] = useState<{ data: MailPreview; payload: MailCampaignInput; confirm: boolean }>()
  const [campaignForm] = Form.useForm<CampaignValues>()
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [nextWindows, nextSteps, nextCampaigns, nextDeliveries] = await Promise.all([
        workflowService.core.windows(round.id), workflowService.core.roundSteps(round.id),
        workflowService.core.mailCampaigns(round.id),
        workflowService.core.mailDeliveries(round.id),
      ])
      setWindows(nextWindows); setSteps(nextSteps); setCampaigns(nextCampaigns); setDeliveries(nextDeliveries)
    } catch (e) { setError(errorText(e)) } finally { setLoading(false) }
  }, [round.id])
  useEffect(() => { void load() }, [load])
  const unavailable = loading || saving || !!error
  // Steps done by lecturers, faculty or committee notify automatically when they act; admin only prompts students.
  const manualWindows = windows.filter(slot => steps.find(step => step.step_key === slot.step_key)?.assignee_role === 'STUDENT')
  const windowValue = (stepKey: string): WindowDraft => {
    const slot = windows.find(item => item.step_key === stepKey)
    return windowDrafts[stepKey] ?? { opensAt: slot ? dayjs(slot.opens_at) : null, closesAt: slot ? dayjs(slot.closes_at) : null }
  }
  const updateWindowValue = (stepKey: string, field: keyof WindowDraft, value: dayjs.Dayjs | null) => {
    setWindowDrafts(previous => ({ ...previous, [stepKey]: { ...windowValue(stepKey), [field]: value } }))
    setWindowErrors(previous => ({ ...previous, [stepKey]: '' }))
  }
  const saveWindow = async (stepKey: string) => {
    if (saving || !can(schedulePermissions.update)) return
    const values = windowValue(stepKey)
    try {
      if (!values.opensAt || !values.closesAt) throw new Error('Chọn đủ ngày giờ bắt đầu và kết thúc')
      if (!values.opensAt.isBefore(values.closesAt)) throw new Error('Ngày giờ kết thúc phải sau ngày giờ bắt đầu')
      await validateCalendarTime(values.opensAt, round.semester_starts_on, round.semester_ends_on)
      await validateCalendarTime(values.closesAt, round.semester_starts_on, round.semester_ends_on)
    } catch (e) { setWindowErrors(previous => ({ ...previous, [stepKey]: errorText(e) })); return }
    setSaving(true)
    try {
      const opensAt = values.opensAt!.toISOString(), closesAt = values.closesAt!.toISOString()
      await workflowService.core.saveWindow(round.id, { stepKey, opensAt, closesAt })
      // Update this row immediately; preserve unsaved dates in other rows.
      setWindows(previous => {
        const existing = previous.find(item => item.step_key === stepKey)
        const updated: StepWindow = { ...existing, id: existing?.id ?? stepKey, round_id: round.id, step_key: stepKey, opens_at: opensAt, closes_at: closesAt }
        return existing ? previous.map(item => item.step_key === stepKey ? updated : item) : [...previous, updated]
      })
      setWindowDrafts(previous => { const next = { ...previous }; delete next[stepKey]; return next })
      setWindowErrors(previous => ({ ...previous, [stepKey]: '' }))
      message.success('Đã lưu mốc thời gian')
    } catch (e) { setWindowErrors(previous => ({ ...previous, [stepKey]: errorText(e) })) }
    finally { setSaving(false) }
  }
  const openCampaign = async (plan = false, draft?: RoundMailCampaign) => {
    setTemplateCode(undefined)
    campaignForm.resetFields()
    setDraftId(draft?.id)
    campaignForm.setFieldsValue(draft ? { ...draft, message: editorContent(draft.message), priority: draft.priority as NotificationPriority ?? 'NORMAL', audience: draft.audience ?? 'STUDENT', stepKey: draft.step_key } : { audience: 'STUDENT', priority: 'NORMAL' })
    if (plan) {
      setSaving(true)
      try {
        const template = await notificationService.overviewTemplate(round.id)
        campaignForm.setFieldsValue(template)
        setTemplateCode('CAMPAIGN_OVERVIEW')
      } catch (e) { message.error(errorText(e)); return }
      finally { setSaving(false) }
    }
    setCampaignOpen(true)
  }
  /** Picking a milestone fills in a starter message; admin can still change the content. */
  const pickMilestone = (stepKey?: string) => {
    if (templateCode) return
    const slot = windows.find(item => item.step_key === stepKey)
    if (!slot) return
    campaignForm.setFieldsValue({
      subject: '[{{tenDot}}] Mở {{tenMoc}}',
      message: '<p>Chào {{tenNguoiNhan}},</p><p>Mốc <strong>{{tenMoc}}</strong> của {{tenDot}} mở từ {{batDau}} đến hạn chót {{hanChot}}.</p><p>Vui lòng truy cập hệ thống để thực hiện đúng hạn.</p>',
    })
  }
  const prepareMail = async (mode: 'DRAFT' | 'NOW', previewOnly = false) => {
    let values: CampaignValues
    try { values = await campaignForm.validateFields() } catch { return }
    setSaving(true)
    try {
      const payload: MailCampaignInput = {
        subject: values.subject, message: values.message,
        audience: values.audience, stepKey: values.stepKey, priority: values.priority,
        cc: values.cc?.trim() || undefined, bcc: values.bcc?.trim() || undefined,
        mode, draftId,
      }
      if (mode === 'DRAFT') {
        const id = await workflowService.core.scheduleMail(round.id, payload)
        setDraftId(id)
        setCampaigns(await workflowService.core.mailCampaigns(round.id))
        message.success('Đã lưu bản nháp')
      } else setPreview({ data: await workflowService.core.previewMail(round.id, payload), payload, confirm: !previewOnly })
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }
  const confirmMail = async () => {
    if (!preview || saving) return
    setSaving(true)
    try {
      await workflowService.core.scheduleMail(round.id, preview.payload)
      setPreview(undefined); setCampaignOpen(false); setDraftId(undefined); campaignForm.resetFields()
      message.success('Đã tạo thông báo và chuyển email đủ điều kiện vào hàng đợi')
      await load()
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }

  const cancelMail = async (campaign: RoundMailCampaign) => {
    setSaving(true)
    try {
      await workflowService.core.cancelMail(round.id, campaign.id)
      setCampaigns(await workflowService.core.mailCampaigns(round.id))
      message.success('Đã huỷ lịch gửi')
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }

  const stepLabel = (key?: string) => key ? steps.find(step => step.step_key === key)?.label || key : '—'
  return <ManagementCard title={<Space wrap>{round.name}<Tag color={round.active ? 'green' : 'default'}>{round.active ? 'Đang mở' : 'Đã đóng'}</Tag></Space>}
    extra={<Space wrap><Button permission={schedulePermissions.create} disabled={saving} onClick={() => void openRecipients()}>Sinh viên nhận thông báo</Button><Button action="refresh" loading={loading} disabled={saving} onClick={() => void load()}>Làm mới</Button></Space>}>
    {error && <ErrorState message={error} onRetry={() => void load()} />}
    <ManagementTabs items={[
      { key: 'windows', label: 'Kế hoạch & Mốc thời gian', children: <>
        <div className={styles.sectionHeader}>
          <Space wrap><strong>Mốc thời gian từng bước thực hiện</strong><Tag>HK{round.semester_number} · {round.academic_year_code}</Tag></Space>
          <Button permission={schedulePermissions.create} type="primary" disabled={unavailable || !steps.length || Object.keys(windowDrafts).length > 0} onClick={() => openCampaign(true)}>Email tổng quan quy trình</Button>
        </div>
        {Object.keys(windowDrafts).length > 0 && <Alert className={styles.notice} type="info" showIcon title="Lưu các mốc đang chỉnh sửa trước khi soạn email kế hoạch." />}
        {!round.workflow_definition_id && <Alert type="info" showIcon className={styles.notice}
          title="Hãy chọn quy trình cho đợt tại mục Danh sách đợt." />}
        <div className={styles.grid}><SimpleDataTable<WorkflowStep> rowKey="step_key" pagination={false} dataSource={steps} columns={[
          { title: 'STT', width: 65, render: (_, __, index) => index + 1 },
          { title: 'Bước thực hiện', dataIndex: 'label' },
          { title: 'Bắt đầu', width: 240, render: (_, row) => <DatePicker aria-label={`Bắt đầu · ${row.label}`} value={windowValue(row.step_key).opensAt} onChange={value => updateWindowValue(row.step_key, 'opensAt', value)} disabled={unavailable || !can(schedulePermissions.update)} showTime format="DD/MM/YYYY HH:mm" className={styles.fullWidth} disabledDate={value => outsideCalendarDay(value, round.semester_starts_on, round.semester_ends_on)} /> },
          { title: 'Kết thúc', width: 240, render: (_, row) => <DatePicker aria-label={`Kết thúc · ${row.label}`} value={windowValue(row.step_key).closesAt} onChange={value => updateWindowValue(row.step_key, 'closesAt', value)} disabled={unavailable || !can(schedulePermissions.update)} showTime format="DD/MM/YYYY HH:mm" className={styles.fullWidth} disabledDate={value => outsideCalendarDay(value, round.semester_starts_on, round.semester_ends_on)} /> },
          { title: 'Trạng thái', width: 200, render: (_, row) => windowErrors[row.step_key]
            ? <span role="alert" className={styles.fieldError}>{windowErrors[row.step_key]}</span>
            : <Tag color={windowDrafts[row.step_key] ? 'orange' : windows.some(slot => slot.step_key === row.step_key) ? 'green' : 'default'}>{windowDrafts[row.step_key] ? 'Chưa lưu thay đổi' : windows.some(slot => slot.step_key === row.step_key) ? 'Đã thiết lập' : 'Chưa thiết lập'}</Tag> },
          { title: 'Thao tác', width: 100, render: (_, row) => <Button permission={schedulePermissions.update} action="save" size="small" disabled={unavailable || !windowDrafts[row.step_key]} onClick={() => void saveWindow(row.step_key)}>Lưu</Button> },
        ]} /></div>
      </> },
      { key: 'mail', label: 'Thông báo email', children: <div className={styles.mailContent}>
        <div className={styles.sectionHeader}><strong>Thông báo email</strong>
          <Space wrap><Button permission={schedulePermissions.create} disabled={unavailable || !steps.length || Object.keys(windowDrafts).length > 0} onClick={() => openCampaign(true)}>Email tổng quan quy trình</Button><Button permission={schedulePermissions.create} type="primary" action="add" disabled={unavailable} onClick={() => openCampaign()}>Tạo thông báo</Button></Space>
        </div>
        <Tabs items={[
          { key: 'campaigns', label: 'Bản nháp & Lịch gửi', children: <div className={styles.grid}><SimpleDataTable<RoundMailCampaign> rowKey="id" dataSource={campaigns} columns={[
            { title: 'Tiêu đề', dataIndex: 'subject' }, { title: 'Mốc', dataIndex: 'step_key', render: stepLabel },
            { title: 'Gửi cho', dataIndex: 'audience', render: audienceLabel },
            { title: 'Ưu tiên', dataIndex: 'priority', render: value => <Tag color={priorityOf(value).color}>{priorityOf(value).label}</Tag> },
            { title: 'Thời gian dự kiến', dataIndex: 'scheduled_at', render: (value, row) => row.status === 'DRAFT' ? '—' : date(value) },
            { title: 'Trạng thái', dataIndex: 'status', render: value => <Tag color={CAMPAIGN_STATUS[value]?.color}>{CAMPAIGN_STATUS[value]?.label ?? value}</Tag> },
            { title: 'Số người nhận', dataIndex: 'recipient_count' },
            { title: 'Thao tác', width: 120, render: (_, row) => row.status === 'DRAFT' ? <Button permission={schedulePermissions.create} disabled={unavailable} onClick={() => openCampaign(false, row)}>Mở bản nháp</Button> : row.status === 'SCHEDULED'
              ? <Popconfirm title="Huỷ lịch gửi thông báo này?" okText="Huỷ lịch" onConfirm={() => void cancelMail(row)}>
                <Button permission={schedulePermissions.update} action="stop" size="small" danger disabled={unavailable}>Huỷ</Button>
              </Popconfirm> : '—' },
          ]} /></div> },
          { key: 'history', label: 'Lịch sử gửi', children: <div className={styles.grid}><SimpleDataTable<RoundMailDelivery> rowKey="id" dataSource={deliveries} columns={[
            { title: 'Email', dataIndex: 'recipient_email' }, { title: 'Tiêu đề', dataIndex: 'subject' },
            { title: 'Trạng thái', dataIndex: 'status', render: value => <Tag color={DELIVERY_STATUS[value]?.color}>{DELIVERY_STATUS[value]?.label ?? value}</Tag> },
            { title: 'Gửi lúc', dataIndex: 'sent_at', render: date }, { title: 'Lỗi', dataIndex: 'last_error', render: value => value || '—' },
          ]} /></div> },
        ]} />
      </div> },
    ]} />
    <Modal className={styles.composeModal} title={<div className={styles.composeTitle}>Soạn thông báo<span>Đợt {round.name} · Nội dung gửi đến người nhận đã chọn</span></div>} open={campaignOpen} width={1200} closable={!saving} mask={{ closable: false }} onCancel={() => setCampaignOpen(false)} footer={<Space wrap>
      <Button disabled={saving} onClick={() => setCampaignOpen(false)}>Đóng</Button>
      <Button permission={schedulePermissions.create} disabled={saving} onClick={() => void prepareMail('DRAFT')}>Lưu bản nháp</Button>
      <Button disabled={saving} onClick={() => void prepareMail('NOW', true)}>Xem trước</Button>
      <Button permission={schedulePermissions.create} type="primary" loading={saving} onClick={() => void prepareMail('NOW')}>Gửi ngay</Button>
    </Space>}>
      <div className={styles.composeLayout}>
      <Form form={campaignForm} layout="vertical" disabled={saving} className={styles.composeForm}>
        <div className={styles.composeSectionLabel}>01 · Thiết lập thông báo</div>
        <Form.Item name="stepKey" label="Mốc liên quan" extra="Chọn mốc để dùng nội dung mẫu và tự điền thời gian. Bỏ trống nếu gửi thông báo chung.">
          <Select allowClear placeholder="Thông báo chung (không gắn mốc)" onChange={pickMilestone}
            options={manualWindows.map(slot => ({ value: slot.step_key, label: `${stepLabel(slot.step_key)} — mở ${date(slot.opens_at)}` }))} />
        </Form.Item>
        <div className={styles.composeOptions}>
          <Form.Item name="audience" label="Người nhận" rules={[{ required: true }]} extra="Sinh viên theo danh sách nhận thông báo; giảng viên theo danh sách của đợt.">
            <Radio.Group optionType="button" buttonStyle="solid" options={AUDIENCES} />
          </Form.Item>
          <Form.Item name="priority" label="Mức ưu tiên" rules={[{ required: true }]}>
            <Radio.Group options={PRIORITY_OPTIONS.map(option => ({ value: option.value, label: option.value === 'LOW' ? `${option.label} (chỉ trong hệ thống)` : option.label }))} />
          </Form.Item>
        </div>
        <div className={styles.composeSectionLabel}>02 · Nội dung thông báo</div>
        <Form.Item label="Mẫu email" extra="Áp dụng mẫu sẽ thay tiêu đề, nội dung và ưu tiên đang soạn. Thay đổi ở đây chỉ áp dụng cho lần gửi này.">
          <Space.Compact style={{ width: '100%' }}>
            <Select style={{ flex: 1 }} placeholder="Chọn mẫu đã lưu" loading={templatesLoading} value={templateCode} onChange={setTemplateCode}
              options={[...emailTemplates.map(item => ({ value: item.code, label: item.name })), ...(templateCode === 'CAMPAIGN_OVERVIEW' ? [{ value: 'CAMPAIGN_OVERVIEW', label: 'Email tổng quan quy trình' }] : [])]} />
            <Button disabled={!templateCode || templateCode === 'CAMPAIGN_OVERVIEW' || templatesLoading || saving} onClick={() => {
              const selected = emailTemplates.find(item => item.code === templateCode)
              if (!selected) return
              const requiresMilestone = /\{\{\s*(tenMoc|batDau|hanChot)\s*}}/.test(selected.subject + selected.body)
              if (requiresMilestone && !campaignForm.getFieldValue('stepKey')) { message.warning('Chọn mốc liên quan trước khi áp dụng mẫu này.'); return }
              campaignForm.setFieldsValue({ subject: selected.subject, message: editorContent(selected.body), priority: selected.priority })
            }}>Áp dụng mẫu</Button>
          </Space.Compact>
        </Form.Item>
        {templatesError && <Alert type="warning" showIcon title="Không tải được mẫu email" description={templatesError} />}

        <Form.Item name="subject" label="Tiêu đề" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} placeholder="Ví dụ: [{{tenDot}}] Thông báo mở {{tenMoc}}" /></Form.Item>
        <Form.Item name="message" label="Nội dung" rules={[{ required: true, whitespace: true }]}>
          <RichTextEditor disabled={saving} placeholder="Soạn nội dung thông báo. Có thể dùng các biến trong hướng dẫn bên cạnh..." />
        </Form.Item>
        <div className={styles.composeSectionLabel}>03 · Người nhận bổ sung <span>Không bắt buộc</span></div>
        <div className={styles.composeOptions}>
          <Form.Item name="cc" label="CC" extra="Người nhận thấy các địa chỉ CC. Ngăn cách nhiều email bằng dấu phẩy."><Input placeholder="khoa@truong.edu.vn" /></Form.Item>
          <Form.Item name="bcc" label="BCC" extra="Ẩn địa chỉ BCC với những người nhận khác."><Input placeholder="Địa chỉ email nhận bản sao ẩn" /></Form.Item>
        </div>
      </Form>
      <aside className={styles.variableGuide} aria-label="Hướng dẫn dùng biến trong thông báo">
        <div className={styles.variableGuideTitle}>Biến tự động</div>
        <p>Giữ nguyên cú pháp <code>{'{{tenBien}}'}</code> trong tiêu đề hoặc nội dung. Khi gửi, hệ thống thay biến bằng thông tin thực tế.</p>
        <div className={styles.variableExample}><strong>Ví dụ</strong><div>{'Chào {{tenNguoiNhan}},'}</div><span>→ Chào Nguyễn Văn An,</span></div>
        {CAMPAIGN_VARIABLES.map(variable => <div key={variable.name} className={styles.variableItem}>
          <code>{`{{${variable.name}}}`}</code><strong>{variable.label}</strong><p>{variable.detail}</p><small>Ví dụ: {variable.name === 'tenDot' ? round.name : variable.example}</small>
        </div>)}
        <Alert type="info" showIcon title="Kiểm tra trước khi gửi" description="Với thông báo chung, không dùng biến tên mốc hoặc thời gian mốc. Bấm Xem trước để kiểm tra nội dung và người nhận." />
      </aside>
      </div>
    </Modal>
    <Modal title="Xem trước thông báo" open={!!preview} width={900} closable={!saving} mask={{ closable: false }} onCancel={() => setPreview(undefined)} footer={<Space>
      <Button disabled={saving} onClick={() => setPreview(undefined)}>Quay lại</Button>
      {preview?.confirm && <Button permission={schedulePermissions.create} type="primary" loading={saving} disabled={!preview.data.recipientCount} onClick={() => void confirmMail()}>Xác nhận gửi ngay</Button>}
    </Space>}>
      {preview && <>
        <Space wrap className={styles.notice}><Tag>{preview.data.recipientCount} người nhận</Tag><Tag>{preview.data.emailCount} có email</Tag><Tag color={preview.data.missingEmailCount ? 'orange' : 'default'}>{preview.data.missingEmailCount} thiếu email</Tag></Space>
        {!preview.data.mailEnabled && <Alert className={styles.notice} type="warning" showIcon title="Email chưa được bật hoặc chưa có địa chỉ gửi. Hiện chỉ tạo thông báo trong hệ thống." />}
        {preview.payload.priority === 'LOW' && <Alert className={styles.notice} type="info" showIcon title="Ưu tiên thấp: chỉ tạo thông báo trong hệ thống, không gửi email." />}
        <p>Gửi ngay: tạo thông báo và đưa email vào hàng đợi. Hệ thống xử lý mỗi phút, không giới hạn giờ gửi.</p>
        {!preview.data.recipientCount && <Alert type="warning" showIcon className={styles.notice} title="Chưa có người nhận đang hoạt động. Chọn sinh viên nhận thông báo hoặc kiểm tra giảng viên của đợt." action={<Button permission={schedulePermissions.create} onClick={() => void openRecipients()}>Chọn sinh viên</Button>} />}
        <EmailPreview html={preview.data.html} />
      </>}
    </Modal>
    <Modal title="Sinh viên nhận thông báo của đợt" open={recipientsOpen} width={950} closable={!saving} mask={{ closable: false }} onCancel={() => setRecipientsOpen(false)} onOk={() => void saveRecipients()} confirmLoading={saving} okText="Lưu danh sách" okButtonProps={{ disabled: recipientsLoading || !!recipientsError || !can(schedulePermissions.create) }}>
      <p>Danh sách dùng để gửi thông báo của đợt. Chọn sinh viên không tạo hồ sơ đăng ký ĐATN.</p>
      {recipientsError && <ErrorState message={recipientsError} onRetry={() => void openRecipients()} />}
      <Space wrap className={styles.notice}>
        <Input placeholder="Tìm mã, tên hoặc email sinh viên" aria-label="Tìm sinh viên nhận thông báo" value={studentQuery} onChange={event => setStudentQuery(event.target.value)} />
        <Tag>Đã chọn {selectedStudentIds.length} sinh viên</Tag>
      </Space>
      <div style={{ height: 400 }}><SimpleDataTable<NotificationStudent> rowKey="id" loading={recipientsLoading} dataSource={students.filter(item => `${item.username} ${item.full_name} ${item.email ?? ''}`.toLocaleLowerCase('vi').includes(studentQuery.trim().toLocaleLowerCase('vi')))}
        rowSelection={{ selectedRowKeys: selectedStudentIds, preserveSelectedRowKeys: true, onChange: keys => setSelectedStudentIds(keys.map(String)), getCheckboxProps: () => ({ disabled: saving || recipientsLoading }) }}
        columns={[
          { title: 'Mã sinh viên', dataIndex: 'username' },
          { title: 'Họ tên', dataIndex: 'full_name' },
          { title: 'Email', dataIndex: 'email', render: value => value || 'Chưa có email' },
          { title: 'Tài khoản', dataIndex: 'status', render: value => value === 'ACTIVE' ? 'Hoạt động' : 'Không hoạt động — không nhận thông báo' },
        ]} /></div>
    </Modal>
  </ManagementCard>
}
