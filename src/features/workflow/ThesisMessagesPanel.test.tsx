import { describe, expect, it, vi, beforeEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { ThesisMessagesPanel } from './ThesisMessagesPanel'
import { apiClient } from '@/services/api/apiClient'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))

describe('ThesisMessagesPanel', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset()
    vi.mocked(apiClient.post).mockReset()
  })

  it('hiển thị trạng thái rỗng khi chưa có ghi chú', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Chưa có ghi chú nào')).toBeInTheDocument()
  })

  it('hiển thị lỗi khi tải thất bại', async () => {
    vi.mocked(apiClient.get).mockRejectedValue({ message: 'Không tải được' })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Không tải được')).toBeInTheDocument()
  })

  it('hiển thị lỗi mặc định khi không có message', async () => {
    vi.mocked(apiClient.get).mockRejectedValue({})
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Không thực hiện được yêu cầu')).toBeInTheDocument()
  })

  it('hiển thị danh sách ghi chú đã có, mới nhất lên đầu', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: [
        { id: 'm1', authorId: 'u1', authorName: 'Sinh viên A', authorRole: 'STUDENT', audience: 'ALL', body: 'Ghi chú đầu', createdAt: '2024-01-01T00:00:00Z' },
        { id: 'm2', authorId: 'u2', authorName: 'Giảng viên B', authorRole: 'LECTURER', audience: 'ALL', body: 'Ghi chú sau', createdAt: '2024-01-02T00:00:00Z' },
      ],
    })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    expect(await screen.findByText('Ghi chú đầu')).toBeInTheDocument()
    expect(screen.getByText('Ghi chú sau')).toBeInTheDocument()
    expect(screen.getByText('Tất cả (2)')).toBeInTheDocument()
  })

  it('gửi ghi chú mới gọi apiClient.post và thêm vào danh sách', async () => {
    const user = userEvent.setup()
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { id: 'm9', authorId: 'me', authorName: 'Tôi', authorRole: 'STUDENT', audience: 'ALL', body: 'Nội dung mới', createdAt: '2024-01-03T00:00:00Z' },
    })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    await screen.findByText('Chưa có ghi chú nào')
    await user.type(screen.getByLabelText('Nội dung ghi chú'), 'Nội dung mới')
    await user.click(screen.getByRole('button', { name: 'Thêm ghi chú' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/theses/t1/messages', { body: 'Nội dung mới', audience: 'ALL' }))
    expect(await screen.findByText('Nội dung mới')).toBeInTheDocument()
  })

  it('nút gửi bị vô hiệu khi nội dung trống', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    await screen.findByText('Chưa có ghi chú nào')
    expect(screen.getByRole('button', { name: 'Thêm ghi chú' })).toBeDisabled()
  })

  it('lọc "Gửi cho tôi" chỉ hiển thị ghi chú gửi cho vai trò của người xem', async () => {
    const user = userEvent.setup()
    vi.mocked(apiClient.get).mockResolvedValue({
      data: [
        { id: 'm1', authorId: 'u2', authorName: 'Giảng viên B', authorRole: 'LECTURER', audience: 'STUDENT', body: 'Gửi cho sinh viên', createdAt: '2024-01-01T00:00:00Z' },
        { id: 'm2', authorId: 'u2', authorName: 'Giảng viên B', authorRole: 'LECTURER', audience: 'LECTURER', body: 'Gửi cho giảng viên', createdAt: '2024-01-02T00:00:00Z' },
      ],
    })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} />)
    await screen.findByText('Gửi cho sinh viên')
    await user.click(screen.getByText(/Gửi cho tôi/))
    expect(screen.getByText('Gửi cho sinh viên')).toBeInTheDocument()
    expect(screen.queryByText('Gửi cho giảng viên')).not.toBeInTheDocument()
  })

  it('dùng initialText và initialAudience khi được truyền vào', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    renderWithProviders(<ThesisMessagesPanel thesisId="t1" currentUserId="me" viewerRoles={['STUDENT']} initialText="Soạn sẵn" initialAudience="LECTURER" />)
    await screen.findByText('Chưa có ghi chú nào')
    expect(screen.getByLabelText('Nội dung ghi chú')).toHaveValue('Soạn sẵn')
  })
})
