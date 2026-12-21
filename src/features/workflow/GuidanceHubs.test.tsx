import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import type { User } from '@/features/auth/types'
import { GuidanceConfirmHub, GuidedThesesHub, ProposalReviewHub } from './GuidanceHubs'

vi.mock('./ExistingApiViews', () => ({
  TaskView: ({ title, stepKeys, defaultGroup }: { title: string; stepKeys: string[]; defaultGroup: string }) =>
    <div data-testid="task-view">{title}|{stepKeys.join(',')}|{defaultGroup}</div>,
  ThesisView: ({ title, view }: { title: string; view: string }) => <div data-testid="thesis-view">{title}|{view}</div>,
}))

const currentUser = { id: 'u1', username: 'gv001' } as User

describe('GuidanceHubs', () => {
  it('ProposalReviewHub hiển thị TaskView với tiêu đề và stepKeys thẩm định đề cương', () => {
    renderWithProviders(<ProposalReviewHub currentUser={currentUser} />)
    expect(screen.getByTestId('task-view')).toHaveTextContent('Thẩm định đề cương|advisorSignature|')
  })

  it('GuidanceConfirmHub hiển thị TaskView với tiêu đề và stepKeys xác nhận hướng dẫn', () => {
    renderWithProviders(<GuidanceConfirmHub currentUser={currentUser} />)
    expect(screen.getByTestId('task-view')).toHaveTextContent('Xác nhận hướng dẫn|confirmGuidance|')
  })

  it('GuidedThesesHub hiển thị ThesisView với view postGuidance', () => {
    renderWithProviders(<GuidedThesesHub currentUser={currentUser} />)
    expect(screen.getByTestId('thesis-view')).toHaveTextContent('Đề tài hướng dẫn|postGuidance')
  })
})
