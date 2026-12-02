import { describe, expect, it } from 'vitest'
import type { Submission } from '@/services/api/workflowService'
import { variablesForTemplate, variablesOf } from './stepVariables'

function submission(overrides: Partial<Submission>): Submission {
  return {
    id: 's1', step_key: 'submit', content: '', submitted_at: '2024-01-01T00:00:00Z', submitted_by: 'u1',
    ...overrides,
  }
}

describe('variablesOf', () => {
  it('trả về mảng rỗng khi không có submission nào có form_data', () => {
    expect(variablesOf([submission({})])).toEqual([])
  })

  it('đọc biến từ form_data theo form_config, lấy nhãn field tương ứng', () => {
    const result = variablesOf([
      submission({
        form_data: JSON.stringify({ title: 'Đề tài AI' }),
        form_config: JSON.stringify({ fields: [{ label: 'Tên đề tài', type: 'text', tag: 'title' }] }),
      }),
    ])
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ tag: 'title', label: 'Tên đề tài', type: 'text', value: 'Đề tài AI' })
  })

  it('giá trị mới nhất (submitted_at lớn hơn) ghi đè giá trị cũ của cùng step+tag', () => {
    const result = variablesOf([
      submission({ submitted_at: '2024-01-01T00:00:00Z', form_data: JSON.stringify({ title: 'Cũ' }) }),
      submission({ submitted_at: '2024-02-01T00:00:00Z', form_data: JSON.stringify({ title: 'Mới' }) }),
    ])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('Mới')
  })

  it('dùng tag làm nhãn khi form_config không có field tương ứng', () => {
    const result = variablesOf([submission({ form_data: JSON.stringify({ note: 'ghi chú' }) })])
    expect(result[0].label).toBe('note')
    expect(result[0].type).toBe('text')
  })

  it('bỏ qua submission có form_data là JSON lỗi', () => {
    expect(variablesOf([submission({ form_data: '{bad' })])).toEqual([])
  })
})

describe('variablesForTemplate', () => {
  it('chuyển richtext thành Word XML đã sanitize', () => {
    const data = variablesForTemplate([
      { tag: 'content', label: 'Nội dung', type: 'richtext', stepKey: 'submit', value: '<p>Xin chào</p>', submittedAt: '2024-01-01' },
    ])
    expect(String(data.content)).toContain('Xin chào')
  })

  it('chuyển table thành mảng có số thứ tự "no"', () => {
    const data = variablesForTemplate([
      { tag: 'members', label: 'Thành viên', type: 'table', stepKey: 'submit', value: [{ name: 'A' }, { name: 'B' }], submittedAt: '2024-01-01' },
    ])
    expect(data.members).toEqual([{ no: 1, name: 'A' }, { no: 2, name: 'B' }])
  })

  it('chuyển date dạng yyyy-mm-dd thành dd/mm/yyyy', () => {
    const data = variablesForTemplate([
      { tag: 'dueDate', label: 'Hạn', type: 'date', stepKey: 'submit', value: '2024-03-05', submittedAt: '2024-01-01' },
    ])
    expect(data.dueDate).toBe('05/03/2024')
  })

  it('giữ nguyên giá trị chuỗi text và quy đổi giá trị null thành chuỗi rỗng', () => {
    const data = variablesForTemplate([
      { tag: 'title', label: 'Tên', type: 'text', stepKey: 'submit', value: 'Đề tài', submittedAt: '2024-01-01' },
      { tag: 'empty', label: 'Trống', type: 'text', stepKey: 'submit', value: null, submittedAt: '2024-01-01' },
    ])
    expect(data.title).toBe('Đề tài')
    expect(data.empty).toBe('')
  })

  it('nhóm biến theo stepKey để truy cập {step.tag}', () => {
    const data = variablesForTemplate([
      { tag: 'title', label: 'Tên', type: 'text', stepKey: 'submit', value: 'A', submittedAt: '2024-01-01' },
    ])
    expect((data.submit as Record<string, unknown>).title).toBe('A')
  })

  it('chuyển số thành chuỗi', () => {
    const data = variablesForTemplate([
      { tag: 'count', label: 'Số lượng', type: 'text', stepKey: 'submit', value: 5, submittedAt: '2024-01-01' },
    ])
    expect(data.count).toBe('5')
  })
})
