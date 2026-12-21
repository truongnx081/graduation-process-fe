import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import type { WorkflowStep } from '@/services/api/workflowService'
import { clampZoom, MAX_ZOOM, MIN_ZOOM, StepDetail, WorkflowFlowChart } from './WorkflowFlowChart'

const steps: WorkflowStep[] = [
  { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', next_key: 'reviewProposal' },
  { step_key: 'reviewProposal', label: 'Khoa duyệt đề cương', sort_order: 2, kind: 'REVIEW', assignee_role: 'FACULTY_STAFF', next_key: 'midtermReport', reject_key: 'submitProposal' },
  { step_key: 'midtermReport', label: 'Báo cáo giữa kỳ', sort_order: 3, kind: 'TASK', assignee_role: 'LECTURER' },
]

const phaseOf = (step: WorkflowStep) => step.step_key === 'submitProposal' || step.step_key === 'reviewProposal' ? 'APPROVAL' as const : 'EXECUTION' as const
const phaseLabels = { APPROVAL: 'Giai đoạn chuẩn bị', EXECUTION: 'Giai đoạn thực hiện' }
const detailsOf = (step: WorkflowStep) => [{ label: 'Vai trò', value: step.assignee_role }]
const reviewModeOf = () => 'APPROVAL' as const

describe('clampZoom', () => {
  it('giới hạn trong khoảng MIN_ZOOM..MAX_ZOOM và làm tròn 2 chữ số thập phân', () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM)
    expect(clampZoom(10)).toBe(MAX_ZOOM)
    expect(clampZoom(1.004)).toBe(1)
    expect(clampZoom(1.006)).toBe(1.01)
  })
})

describe('StepDetail', () => {
  it('hiển thị tên bước và từng chi tiết', () => {
    renderWithProviders(<StepDetail step={steps[0]} details={[{ label: 'Vai trò', value: 'Sinh viên' }, { label: 'Hạn', value: '3 ngày' }]} />)
    expect(screen.getByText('Nộp đề cương')).toBeInTheDocument()
    expect(screen.getByText('Vai trò')).toBeInTheDocument()
    expect(screen.getByText('Sinh viên')).toBeInTheDocument()
    expect(screen.getByText('Hạn')).toBeInTheDocument()
    expect(screen.getByText('3 ngày')).toBeInTheDocument()
  })
})

describe('WorkflowFlowChart', () => {
  it('hiển thị chú thích, từng bước và nhãn giai đoạn', () => {
    renderWithProviders(<WorkflowFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    expect(screen.getByLabelText('Chú thích')).toBeInTheDocument()
    expect(screen.getByText(/Giai đoạn 1 · Giai đoạn chuẩn bị/)).toBeInTheDocument()
    expect(screen.getByText(/Giai đoạn 2 · Giai đoạn thực hiện/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bước 1: Nộp đề cương' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bước 2: Khoa duyệt đề cương' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bước 3: Báo cáo giữa kỳ' })).toBeInTheDocument()
  })

  it('bấm vào bước làm nó active (viền xanh)', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WorkflowFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    const button = screen.getByRole('button', { name: 'Bước 1: Nộp đề cương' })
    await user.click(button)
    expect(button.style.boxShadow).toContain('1677ff')
  })

  it('điều khiển thu phóng: phóng to, thu nhỏ và về 100%', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WorkflowFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    const group = screen.getByRole('group', { name: 'Thu phóng' })
    const { within } = await import('@testing-library/react')
    await user.click(within(group).getByRole('button', { name: 'Phóng to' }))
    expect(within(group).getByRole('button', { name: 'Về 100%' })).toHaveTextContent('110%')
    await user.click(within(group).getByRole('button', { name: 'Thu nhỏ' }))
    expect(within(group).getByRole('button', { name: 'Về 100%' })).toHaveTextContent('100%')
    await user.click(within(group).getByRole('button', { name: 'Thu nhỏ' }))
    expect(within(group).getByRole('button', { name: 'Về 100%' })).toHaveTextContent('90%')
    await user.click(within(group).getByRole('button', { name: 'Về 100%' }))
    expect(within(group).getByRole('button', { name: 'Về 100%' })).toHaveTextContent('100%')
  })

  it('reviewModeOf FEEDBACK thì không vẽ nhánh quay lại cho bước REVIEW', () => {
    renderWithProviders(<WorkflowFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={() => 'FEEDBACK'} />)
    expect(screen.getByRole('button', { name: 'Bước 2: Khoa duyệt đề cương' })).toBeInTheDocument()
  })

  it('không tìm thấy reject_key (not found) thì không vẽ nhánh quay lại', () => {
    const stepsWithBadReject: WorkflowStep[] = [{ ...steps[1], reject_key: 'unknown-key' }]
    renderWithProviders(<WorkflowFlowChart steps={stepsWithBadReject} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    expect(screen.getByRole('button', { name: 'Bước 1: Khoa duyệt đề cương' })).toBeInTheDocument()
  })

  it('bước không có next_key (nhảy tới "end") vẫn vẽ được', () => {
    const lastStep: WorkflowStep = { step_key: 'finalStep', label: 'Hoàn tất', sort_order: 1, kind: 'TASK', assignee_role: 'COMMITTEE' }
    renderWithProviders(<WorkflowFlowChart steps={[lastStep]} phaseOf={() => 'EXECUTION'} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    expect(screen.getByRole('button', { name: 'Bước 1: Hoàn tất' })).toBeInTheDocument()
  })
})
