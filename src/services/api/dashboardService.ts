import { apiClient } from './apiClient'

export type DashboardRole = 'STUDENT' | 'LECTURER' | 'FACULTY'
export type RiskLevel = 'NORMAL' | 'WARNING' | 'CRITICAL'
export type GroupStatus =
  | 'NOT_STARTED' | 'IN_PROGRESS' | 'WAITING_FOR_STUDENT' | 'WAITING_FOR_LECTURER'
  | 'AT_RISK' | 'OVERDUE' | 'COMPLETED' | 'SUSPENDED'
export type StageStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION_REQUIRED' | 'APPROVED' | 'OVERDUE' | 'COMPLETED'

export interface PersonRef { id: string; fullName: string; username: string }

export interface GroupSummary {
  id: string
  title: string
  lecturerId?: string | null
  lecturerName?: string | null
  members: PersonRef[]
  stageKey: string
  stageName: string
  stageIndex: number
  stageTotal: number
  dueAt?: string | null
  status: GroupStatus
  risk: RiskLevel
  reason?: string | null
  waitingOn?: 'STUDENT' | 'LECTURER' | 'FACULTY' | null
  progressPercent: number
  lastActivityAt?: string | null
  pendingForLecturer: number
}

export interface StageItem { key: string; name: string; sequence: number; status: StageStatus; role: string; dueAt?: string | null }
export interface DeadlineItem { id: string; title: string; dueAt: string; status: 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED' }
export interface RequiredAction {
  id: string
  type: string
  title: string
  description?: string | null
  dueAt?: string | null
  severity: RiskLevel
  actionUrl: string
}
export interface NotificationItem {
  id: string
  title: string
  preview: string
  actionUrl?: string | null
  priority: string
  unread: boolean
  createdAt?: string | null
}
export interface SubmissionItem {
  id: string
  artifact: string
  submittedAt: string
  hasAttachment: boolean
  status: 'PENDING' | 'APPROVED' | 'REVISION_REQUIRED'
  feedback?: string | null
}
export interface AttentionItem {
  id: string
  groupId: string
  kind: 'REVIEW' | 'OVERDUE' | 'AT_RISK'
  title: string
  detail: string
  severity: RiskLevel
  primaryLabel: string
  primaryUrl?: string | null
  canRemind: boolean
}
export interface RoundOption { id: string; code: string; name: string; active: boolean }
export interface StageCount { key: string; name: string; count: number }
export interface FacultyDeadline { stepKey: string; title: string; dueAt: string; submittedCount: number; requiredCount: number; lateCount: number }
export interface Bottleneck { id: string; title: string; count: number; filter: { stage?: string; risk?: string; waiting?: string } }

export interface DashboardResponse {
  role: DashboardRole
  now: string
  rounds: RoundOption[]
  roundId?: string | null
  notifications?: NotificationItem[]
  project?: GroupSummary | null
  stages?: StageItem[]
  upcomingDeadlines?: DeadlineItem[]
  requiredActions?: RequiredAction[]
  recentSubmissions?: SubmissionItem[]
  groups?: GroupSummary[]
  attentionQueue?: AttentionItem[]
  kpi?: Record<string, number>
  stageDistribution?: StageCount[]
  deadlines?: FacultyDeadline[]
  bottlenecks?: Bottleneck[]
  lecturers?: { id: string; name: string }[]
  steps?: { key: string; name: string }[]
}

export interface ReminderRequest { groupIds: string[]; target: 'STUDENT' | 'LECTURER'; subject?: string; body?: string }
export interface ReminderPreview { recipientCount: number; sample: string[]; subject: string; body: string }

const unwrap = <T,>(response: unknown) => (response as { data: T }).data

export const dashboardService = {
  /** The round the dashboard opens on for the current user (null when there is none). */
  currentRoundId: async () =>
    unwrap<{ roundId: string | null }>(await apiClient.get('/dashboard/current-round')).roundId,
  get: async (roundId?: string) =>
    unwrap<DashboardResponse>(await apiClient.get('/dashboard', { params: roundId ? { roundId } : undefined })),
  previewReminder: async (input: ReminderRequest) =>
    unwrap<ReminderPreview>(await apiClient.post('/dashboard/reminders/preview', input)),
  sendReminder: async (input: ReminderRequest) =>
    unwrap<{ sent: number; skipped: number }>(await apiClient.post('/dashboard/reminders/send', input)),
}
