import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import type { WorkflowStep } from '@/services/api/workflowService'
import { BpmnFlowChart } from './BpmnFlowChart'

const steps: WorkflowStep[] = [
  { step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT', next_key: 'reviewProposal', due_days: 7 },
  { step_key: 'reviewProposal', label: 'Khoa duyệt đề cương', sort_order: 2, kind: 'REVIEW', assignee_role: 'FACULTY_STAFF', next_key: 'midtermReport', reject_key: 'submitProposal' },
  { step_key: 'midtermReport', label: 'Báo cáo giữa kỳ', sort_order: 3, kind: 'TASK', assignee_role: 'LECTURER' },
]

const phaseOf = (step: WorkflowStep) => step.step_key === 'submitProposal' || step.step_key === 'reviewProposal' ? 'APPROVAL' as const : 'EXECUTION' as const
const phaseLabels = { APPROVAL: 'Giai đoạn chuẩn bị', EXECUTION: 'Giai đoạn thực hiện' }
const detailsOf = (step: WorkflowStep) => [{ label: 'Vai trò', value: step.assignee_role }, { label: 'Upload PDF', value: 'Có' }]
const reviewModeOf = () => 'APPROVAL' as const

describe('BpmnFlowChart', () => {
  it('hiển thị chú thích, điểm bắt đầu/kết thúc và từng bước', () => {
    renderWithProviders(<BpmnFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    expect(screen.getByLabelText('Chú thích')).toBeInTheDocument()
    expect(screen.getByText('Bắt đầu quy trình')).toBeInTheDocument()
    expect(screen.getByText('Hoàn thành quy trình')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bước 1: Nộp đề cương' })).toBeInTheDocument()
    expect(screen.getByText('Đạt')).toBeInTheDocument()
    expect(screen.getByText(/Chưa đạt → Bước 1/)).toBeInTheDocument()
  })

  it('bấm vào một bước mở panel chi tiết, chia thành "Thông tin chung" và "Biểu mẫu & tài liệu"', async () => {
    const user = userEvent.setup()
    renderWithProviders(<BpmnFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    await user.click(screen.getByRole('button', { name: 'Bước 1: Nộp đề cương' }))
    const aside = await screen.findByLabelText('Chi tiết bước 1')
    expect(within(aside).getByText('Thông tin chung')).toBeInTheDocument()
    expect(within(aside).getByText('Biểu mẫu & tài liệu')).toBeInTheDocument()
    expect(within(aside).getByText('Upload PDF')).toBeInTheDocument()
    await user.click(within(aside).getByRole('button', { name: 'Đóng chi tiết' }))
    expect(screen.queryByLabelText('Chi tiết bước 1')).not.toBeInTheDocument()
  })

  it('điều khiển thu phóng và vừa chiều rộng', async () => {
    const user = userEvent.setup()
    renderWithProviders(<BpmnFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    const group = screen.getByRole('group', { name: 'Điều khiển sơ đồ' })
    await user.click(within(group).getByRole('button', { name: 'Phóng to' }))
    expect(within(group).getByText('110%')).toBeInTheDocument()
    await user.click(within(group).getByRole('button', { name: 'Về 100%' }))
    expect(within(group).getByText('100%')).toBeInTheDocument()
    await user.click(within(group).getByRole('button', { name: 'Vừa chiều rộng' }))
  })

  it('bỏ chọn "Hiện đường lùi" vẫn hiển thị danh sách bước', async () => {
    const user = userEvent.setup()
    renderWithProviders(<BpmnFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hiện đường lùi' }))
    expect(screen.getByRole('button', { name: 'Bước 2: Khoa duyệt đề cương' })).toBeInTheDocument()
  })

  it('reviewModeOf FEEDBACK không hiển thị nhánh quyết định Đạt/Chưa đạt cho bước REVIEW', () => {
    renderWithProviders(<BpmnFlowChart steps={steps} phaseOf={phaseOf} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={() => 'FEEDBACK'} />)
    expect(screen.queryByText('Đạt')).not.toBeInTheDocument()
  })

  it('bước nhảy không phải bước kế tiếp (jump) vẫn vẽ được sơ đồ', () => {
    const jumpSteps: WorkflowStep[] = [
      { step_key: 'a', label: 'Bước A', sort_order: 1, kind: 'TASK', assignee_role: 'STUDENT', next_key: 'c' },
      { step_key: 'b', label: 'Bước B', sort_order: 2, kind: 'TASK', assignee_role: 'STUDENT' },
      { step_key: 'c', label: 'Bước C', sort_order: 3, kind: 'TASK', assignee_role: 'STUDENT' },
    ]
    renderWithProviders(<BpmnFlowChart steps={jumpSteps} phaseOf={() => 'EXECUTION'} phaseLabels={phaseLabels} detailsOf={detailsOf} reviewModeOf={reviewModeOf} />)
    expect(screen.getByRole('button', { name: 'Bước 1: Bước A' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bước 3: Bước C' })).toBeInTheDocument()
  })
})
