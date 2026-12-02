import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { announceNotificationsChanged, NOTIFICATIONS_CHANGED, notificationService, priorityOf } from './notificationService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() },
}))

describe('notificationService', () => {
  it('inbox gọi GET /notifications với params', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { items: [], total: 0, unread: 0 } })
    await notificationService.inbox({ unreadOnly: true, page: 1 })
    expect(apiClient.get).toHaveBeenCalledWith('/notifications', { params: { unreadOnly: true, page: 1 } })
  })

  it('unreadCount trả về số lượng chưa đọc', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: 5 })
    const count = await notificationService.unreadCount()
    expect(count).toBe(5)
  })

  it('markRead gọi PUT theo id', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({})
    await notificationService.markRead('n1')
    expect(apiClient.put).toHaveBeenCalledWith('/notifications/n1/read')
  })

  it('readAll gọi PUT đánh dấu tất cả đã đọc', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({})
    await notificationService.readAll()
    expect(apiClient.put).toHaveBeenCalledWith('/notifications/read-all')
  })

  describe('admin', () => {
    it('templates trả về danh sách mẫu', async () => {
      vi.mocked(apiClient.get).mockResolvedValue({ data: [{ code: 'X' }] })
      const result = await notificationService.admin.templates()
      expect(result).toEqual([{ code: 'X' }])
    })

    it('saveTemplate gọi PUT với payload', async () => {
      vi.mocked(apiClient.put).mockResolvedValue({})
      await notificationService.admin.saveTemplate('X', { subject: 's', body: 'b', priority: 'HIGH' })
      expect(apiClient.put).toHaveBeenCalledWith('/notifications/admin/templates/X', { subject: 's', body: 'b', priority: 'HIGH' })
    })

    it('retry gọi POST theo id delivery', async () => {
      vi.mocked(apiClient.post).mockResolvedValue({})
      await notificationService.admin.retry('d1')
      expect(apiClient.post).toHaveBeenCalledWith('/notifications/admin/deliveries/d1/retry')
    })
  })

  describe('priorityOf', () => {
    it('trả về option tương ứng', () => {
      expect(priorityOf('HIGH')?.label).toBe('Quan trọng')
    })

    it('mặc định NORMAL khi giá trị không hợp lệ hoặc rỗng', () => {
      expect(priorityOf(undefined)?.value).toBe('NORMAL')
      expect(priorityOf('UNKNOWN')?.value).toBe('NORMAL')
    })
  })

  it('announceNotificationsChanged phát sự kiện NOTIFICATIONS_CHANGED', () => {
    const handler = vi.fn()
    window.addEventListener(NOTIFICATIONS_CHANGED, handler)
    announceNotificationsChanged()
    expect(handler).toHaveBeenCalledTimes(1)
    window.removeEventListener(NOTIFICATIONS_CHANGED, handler)
  })
})
