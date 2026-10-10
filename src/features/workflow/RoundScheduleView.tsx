import { schedulePermissions } from '@/features/workflow/RoundSchedule.permissions'
import { usePermissions } from '@/features/auth/PermissionContext'
import { useCallback, useEffect, useState } from 'react'
import dayjs from 'dayjs'
import {
  Alert, App, Button, Card, DatePicker, ErrorState, FilterField, Form, Input,
  InputNumber, ManagementWorkspace, Modal, Select, SimpleDataTable, Space, Tabs, Tag,
} from '@/components/ui'
import {
  workflowService, type Round, type RoundMailCampaign, type RoundMailDelivery,
  type StepWindow, type WorkflowStep,
} from '@/services/api/workflowService'
import { roundOptionLabel } from './RegistrationOverview'
import styles from './RoundScheduleView.module.scss'

const errorText = (error: unknown) => error instanceof Error ? error.message : 'Không thực hiện được yêu cầu'
const date = (value?: string) => value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'
type WindowValues = { stepKey: string; opensAt: dayjs.Dayjs; closesAt: dayjs.Dayjs }
type CampaignValues = { subject: string; message: string; scheduledAt: dayjs.Dayjs }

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
  return <ManagementWorkspace title="Mốc nộp & thông báo" loading={loading} scrollBody
    description="Chọn đợt ĐATN để quản lý thời hạn nộp hồ sơ, lịch nhắc và thông báo email."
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
  const [windowOpen, setWindowOpen] = useState(false)
  const [campaignOpen, setCampaignOpen] = useState(false)
  const [windowForm] = Form.useForm<WindowValues>()
  const [mailForm] = Form.useForm()
  const [campaignForm] = Form.useForm<CampaignValues>()
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [nextWindows, nextSteps, settings, nextCampaigns, nextDeliveries] = await Promise.all([
        workflowService.core.windows(round.id), workflowService.core.roundSteps(round.id),
        workflowService.core.mailSettings(round.id), workflowService.core.mailCampaigns(round.id),
        workflowService.core.mailDeliveries(round.id),
      ])
      setWindows(nextWindows); setSteps(nextSteps); setCampaigns(nextCampaigns); setDeliveries(nextDeliveries)
      mailForm.setFieldsValue({ remindBeforeHours: settings.remind_before_hours, remindAfterHours: settings.remind_after_hours })
    } catch (e) { setError(errorText(e)) } finally { setLoading(false) }
  }, [round.id, mailForm])
  useEffect(() => { void load() }, [load])
  const unavailable = loading || saving || !!error
  const openWindow = (window?: StepWindow) => {
    windowForm.resetFields()
    if (window) windowForm.setFieldsValue({ stepKey: window.step_key, opensAt: dayjs(window.opens_at), closesAt: dayjs(window.closes_at) })
    setWindowOpen(true)
  }
  const saveWindow = async (values: WindowValues) => {
    setSaving(true)
    try {
      await workflowService.core.saveWindow(round.id, {
        stepKey: values.stepKey, opensAt: values.opensAt.toISOString(), closesAt: values.closesAt.toISOString(),
      })
      setWindows(await workflowService.core.windows(round.id))
      setWindowOpen(false)
      message.success('Đã lưu mốc thời gian')
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }
  const saveMailSettings = async (values: { remindBeforeHours: number; remindAfterHours: number }) => {
    setSaving(true)
    try {
      await workflowService.core.saveMailSettings(round.id, values.remindBeforeHours, values.remindAfterHours)
      message.success('Đã lưu lịch nhắc email')
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }
  const scheduleMail = async (values: CampaignValues) => {
    setSaving(true)
    try {
      await workflowService.core.scheduleMail(round.id, values.subject, values.message, values.scheduledAt.toISOString())
      setCampaigns(await workflowService.core.mailCampaigns(round.id))
      setCampaignOpen(false)
      message.success('Đã lên lịch thông báo')
    } catch (e) { message.error(errorText(e)) } finally { setSaving(false) }
  }
  return <Card title={<Space wrap>{round.name}<Tag color={round.active ? 'green' : 'default'}>{round.active ? 'Đang mở' : 'Đã đóng'}</Tag></Space>}
    extra={<Button action="refresh" loading={loading} disabled={saving} onClick={() => void load()}>Làm mới</Button>}>
    {error && <ErrorState message={error} onRetry={() => void load()} />}
    <Tabs items={[
      { key: 'windows', label: 'Mốc nộp hồ sơ', children: <>
        <div className={styles.sectionHeader}><strong>Mốc mở/đóng từng bước nộp</strong>
          <Button permission={schedulePermissions.update} type="primary" action="calendar" disabled={unavailable || !round.workflow_definition_id} onClick={() => openWindow()}>Thiết lập mốc</Button>
        </div>
        {!round.workflow_definition_id && <Alert type="info" showIcon className={styles.notice}
          title="Hãy chọn quy trình cho đợt tại mục Các đợt ĐATN trước khi thiết lập mốc nộp." />}
        <div className={styles.grid}><SimpleDataTable<StepWindow> rowKey="id" dataSource={windows} columns={[
          { title: 'Bước nộp', dataIndex: 'step_key', render: key => steps.find(step => step.step_key === key)?.label || key },
          { title: 'Mở từ', dataIndex: 'opens_at', render: date },
          { title: 'Đóng lúc', dataIndex: 'closes_at', render: date },
          { title: 'Thao tác', width: 100, render: (_, row) => <Button permission={schedulePermissions.update} action="edit" size="small" disabled={unavailable} onClick={() => openWindow(row)}>Sửa</Button> },
        ]} /></div>
      </> },
      { key: 'mail', label: 'Thông báo email', children: <>
        <div className={styles.sectionHeader}><strong>Lịch nhắc & thông báo</strong>
          <Button permission={schedulePermissions.create} type="primary" action="add" disabled={unavailable} onClick={() => { campaignForm.resetFields(); setCampaignOpen(true) }}>Tạo thông báo cho sinh viên</Button>
        </div>
        <p>Nhắc hạn chung gửi đến sinh viên và giảng viên tham gia đợt. Đặt 0 giờ để tắt một loại nhắc.</p>
        <Form form={mailForm} layout="inline" onFinish={saveMailSettings} className={styles.reminderForm} disabled={unavailable}>
          <Form.Item name="remindBeforeHours" label="Trước hạn (giờ)" rules={[{ required: true }]}><InputNumber min={0} max={720} precision={0} /></Form.Item>
          <Form.Item name="remindAfterHours" label="Quá hạn (giờ)" rules={[{ required: true }]}><InputNumber min={0} max={720} precision={0} /></Form.Item>
          <Button permission={schedulePermissions.update} type="primary" action="save" htmlType="submit" loading={saving} disabled={unavailable}>Lưu lịch nhắc</Button>
        </Form>
        <Tabs items={[
          { key: 'campaigns', label: 'Thông báo đã lập lịch', children: <div className={styles.grid}><SimpleDataTable<RoundMailCampaign> rowKey="id" dataSource={campaigns} columns={[
            { title: 'Tiêu đề', dataIndex: 'subject' }, { title: 'Gửi lúc', dataIndex: 'scheduled_at', render: date },
            { title: 'Trạng thái', dataIndex: 'status', render: value => <Tag color={value === 'SCHEDULED' ? 'blue' : 'green'}>{value === 'SCHEDULED' ? 'Đang chờ' : 'Đã đưa vào hàng gửi'}</Tag> },
            { title: 'Số người nhận', dataIndex: 'recipient_count' },
          ]} /></div> },
          { key: 'history', label: 'Lịch sử gửi', children: <div className={styles.grid}><SimpleDataTable<RoundMailDelivery> rowKey="id" dataSource={deliveries} columns={[
            { title: 'Email', dataIndex: 'recipient_email' }, { title: 'Tiêu đề', dataIndex: 'subject' },
            { title: 'Trạng thái', render: (_, row) => <Tag color={row.status === 'SENT' ? 'green' : row.attempts >= 5 ? 'red' : 'blue'}>{row.status === 'SENT' ? 'Đã gửi' : row.attempts >= 5 ? 'Gửi thất bại' : 'Đang chờ gửi'}</Tag> },
            { title: 'Gửi lúc', dataIndex: 'sent_at', render: date }, { title: 'Lỗi', dataIndex: 'last_error', render: value => value || '—' },
          ]} /></div> },
        ]} />
      </> },
    ]} />
    <Modal title="Mốc thời gian bước nộp" open={windowOpen} okButtonProps={{ disabled: !can(schedulePermissions.update) }} confirmLoading={saving} onCancel={() => setWindowOpen(false)} onOk={() => windowForm.submit()} okText="Lưu mốc">
      <Form form={windowForm} layout="vertical" onFinish={saveWindow} disabled={saving}>
        <Form.Item name="stepKey" label="Bước nộp" rules={[{ required: true }]}><Select options={steps.filter(step => step.kind === 'SUBMIT' || step.step_key === 'registerThesis').map(step => ({ value: step.step_key, label: step.label }))} /></Form.Item>
        <Form.Item name="opensAt" label="Mở từ" rules={[{ required: true }]}><DatePicker showTime format="DD/MM/YYYY HH:mm" className={styles.fullWidth} /></Form.Item>
        <Form.Item name="closesAt" label="Đóng lúc" dependencies={['opensAt']} rules={[{ required: true }, ({ getFieldValue }) => ({
          validator: (_, value) => !value || !getFieldValue('opensAt') || value.isAfter(getFieldValue('opensAt'))
            ? Promise.resolve() : Promise.reject(new Error('Thời điểm đóng phải sau thời điểm mở')),
        })]}><DatePicker showTime format="DD/MM/YYYY HH:mm" className={styles.fullWidth} /></Form.Item>
      </Form>
    </Modal>
    <Modal title="Thông báo chung cho sinh viên trong đợt" open={campaignOpen} okButtonProps={{ disabled: !can(schedulePermissions.create) }} confirmLoading={saving} onCancel={() => setCampaignOpen(false)} onOk={() => campaignForm.submit()} okText="Lên lịch gửi">
      <Form form={campaignForm} layout="vertical" onFinish={scheduleMail} disabled={saving}>
        <Form.Item name="subject" label="Tiêu đề" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="message" label="Nội dung" rules={[{ required: true, whitespace: true }]}><Input.TextArea rows={5} /></Form.Item>
        <Form.Item name="scheduledAt" label="Thời gian gửi" rules={[{ required: true }, {
          validator: (_, value) => !value || value.isAfter(dayjs()) ? Promise.resolve() : Promise.reject(new Error('Chọn thời gian gửi trong tương lai')),
        }]}><DatePicker showTime format="DD/MM/YYYY HH:mm" className={styles.fullWidth} /></Form.Item>
      </Form>
    </Modal>
  </Card>
}
