import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { VariableList, VariableValue } from './VariableList'
import type { StepVariable } from './stepVariables'

/** Text content ignoring injected <style> tags (css-in-js), which plain textContent would otherwise include. */
function visibleText(container: HTMLElement): string {
  const clone = container.cloneNode(true) as HTMLElement
  clone.querySelectorAll('style').forEach(node => node.remove())
  return clone.textContent ?? ''
}

function variable(overrides: Partial<StepVariable>): StepVariable {
  return { tag: 'title', label: 'Tên đề tài', type: 'text', stepKey: 'submit', stepName: 'Nộp đề cương', value: 'Giá trị', submittedAt: '2024-01-01', ...overrides }
}

describe('VariableValue', () => {
  it('hiển thị richtext bằng RichTextView', () => {
    renderWithProviders(<VariableValue variable={{ type: 'richtext', value: '<p>Nội dung <strong>đậm</strong></p>' }} />)
    expect(screen.getByText('đậm')).toBeInTheDocument()
  })

  it('hiển thị bảng khi type là table và value là mảng', () => {
    renderWithProviders(<VariableValue variable={{ type: 'table', value: [{ name: 'An' }, { name: 'Bình' }] }} />)
    expect(screen.getByText('An')).toBeInTheDocument()
    expect(screen.getByText('Bình')).toBeInTheDocument()
    expect(screen.getByText('name')).toBeInTheDocument()
  })

  it('hiển thị bảng dùng columns khi được cung cấp', () => {
    renderWithProviders(<VariableValue variable={{ type: 'table', value: [{ name: 'An' }], columns: [{ label: 'Họ tên', tag: 'name' }] }} />)
    expect(screen.getByText('Họ tên')).toBeInTheDocument()
  })

  it('hiển thị ngày dạng yyyy-mm-dd thành dd/mm/yyyy', () => {
    renderWithProviders(<VariableValue variable={{ type: 'date', value: '2024-03-05' }} />)
    expect(screen.getByText('05/03/2024')).toBeInTheDocument()
  })

  it('giữ nguyên chuỗi ngày không đúng định dạng', () => {
    renderWithProviders(<VariableValue variable={{ type: 'date', value: 'không hợp lệ' }} />)
    expect(screen.getByText('không hợp lệ')).toBeInTheDocument()
  })

  it('hiển thị text mặc định khi type không khớp các nhánh trên', () => {
    renderWithProviders(<VariableValue variable={{ type: 'text', value: 'Xin chào' }} />)
    expect(screen.getByText('Xin chào')).toBeInTheDocument()
  })

  it('chuyển value null/undefined thành chuỗi rỗng ở nhánh mặc định', () => {
    const { container } = renderWithProviders(<VariableValue variable={{ type: 'text', value: null }} />)
    expect(visibleText(container)).toBe('')
  })
})

describe('VariableList', () => {
  it('hiển thị nhãn, tên bước và giá trị của từng biến', () => {
    renderWithProviders(<VariableList variables={[
      variable({ tag: 'title', label: 'Tên đề tài', value: 'AI Chatbot' }),
      variable({ tag: 'note', label: 'Ghi chú', stepName: '', stepKey: 'submit', value: 'Ghi chú gì đó' }),
    ]} />)
    expect(screen.getByText(/Tên đề tài · Nộp đề cương/)).toBeInTheDocument()
    expect(screen.getByText('AI Chatbot')).toBeInTheDocument()
    // when stepName is empty, falls back to stepKey
    expect(screen.getByText(/Ghi chú · submit/)).toBeInTheDocument()
  })

  it('hiển thị danh sách rỗng khi không có biến nào', () => {
    const { container } = renderWithProviders(<VariableList variables={[]} />)
    expect(visibleText(container)).toBe('')
  })
})
