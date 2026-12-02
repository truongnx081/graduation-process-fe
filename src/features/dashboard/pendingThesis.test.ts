import { describe, expect, it } from 'vitest'
import { queueThesisOpen, takeQueuedOptions, takeQueuedThesis } from './pendingThesis'

describe('pendingThesis', () => {
  it('queueThesisOpen lưu id và lấy lại đúng một lần (self-clearing)', () => {
    queueThesisOpen('t1')
    expect(takeQueuedThesis()).toBe('t1')
    expect(takeQueuedThesis()).toBeNull()
  })

  it('lưu kèm options và lấy lại đúng', () => {
    queueThesisOpen('t2', { tab: 'notes', audience: 'STUDENT' })
    expect(takeQueuedThesis()).toBe('t2')
    expect(takeQueuedOptions()).toEqual({ tab: 'notes', audience: 'STUDENT' })
  })

  it('xóa options cũ khi gọi lại không kèm options', () => {
    queueThesisOpen('t3', { tab: 'notes' })
    queueThesisOpen('t4')
    expect(takeQueuedOptions()).toBeNull()
  })

  it('takeQueuedOptions trả về null khi dữ liệu JSON lỗi', () => {
    sessionStorage.setItem('dashboard:open-thesis-opts', '{bad-json')
    expect(takeQueuedOptions()).toBeNull()
  })

  it('takeQueuedOptions xóa khỏi sessionStorage sau khi lấy', () => {
    queueThesisOpen('t5', { audience: 'LECTURER' })
    takeQueuedOptions()
    expect(sessionStorage.getItem('dashboard:open-thesis-opts')).toBeNull()
  })
})
