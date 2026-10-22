import { useCallback, useEffect, useState } from 'react'
import { App, Button, Empty, List, Pagination, Segmented, Space, Tag, Typography } from '@/components/ui'
import { CheckOutlined, ReloadOutlined } from '@ant-design/icons'
import { ManagementWorkspace } from '@/components/ui'
import { friendlyError } from '@/features/admin/pages/RbacManagement/rbacLabels'
import {
  NOTIFICATIONS_CHANGED, announceNotificationsChanged, notificationService, priorityOf, type InboxItem,
} from '@/services/api/notificationService'

const PAGE_SIZE = 20
const errorText = (error: unknown) => friendlyError(error, 'Không thực hiện được yêu cầu. Vui lòng thử lại.')
const dateText = (value?: string) => value ? new Date(value).toLocaleString('vi-VN') : '—'

export function NotificationsPage({ onNavigate }: { onNavigate?: (to: string) => void }) {
  const { message } = App.useApp()
  const [items, setItems] = useState<InboxItem[]>([])
  const [total, setTotal] = useState(0)
  const [unread, setUnread] = useState(0)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await notificationService.inbox({ unreadOnly, page: page - 1, size: PAGE_SIZE })
      setItems(result.items); setTotal(result.total); setUnread(result.unread)
    } catch (error) { message.error(errorText(error)) }
    finally { setLoading(false) }
  }, [message, page, unreadOnly])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const changed = () => { void load() }
    window.addEventListener(NOTIFICATIONS_CHANGED, changed)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, changed)
  }, [load])

  const markRead = async (item: InboxItem) => {
    if (item.read_at) return
    try { await notificationService.markRead(item.id); announceNotificationsChanged() }
    catch (error) { message.error(errorText(error)) }
  }
  const open = async (item: InboxItem) => {
    await markRead(item)
    if (item.link) onNavigate?.(item.link)
  }
  const readAll = async () => {
    try { await notificationService.readAll(); announceNotificationsChanged(); message.success('Đã đánh dấu tất cả là đã đọc') }
    catch (error) { message.error(errorText(error)) }
  }

  return <ManagementWorkspace title="Thông báo" scrollBody loading={loading}
    description={`Thông báo của hệ thống gửi đến bạn. Hiện có ${unread} thông báo chưa đọc.`}
    filters={<Segmented value={unreadOnly ? 'unread' : 'all'} onChange={value => { setUnreadOnly(value === 'unread'); setPage(1) }}
      options={[{ value: 'all', label: 'Tất cả' }, { value: 'unread', label: `Chưa đọc (${unread})` }]} />}
    actions={[
      { key: 'read-all', content: <Button icon={<CheckOutlined />} disabled={!unread} onClick={() => void readAll()}>Đánh dấu đã đọc tất cả</Button> },
      { key: 'refresh', content: <Button icon={<ReloadOutlined />} onClick={() => void load()}>Làm mới</Button> },
    ]}>
    {!items.length && !loading
      ? <Empty description={unreadOnly ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo'} />
      : <List dataSource={items} renderItem={item => {
        const priority = priorityOf(item.priority)
        return <List.Item style={{ background: item.read_at ? undefined : '#eff6ff', paddingInline: 12, cursor: item.link ? 'pointer' : 'default' }}
          onClick={() => void open(item)}
          actions={item.read_at ? [] : [<Button key="read" size="small" type="link" onClick={event => { event.stopPropagation(); void markRead(item) }}>Đánh dấu đã đọc</Button>]}>
          <List.Item.Meta
            title={<Space wrap size={6}>
              {item.priority !== 'NORMAL' && <Tag color={priority.color}>{priority.label}</Tag>}
              <Typography.Text strong={!item.read_at}>{item.title}</Typography.Text>
            </Space>}
            description={<>
              <div style={{ color: '#475569', whiteSpace: 'pre-line' }}>{item.body}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateText(item.created_at)}</Typography.Text>
            </>} />
        </List.Item>
      }} />}
    {total > PAGE_SIZE && <Pagination style={{ marginTop: 12, textAlign: 'right' }} current={page} pageSize={PAGE_SIZE} total={total}
      showSizeChanger={false} onChange={setPage} />}
  </ManagementWorkspace>
}
