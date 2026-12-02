import { BpmnFlowChart } from './BpmnFlowChart'
import type { Props } from './WorkflowFlowChart'

/** Process chart drawn in BPMN notation. */
export function WorkflowDiagram(props: Props) {
  return <BpmnFlowChart {...props} />
}
