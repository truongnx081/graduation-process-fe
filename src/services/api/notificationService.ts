import { apiClient } from './apiClient'

export type NotificationPriority = 'HIGH' | 'NORMAL' | 'LOW'
export interface InboxItem { id: string; title: string; body: string; link?: string; priority: NotificationPriority; category: string; read_at?: string; created_at: string }
export interface InboxPage { items: InboxItem[]; total: number; unread: number }
export interface NotificationTemplate { code: string; name: string; description?: string; priority: NotificationPriority; subject: string; body: string; updated_at?: string; updated_by_name?: string; customized: boolean; word_file_name?: string }
export interface TemplatePreview { subject: string; body: string; html: string }
export interface MailDelivery { id: string; round_id?: string; round_name?: string; step_key?: string; event_key: string; recipient_email: string; cc?: string; bcc?: string; subject: string; priority: NotificationPriority; status: 'PENDING' | 'SENT' | 'FAILED'; attempts: number; last_error?: string; created_at: string; sent_at?: string; next_attempt_at?: string }
export interface DeliveryFilter { status?: string; q?: string; roundId?: string }

export const PRIORITY_OPTIONS: { value: NotificationPriority; label: string; color: string }[] = [
  { value: 'HIGH', label: 'Quan trọng', color: 'red' },
  { value: 'NORMAL', label: 'Bình thường', color: 'blue' },
  { value: 'LOW', label: 'Thấp', color: 'default' },
]
export const priorityOf = (value?: string) => PRIORITY_OPTIONS.find(option => option.value === value) ?? PRIORITY_OPTIONS[1]

/** Fired after the inbox changes so the bell and the notifications page stay in step. */
export const NOTIFICATIONS_CHANGED = 'notifications-changed'
export const announceNotificationsChanged = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))

function unwrap<T>(response: unknown): T {
  return (response as { data: T }).data
}

export const notificationService = {
  overviewTemplate: async (roundId: string) => unwrap<{ subject: string; message: string; priority: NotificationPriority }>(await apiClient.get(`/notifications/campaign-templates/overview/${roundId}`)),
  campaignTemplates: async () => unwrap<NotificationTemplate[]>(await apiClient.get('/notifications/campaign-templates')),
  inbox: async (params: { unreadOnly?: boolean; page?: number; size?: number } = {}) =>
    unwrap<InboxPage>(await apiClient.get('/notifications', { params })),
  unreadCount: async () => unwrap<number>(await apiClient.get('/notifications/unread-count')),
  markRead: async (id: string) => { await apiClient.put(`/notifications/${id}/read`) },
  readAll: async () => { await apiClient.put('/notifications/read-all') },
  admin: {
    importWord: async (file: File) => {
      const form = new FormData(); form.append('file', file)
      return unwrap<{ body: string; fileName: string }>(await apiClient.post('/notifications/admin/templates/import-word', form, { headers: { 'Content-Type': 'multipart/form-data' } }))
    },
    saveWord: async (code: string, file: File, subject: string, priority: NotificationPriority) => {
      const form = new FormData(); form.append('file', file); form.append('subject', subject); form.append('priority', priority)
      await apiClient.put(`/notifications/admin/templates/${code}/word`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    downloadWord: async (code: string) => (await apiClient.get(`/notifications/admin/templates/${code}/word`, { responseType: 'arraybuffer' })) as unknown as ArrayBuffer,
    templates: async () => unwrap<NotificationTemplate[]>(await apiClient.get('/notifications/admin/templates')),
    variables: async () => unwrap<string[]>(await apiClient.get('/notifications/admin/variables')),
    saveTemplate: async (code: string, input: { subject: string; body: string; priority: NotificationPriority }) => {
      await apiClient.put(`/notifications/admin/templates/${code}`, input)
    },
    resetTemplate: async (code: string) => { await apiClient.post(`/notifications/admin/templates/${code}/reset`) },
    testTemplate: async (code: string) => { await apiClient.post(`/notifications/admin/templates/${code}/test`) },
    preview: async (subject: string, body: string) =>
      unwrap<TemplatePreview>(await apiClient.post('/notifications/admin/preview', { subject, body })),
    deliveries: async (filter: DeliveryFilter = {}) =>
      unwrap<MailDelivery[]>(await apiClient.get('/notifications/admin/deliveries', { params: filter })),
    deliveryStats: async () => unwrap<Record<string, number>>(await apiClient.get('/notifications/admin/deliveries/stats')),
    retry: async (id: string) => { await apiClient.post(`/notifications/admin/deliveries/${id}/retry`) },
  },
}
