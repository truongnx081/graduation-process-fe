import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { WorkflowDiagram } from './WorkflowDiagram'
import type { Props } from './WorkflowFlowChart'
import type { WorkflowStep } from '@/services/api/workflowService'

vi.mock('./BpmnFlowChart', () => ({
  BpmnFlowChart: (props: Props) => <div data-testid="bpmn-flow-chart">{props.steps.map(s => s.step_key).join(',')}</div>,
}))

describe('WorkflowDiagram', () => {
  it('render BpmnFlowChart truyền nguyên props xuống', () => {
    const steps: WorkflowStep[] = [{ step_key: 'submitProposal', label: 'Nộp đề cương', sort_order: 1, kind: 'SUBMIT', assignee_role: 'STUDENT' }]
    const props: Props = {
      steps,
      phaseOf: () => 'APPROVAL',
      phaseLabels: { APPROVAL: 'Thẩm định', EXECUTION: 'Thực hiện' },
      detailsOf: () => [],
      reviewModeOf: () => 'FEEDBACK',
    }
    renderWithProviders(<WorkflowDiagram {...props} />)
    expect(screen.getByTestId('bpmn-flow-chart')).toHaveTextContent('submitProposal')
  })
})
