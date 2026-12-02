import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { CardBody, CardFooter, CardHeader, CardRoot } from './Card'

describe('Card', () => {
  it('render đủ Header/Body/Footer bên trong CardRoot', () => {
    renderWithProviders(
      <CardRoot>
        <CardHeader>Tiêu đề</CardHeader>
        <CardBody>Nội dung</CardBody>
        <CardFooter>Chân trang</CardFooter>
      </CardRoot>,
    )
    expect(screen.getByText('Tiêu đề')).toBeInTheDocument()
    expect(screen.getByText('Nội dung')).toBeInTheDocument()
    expect(screen.getByText('Chân trang')).toBeInTheDocument()
  })

  it('interactive=true bật hoverable khi không truyền hoverable', () => {
    renderWithProviders(<CardRoot interactive data-testid="card">Nội dung</CardRoot>)
    expect(screen.getByTestId('card').className).toMatch(/hoverable/)
  })
})
