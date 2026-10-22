import { useCallback, useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { BellOutlined } from '@ant-design/icons'
import { Badge, Button, Dropdown, Empty, Spin, Tag, Tooltip } from '@/components/ui'
import {
  NOTIFICATIONS_CHANGED, announceNotificationsChanged, notificationService, priorityOf, type InboxItem,
} from '@/services/api/notificationService'
import styles from './NotificationBell.module.scss'

const POLL_MS = 60_000

/** Header bell: unread count, the latest few notifications and a link to the full list. */
export function NotificationBell({ onNavigate }: { onNavigate?: (to: string) => void }) {
  const [unread, setUnread] = useState(0)
  const [items, setItems] = useState<InboxItem[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const refreshCount = useCallback(async () => {
    try { setUnread(await notificationService.unreadCount()) } catch { /* the bell stays quiet on errors */ }
  }, [])
  const loadLatest = useCallback(async () => {
    setLoading(true)
    try {
      const page = await notificationService.inbox({ size: 8 })
      setItems(page.items)
      setUnread(page.unread)
    } catch { setItems([]) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    void refreshCount()
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refreshCount() }, POLL_MS)
    const changed = () => { void refreshCount(); if (open) void loadLatest() }
    window.addEventListener(NOTIFICATIONS_CHANGED, changed)
    return () => { window.clearInterval(timer); window.removeEventListener(NOTIFICATIONS_CHANGED, changed) }
  }, [open, refreshCount, loadLatest])

  const toggle = (next: boolean) => {
    setOpen(next)
    if (next) void loadLatest()
  }
  const openItem = async (item: InboxItem) => {
    setOpen(false)
    if (!item.read_at) {
      try { await notificationService.markRead(item.id); announceNotificationsChanged() } catch { /* still navigate */ }
    }
    if (item.link) onNavigate?.(item.link)
  }
  const readAll = async () => {
    try { await notificationService.readAll(); announceNotificationsChanged(); await loadLatest() } catch { /* ignore */ }
  }

  const panel = <div className={styles.panel}>
    <div className={styles.head}>
      <strong>Thông báo</strong>
      <Button type="link" size="small" disabled={!unread} onClick={() => void readAll()}>Đánh dấu đã đọc tất cả</Button>
    </div>
    <div className={styles.list}>
      {loading && !items.length ? <div className={styles.center}><Spin /></div>
        : !items.length ? <Empty description="Chưa có thông báo" />
          : items.map(item => <Button type="text" key={item.id} className={`${styles.item} ${item.read_at ? '' : styles.unread}`} onClick={() => void openItem(item)}>
            <span className={styles.title}>
              {item.priority !== 'NORMAL' && <Tag color={priorityOf(item.priority).color}>{priorityOf(item.priority).label}</Tag>}
              {item.title}
            </span>
            <span className={styles.body}>{item.body}</span>
            <span className={styles.time}>{dayjs(item.created_at).format('DD/MM/YYYY HH:mm')}</span>
          </Button>)}
    </div>
    <div className={styles.foot}>
      <Button type="link" block onClick={() => { setOpen(false); onNavigate?.('/notifications') }}>Xem tất cả thông báo</Button>
    </div>
  </div>

  return <Dropdown open={open} onOpenChange={toggle} trigger={['click']} placement="bottomRight" popupRender={() => panel}>
    <span>
      <Tooltip title="Thông báo">
        <Badge count={unread} overflowCount={99} offset={[-2, 4]} size="small">
          <Button type="text" shape="circle" aria-label={`Thông báo, ${unread} chưa đọc`}
            icon={<BellOutlined style={{ fontSize: 18, color: '#475569' }} />} />
        </Badge>
      </Tooltip>
    </span>
  </Dropdown>
}
