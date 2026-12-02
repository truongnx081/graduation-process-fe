import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Spinner } from './Spinner'

describe('Spinner', () => {
  it('hiển thị role status với nhãn Đang tải', () => {
    render(<Spinner />)
    expect(screen.getByRole('status', { name: 'Đang tải...' })).toBeInTheDocument()
  })

  it('áp dụng class theo size truyền vào', () => {
    render(<Spinner size="lg" data-testid="spinner" />)
    expect(screen.getByTestId('spinner').className).toContain('w-6')
  })
})
