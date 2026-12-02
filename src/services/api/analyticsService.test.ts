import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { analyticsService } from './analyticsService'

vi.mock('./apiClient', () => ({ apiClient: { get: vi.fn() } }))

describe('analyticsService', () => {
  it('semester chỉ gửi các field có giá trị', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { generatedAt: '', timezone: '', calculationVersion: '', roundId: null, rounds: [] } })
    await analyticsService.semester({ roundId: 'r1', lecturerId: '', stage: undefined })
    expect(apiClient.get).toHaveBeenCalledWith('/faculty/analytics/semester', { params: { roundId: 'r1' } })
  })

  it('trả về data đã unwrap', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { generatedAt: 'now', timezone: 'Asia/Ho_Chi_Minh', calculationVersion: 'v1', roundId: 'r1', rounds: [] } })
    const result = await analyticsService.semester({})
    expect(result.generatedAt).toBe('now')
  })
})
