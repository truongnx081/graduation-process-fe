import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { BaseService } from './baseService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

interface Thing { id: string; name: string }

describe('BaseService', () => {
  const service = new BaseService<Thing>('/things')

  it('getPaginated gọi GET với params phân trang', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { content: [] } })
    await service.getPaginated({ page: 1, size: 10 })
    expect(apiClient.get).toHaveBeenCalledWith('/things', { params: { page: 1, size: 10 } })
  })

  it('getAll gọi GET không phân trang', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    await service.getAll({ q: 'abc' })
    expect(apiClient.get).toHaveBeenCalledWith('/things', { params: { q: 'abc' } })
  })

  it('getById gọi GET theo id', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { id: '1', name: 'A' } })
    await service.getById('1')
    expect(apiClient.get).toHaveBeenCalledWith('/things/1')
  })

  it('create gọi POST với dữ liệu', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: '1', name: 'A' } })
    await service.create({ name: 'A' })
    expect(apiClient.post).toHaveBeenCalledWith('/things', { name: 'A' })
  })

  it('update gọi PUT theo id', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({ data: { id: '1', name: 'B' } })
    await service.update('1', { name: 'B' })
    expect(apiClient.put).toHaveBeenCalledWith('/things/1', { name: 'B' })
  })

  it('patch gọi PATCH theo id', async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({ data: { id: '1', name: 'C' } })
    await service.patch('1', { name: 'C' })
    expect(apiClient.patch).toHaveBeenCalledWith('/things/1', { name: 'C' })
  })

  it('delete gọi DELETE theo id', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined })
    await service.delete('1')
    expect(apiClient.delete).toHaveBeenCalledWith('/things/1')
  })
})
