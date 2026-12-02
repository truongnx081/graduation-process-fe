import { apiClient } from './apiClient'

export type MetricStatus = 'GOOD' | 'WARNING' | 'CRITICAL' | 'INFO' | 'NOT_AVAILABLE'

export interface Metric {
  key: string
  name: string
  unit: 'PERCENT' | 'COUNT' | 'HOURS' | 'DAYS'
  value: number | null
  p90?: number | null
  sampleSize?: number
  numerator?: number | null
  denominator?: number | null
  target?: number | null
  status: MetricStatus
  unavailableReason?: string | null
  dataQuality?: { validRecordCount: number; excludedRecordCount: number; completenessPercent: number | null } | null
}

export interface Unavailable { available: false; unavailableReason: string }
type Row = Record<string, unknown>

export interface AttentionRow {
  id: string; title: string; members: { id: string; fullName: string }[]; lecturerId?: string | null; lecturerName?: string | null
  stageName: string; progressPercent: number; progressGap?: number | null; dueAt?: string | null; reason: string
  waitingOn?: string | null; issueAgeDays: number; risk: 'NORMAL' | 'WARNING' | 'CRITICAL'; priorityScore: number
}

export interface BacklogRow {
  groupId: string; title: string; lecturerName?: string | null; stageName: string; type: string; waitingFor: string
  openedAt: string; ageHours: number; slaState: string; slaHours: number; dueAt?: string | null; risk: string
}

export interface DeadlineRow {
  stepKey: string; title: string; role: string; dueAt: string; state: 'DUE' | 'NOT_DUE'; isSubmission: boolean
  required: number; submitted: number; onTime: number; late: number; missing: number; notSubmitted: number
  atRisk: number; excluded: number; completed: number; total: number
}

export interface SemesterAnalytics {
  generatedAt: string; timezone: string; calculationVersion: string
  roundId: string | null
  rounds: { id: string; code: string; name: string; active: boolean; groupCount: number }[]
  round?: { id: string; code: string; name: string; startsOn: string; endsOn: string }
  position?: { available: boolean; unavailableReason?: string; elapsedDays?: number; totalDays?: number; elapsedPercent?: number; academicWeek?: number; status?: string }
  scope?: { groupCount: number; totalGroupCount: number; filtered: boolean }
  metrics?: Metric[]
  progress?: {
    stages: { key: string; name: string; normal: number; warning: number; critical: number }[]
    completed: number
    milestones: { stepKey: string; title: string; dueAt: string; state: string; completed: number; required: number }[]
    actualPercent: number | null; expectedPercent: number | null; variance: number | null; expectedBasis: string
    weeklyHistory: Unavailable; stageDuration: Unavailable
  }
  deadlines?: { steps: DeadlineRow[]; onTime: number; late: number; missing: number; dueSubmissionCount: number; lateDays: Metric }
  operations?: {
    openBacklog: number; affectedGroupRate: number | null; byActor: Record<string, number>; slaBreached: number; slaNear: number
    slaCompliance: Metric; lecturerTurnaround: Metric; facultyTurnaround: Metric
    aging: { label: string; count: number }[]
    bottlenecks: { stepKey: string; name: string; affected: number; required: number; ratePercent: number; waitingStudent: number; waitingLecturer: number; waitingFaculty: number }[]
    inactiveGroups: number; inactiveDays: number; items: BacklogRow[]
    thresholds: { lecturerSlaHours: number; facultySlaHours: number }
  }
  quality?: {
    reviewedSubmissions: number; firstPass: Metric; revisionRate: Metric; medianRevisions: number | null
    revisionDistribution: { label: string; count: number }[]; rubric: Unavailable; grades: Unavailable
  }
  outcomes?: { provisional: boolean; note?: string | null; completion: Metric; defenseEligibility: Unavailable; passRate: Unavailable; withdrawn: Unavailable }
  attention?: AttentionRow[]
  comparison?: { basis: string; note: string; snapshotAvailable: boolean; rounds: { roundId: string; code: string; name: string; groupCount: number; metrics: Metric[] }[] }
  dataQuality?: { issues: { key: string; label: string; count: number; total: number }[]; source: string; scopeGroupCount: number; totalGroupCount: number }
  definitions?: { key: string; displayName: string; formula: string; exclusions: string[]; target?: number; criticalThreshold?: number; owner: string; calculationVersion: string; note?: string }[]
  lecturers?: { id: string; name: string }[]
  steps?: { key: string; name: string }[]
}

export interface AnalyticsQuery { roundId?: string; compare?: string; lecturerId?: string; stage?: string; riskLevel?: string }

export const analyticsService = {
  async semester(q: AnalyticsQuery): Promise<SemesterAnalytics> {
    const params: Row = {}
    for (const [k, v] of Object.entries(q)) if (v) params[k] = v
    return ((await apiClient.get('/faculty/analytics/semester', { params })) as unknown as { data: SemesterAnalytics }).data
  },
}
