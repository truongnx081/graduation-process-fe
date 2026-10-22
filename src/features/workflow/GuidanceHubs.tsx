import type { User } from '@/features/auth/types'
import { TaskView, ThesisView } from './ExistingApiViews'

const PROPOSAL_REVIEW_STEPS = ['advisorSignature']
const GUIDANCE_CONFIRM_STEPS = ['confirmGuidance']

/** Lecturer menu "Thẩm định đề cương": one page, two tabs inside it (Chưa xử lý / Đã xử lý). */
export function ProposalReviewHub({ currentUser }: { currentUser: User }) {
  return <TaskView currentUser={currentUser} title="Thẩm định đề cương" stepKeys={PROPOSAL_REVIEW_STEPS} defaultGroup="" />
}

/** Lecturer menu "Xác nhận hướng dẫn": groups that registered the lecturer as supervisor and wait for a yes/no. */
export function GuidanceConfirmHub({ currentUser }: { currentUser: User }) {
  return <TaskView currentUser={currentUser} title="Xác nhận hướng dẫn" stepKeys={GUIDANCE_CONFIRM_STEPS} defaultGroup="" />
}

/** Lecturer menu "Đề tài hướng dẫn": one list of the theses whose guidance is confirmed; reports are answered from each thesis. */
export function GuidedThesesHub({ currentUser }: { currentUser: User }) {
  return <ThesisView key="guidance-post" currentUser={currentUser} title="Đề tài hướng dẫn" view="postGuidance" />
}
