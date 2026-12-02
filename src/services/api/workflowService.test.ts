import { describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { workflowService } from './workflowService'

vi.mock('./apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

describe('workflowService.core', () => {
  it('years/semesters/rounds gọi đúng GET endpoint', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    await workflowService.core.years()
    expect(apiClient.get).toHaveBeenCalledWith('/core/years')
    await workflowService.core.semesters()
    expect(apiClient.get).toHaveBeenCalledWith('/core/semesters')
    await workflowService.core.rounds()
    expect(apiClient.get).toHaveBeenCalledWith('/core/rounds')
  })

  it('addYear/updateYear gửi payload đúng định dạng', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({})
    vi.mocked(apiClient.put).mockResolvedValue({})
    await workflowService.core.addYear('2024-2025', 2024, '2024-09-01', '2025-08-31')
    expect(apiClient.post).toHaveBeenCalledWith('/core/years', { code: '2024-2025', startYear: 2024, startsOn: '2024-09-01', endsOn: '2025-08-31' })
    await workflowService.core.updateYear('y1', '2024-2025', 2024, '2024-09-01', '2025-08-31')
    expect(apiClient.put).toHaveBeenCalledWith('/core/years/y1', { code: '2024-2025', startYear: 2024, startsOn: '2024-09-01', endsOn: '2025-08-31' })
  })

  it('saveSteps ánh xạ WorkflowStep sang payload snake->camel', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({})
    await workflowService.core.saveSteps('tpl1', [
      { step_key: 'submit', label: 'Nộp', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', due_days: 5 },
    ])
    expect(apiClient.put).toHaveBeenCalledWith('/core/templates/tpl1/steps', [
      { key: 'submit', label: 'Nộp', kind: 'SUBMIT', role: 'STUDENT', dueDays: 5, emailEnabled: true, nextKey: null, rejectKey: null, moduleType: null, phase: null },
    ])
  })

  it('publish trả về id phiên bản publish', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: 'process-def-1' })
    const result = await workflowService.core.publish('tpl1')
    expect(result).toBe('process-def-1')
  })

  it('saveReminder mã hóa stepKey trong URL', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({})
    await workflowService.core.saveReminder('round1', 'step a/b', { beforeOpenHours: 1, beforeCloseHours: 2, afterCloseHours: 3 })
    expect(apiClient.put).toHaveBeenCalledWith('/core/rounds/round1/reminders/step%20a%2Fb', { beforeOpenHours: 1, beforeCloseHours: 2, afterCloseHours: 3 })
  })
})

describe('workflowService.theses - luồng duyệt hồ sơ', () => {
  it('submitProposal gửi nội dung đề cương (SV nộp)', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 't1', currentStatus: 'SUBMITTED' } })
    const result = await workflowService.theses.submitProposal('t1', 'Nội dung đề cương')
    expect(apiClient.post).toHaveBeenCalledWith('/theses/t1/proposal', { content: 'Nội dung đề cương' })
    expect(result.currentStatus).toBe('SUBMITTED')
  })

  it('tasks.complete với approved=true dùng để Khoa/GV duyệt', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 't1', currentStatus: 'APPROVED' } })
    const result = await workflowService.tasks.complete('task1', { approved: true, comment: 'Đạt yêu cầu' })
    expect(apiClient.post).toHaveBeenCalledWith('/tasks/task1/complete', { variables: { approved: true, comment: 'Đạt yêu cầu' } })
    expect(result.currentStatus).toBe('APPROVED')
  })

  it('tasks.complete với approved=false kèm comment dùng để từ chối', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 't1', currentStatus: 'REJECTED' } })
    const result = await workflowService.tasks.complete('task1', { approved: false, comment: 'Thiếu chữ ký' })
    expect(apiClient.post).toHaveBeenCalledWith('/tasks/task1/complete', { variables: { approved: false, comment: 'Thiếu chữ ký' } })
    expect(result.currentStatus).toBe('REJECTED')
  })

  it('tasks.claim gửi userId qua query param', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'task1' } })
    await workflowService.tasks.claim('task1', 'u1')
    expect(apiClient.post).toHaveBeenCalledWith('/tasks/task1/claim', null, { params: { userId: 'u1' } })
  })

  it('signProposal gửi chữ ký của GV', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: [{ userId: 'gv1', fullName: 'GV 1', signed: true }] })
    const result = await workflowService.theses.signProposal('t1', 'data:image/png;base64,xxx')
    expect(apiClient.post).toHaveBeenCalledWith('/theses/t1/proposal-signature', { signature: 'data:image/png;base64,xxx' })
    expect(result[0].signed).toBe(true)
  })

  it('uploadAttachment gửi multipart/form-data với file', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { url: '/files/a.pdf', fileName: 'a.pdf' } })
    const file = new File(['abc'], 'a.pdf', { type: 'application/pdf' })
    const result = await workflowService.theses.uploadAttachment('t1', file)
    expect(apiClient.post).toHaveBeenCalledWith('/theses/t1/attachments', expect.any(FormData), { headers: { 'Content-Type': 'multipart/form-data' } })
    expect(result.fileName).toBe('a.pdf')
  })

  it('reviews nối danh sách stepKeys bằng dấu phẩy', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] })
    await workflowService.theses.reviews(['reviewProposal', 'facultyFinalApproval'])
    expect(apiClient.get).toHaveBeenCalledWith('/theses/reviews', { params: { stepKeys: 'reviewProposal,facultyFinalApproval' } })
  })

  it('search trả về trang kết quả hồ sơ theo bộ lọc', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { content: [{ id: 't1' }], page: 1, size: 10, totalElements: 1, totalPages: 1 } })
    const result = await workflowService.theses.search({ keyword: 'AI', page: 1 })
    expect(apiClient.get).toHaveBeenCalledWith('/theses', { params: { keyword: 'AI', page: 1 } })
    expect(result.content).toHaveLength(1)
  })

  it('remove gọi DELETE theo id', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({})
    await workflowService.theses.remove('t1')
    expect(apiClient.delete).toHaveBeenCalledWith('/theses/t1')
  })
})

describe('workflowService.documents', () => {
  it('create gửi multipart kèm file tùy chọn', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { code: 'c1', hasFile: true } })
    const file = new File(['abc'], 'tpl.docx')
    await workflowService.documents.create('c1', 'Mẫu 1', file)
    expect(apiClient.post).toHaveBeenCalledWith('/document-templates', expect.any(FormData), { headers: { 'Content-Type': 'multipart/form-data' } })
  })

  it('create không có file vẫn gửi được form', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { code: 'c1', hasFile: false } })
    await workflowService.documents.create('c1', 'Mẫu 1')
    expect(apiClient.post).toHaveBeenCalled()
  })

  it('remove gọi DELETE theo code', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({})
    await workflowService.documents.remove('c1')
    expect(apiClient.delete).toHaveBeenCalledWith('/document-templates/c1')
  })
})

describe('workflowService.departments', () => {
  it('search/get/create/update/remove hoạt động với payload đúng', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 } })
    await workflowService.departments.search({ keyword: 'CNTT' })
    expect(apiClient.get).toHaveBeenCalledWith('/departments', { params: { keyword: 'CNTT' } })

    vi.mocked(apiClient.get).mockResolvedValue({ data: { id: 'd1', deptCode: 'CNTT', deptName: 'Công nghệ thông tin' } })
    const dep = await workflowService.departments.get('d1')
    expect(dep.deptCode).toBe('CNTT')

    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'd2' } })
    await workflowService.departments.create({ deptCode: 'KT', deptName: 'Kinh tế' })
    expect(apiClient.post).toHaveBeenCalledWith('/departments', { deptCode: 'KT', deptName: 'Kinh tế' })

    vi.mocked(apiClient.put).mockResolvedValue({ data: { id: 'd2' } })
    await workflowService.departments.update('d2', { deptName: 'Kinh tế mới' })
    expect(apiClient.put).toHaveBeenCalledWith('/departments/d2', { deptName: 'Kinh tế mới' })

    vi.mocked(apiClient.delete).mockResolvedValue({})
    await workflowService.departments.remove('d2')
    expect(apiClient.delete).toHaveBeenCalledWith('/departments/d2')
  })
})

describe('workflowService.auditLogs', () => {
  it('search gọi GET với bộ lọc', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 } })
    await workflowService.auditLogs.search({ actionName: 'APPROVE' })
    expect(apiClient.get).toHaveBeenCalledWith('/audit-logs', { params: { actionName: 'APPROVE' } })
  })
})
