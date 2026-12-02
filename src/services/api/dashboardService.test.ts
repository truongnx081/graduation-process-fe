import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { dashboardService } from './dashboardService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}))

describe('dashboardService', () => {
  it('get gửi roundId khi được cung cấp', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { role: 'STUDENT', now: '', rounds: [] } })
    const result = await dashboardService.get('round-1')
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard', { params: { roundId: 'round-1' } })
    expect(result.role).toBe('STUDENT')
  })

  it('get không gửi params khi không có roundId', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { role: 'STUDENT', now: '', rounds: [] } })
    await dashboardService.get()
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard', { params: undefined })
  })

  it('previewReminder gọi POST và trả về dữ liệu preview', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { recipientCount: 2, sample: ['a'], subject: 's', body: 'b' } })
    const result = await dashboardService.previewReminder({ groupIds: ['g1'], target: 'STUDENT' })
    expect(apiClient.post).toHaveBeenCalledWith('/dashboard/reminders/preview', { groupIds: ['g1'], target: 'STUDENT' })
    expect(result.recipientCount).toBe(2)
  })

  it('sendReminder gọi POST và trả về số liệu gửi', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { sent: 3, skipped: 1 } })
    const result = await dashboardService.sendReminder({ groupIds: ['g1'], target: 'LECTURER' })
    expect(result).toEqual({ sent: 3, skipped: 1 })
  })
})
