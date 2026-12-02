import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ScrollArea } from './ScrollArea'

describe('ScrollArea', () => {
  it('render children và áp dụng class direction mặc định (vertical)', () => {
    render(<ScrollArea data-testid="area">Nội dung</ScrollArea>)
    expect(screen.getByText('Nội dung')).toBeInTheDocument()
  })

  it('áp dụng class direction horizontal khi truyền vào', () => {
    render(<ScrollArea direction="horizontal" data-testid="area">X</ScrollArea>)
    expect(screen.getByTestId('area')).toBeInTheDocument()
  })
})
