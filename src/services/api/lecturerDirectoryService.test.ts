import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { lecturerDirectoryService } from './lecturerDirectoryService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

describe('lecturerDirectoryService', () => {
  it('list gửi includeEmpty=false mặc định', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    await lecturerDirectoryService.list()
    expect(apiClient.get).toHaveBeenCalledWith('/lecturer-directory', { params: { includeEmpty: false } })
  })

  it('list gửi includeEmpty=true khi yêu cầu', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    await lecturerDirectoryService.list(true)
    expect(apiClient.get).toHaveBeenCalledWith('/lecturer-directory', { params: { includeEmpty: true } })
  })

  it('createTopic gọi POST với input', async () => {
    const input = { title: 't', description: 'd', requirements: 'r', maxStudents: 2, featured: false }
    await lecturerDirectoryService.createTopic(input)
    expect(apiClient.post).toHaveBeenCalledWith('/lecturer-directory/topics', input)
  })

  it('updateTopic gọi PUT theo id', async () => {
    const input = { title: 't', description: 'd', requirements: 'r', maxStudents: 2, featured: true }
    await lecturerDirectoryService.updateTopic('t1', input)
    expect(apiClient.put).toHaveBeenCalledWith('/lecturer-directory/topics/t1', input)
  })

  it('deleteTopic gọi DELETE theo id', async () => {
    await lecturerDirectoryService.deleteTopic('t1')
    expect(apiClient.delete).toHaveBeenCalledWith('/lecturer-directory/topics/t1')
  })

  it('saveExpertise gọi PUT danh sách tag', async () => {
    await lecturerDirectoryService.saveExpertise('l1', ['AI', 'Web'])
    expect(apiClient.put).toHaveBeenCalledWith('/lecturer-directory/l1/expertise', { tags: ['AI', 'Web'] })
  })
})
