import { useEffect, useState, type ReactNode } from 'react'
import { workflowService } from '@/services/api/workflowService'
import { parseStepConfig } from './stepConfigParse'
import { variablesOf, type StepVariable } from './stepVariables'
import { VariableList } from './VariableList'

/** Fields the proposal reader already shows itself (title, content, explanation...), so they are not listed again as variables. */
const READER_TAGS = ['title', 'title_en', 'content', 'rows', 'supervisor', 'student2']

/**
 * What a reviewer sees next to the proposal, as the process settings decide: the students' explanation of changes (hidden when the
 * explanation field is set not to show to reviewers) and the other form answers whose field is shown to reviewers.
 */
export function useReviewerSide(thesis: { id: string; phaseId: string } | null | undefined, enabled: boolean): { hideExplanation: boolean; sideInfo: ReactNode } {
  const [hideExplanation, setHideExplanation] = useState(false)
  const [variables, setVariables] = useState<StepVariable[]>([])
  const id = thesis?.id
  const phaseId = thesis?.phaseId
  useEffect(() => {
    if (!enabled || !id || !phaseId) return
    let active = true
    void Promise.all([workflowService.core.roundSteps(phaseId), workflowService.theses.submissions(id)]).then(([steps, rows]) => {
      if (!active) return
      const explanation = (parseStepConfig(steps.find(step => step.step_key === 'reviseProposal')?.config)?.fields ?? []).find(field => field.tag === 'rows')
      setHideExplanation(explanation?.reviewerView === false)
      setVariables(variablesOf(rows).filter(variable => !READER_TAGS.includes(variable.tag) && variable.reviewerView !== false))
    }).catch(() => undefined)
    return () => { active = false }
  }, [enabled, id, phaseId])
  return { hideExplanation, sideInfo: variables.length > 0 ? <VariableList variables={variables} /> : undefined }
}
