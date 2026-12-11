import type { FC } from 'react'
import { useEffect, useRef, useState } from 'react'
import { CheckCircleFilled, ClockCircleOutlined, LockOutlined } from '@ant-design/icons'
import { Tag, Tooltip } from '@/components/ui'
import { dashboardService } from '@/services/api/dashboardService'
import { workflowService, type StepWindow, type WorkflowStep } from '@/services/api/workflowService'
import type { User } from '@/features/auth/types'
import styles from './AppLayout.module.scss'

const REFRESH_MS = 60_000

/** open = its time window is running, passed = the window has closed, locked = not reached yet (or no time window). */
type StepState = 'open' | 'passed' | 'locked'

interface StepItem { key: string; label: string; index: number; state: StepState; hint: string }
interface ProcessInfo { roundId: string; steps: StepItem[]; missingSchedule: boolean }

const fmt = (value?: string) => value ? new Date(value).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : ''
const byOrder = (steps: WorkflowStep[]) => [...steps].sort((a, b) => a.sort_order - b.sort_order)

/** Same rule for every role: a step is highlighted once its time window has started; steps that have not started are locked. */
function scheduleProgress(steps: WorkflowStep[], windows: StepWindow[], now: number): StepItem[] {
  return steps.map<StepItem>((step, index) => {
    const base = { key: step.step_key, label: step.label, index: index + 1 }
    const window = windows.find(w => w.step_key === step.step_key)
    if (!window) return { ...base, state: 'locked', hint: 'Chưa đặt mốc thời gian' }
    const range = `${fmt(window.opens_at)} – ${fmt(window.closes_at)}`
    if (now < new Date(window.opens_at).getTime()) return { ...base, state: 'locked', hint: `Chưa mở: ${range}` }
    if (now > new Date(window.closes_at).getTime()) return { ...base, state: 'passed', hint: `Đã qua mốc: ${range}` }
    return { ...base, state: 'open', hint: `Đang mở: ${range}` }
  })
}

async function loadProcess(user: User, now: number): Promise<ProcessInfo | null> {
  const isStudent = user.userType === 'STUDENT' || user.role?.toUpperCase() === 'STUDENT'
  // Every role uses the round the dashboard opens on (the server decides per role), so the strip matches what they work on.
  const [rounds, serverRoundId] = await Promise.all([
    workflowService.core.rounds(),
    dashboardService.currentRoundId().catch(() => null),
  ])
  // Fallback for servers without that endpoint: a student's thesis decides the round, otherwise the first open one.
  const thesis = !serverRoundId && isStudent ? await workflowService.theses.search({ studentId: String(user.id), page: 1, size: 1 }).then(page => page.content[0]).catch(() => undefined) : undefined
  const round = rounds.find(item => item.id === serverRoundId)
    ?? (thesis && rounds.find(item => item.id === thesis.phaseId))
    ?? (user.currentRoundId ? rounds.find(item => item.id === user.currentRoundId) : undefined)
    ?? rounds.find(item => item.active)
    ?? rounds[0]
  if (!round) return null
  const [stepRows, windows] = await Promise.all([
    workflowService.core.roundSteps(round.id).catch(() => [] as WorkflowStep[]),
    workflowService.core.windows(round.id).catch(() => [] as StepWindow[]),
  ])
  return { roundId: round.id, steps: scheduleProgress(byOrder(stepRows), windows, now), missingSchedule: windows.length === 0 }
}

export interface CurrentProcessBarProps { currentUser?: User | null }

/** Header strip: every step of the round's workflow; the steps whose time window has started are highlighted, the rest are locked. */
export const CurrentProcessBar: FC<CurrentProcessBarProps> = ({ currentUser }) => {
  const [info, setInfo] = useState<ProcessInfo | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const userId = currentUser?.id
  const roundId = currentUser?.currentRoundId

  useEffect(() => {
    if (!currentUser) return
    let active = true
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      void loadProcess(currentUser, Date.now()).then(next => { if (active) setInfo(next) }).catch(() => undefined)
    }
    refresh()
    const timer = window.setInterval(refresh, REFRESH_MS)
    window.addEventListener('focus', refresh)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, roundId])

  const reached = info?.steps.filter(step => step.state !== 'locked') ?? []
  const latestKey = reached.length ? reached[reached.length - 1].key : ''
  // Bring the latest highlighted step into view whenever it changes, scrolling only the strip itself.
  useEffect(() => {
    const box = scroller.current
    const target = box?.querySelector<HTMLElement>('[data-latest="true"]')
    if (box && target) box.scrollTo({ left: Math.max(0, target.offsetLeft - (box.clientWidth - target.clientWidth) / 2), behavior: 'smooth' })
  }, [latestKey, info?.roundId])

  if (!info) return null
  const { steps, missingSchedule } = info
  const total = steps.length

  return (
    <div className={styles['process-bar']} aria-label="Các bước của quy trình">
      <div className={styles['process-steps']} ref={scroller} role="list">
        {missingSchedule && <Tag style={{ flex: '0 0 auto', marginInlineEnd: 4 }}>Chưa thiết lập mốc thời gian</Tag>}
        {steps.map(step => {
          const reachedStep = step.state !== 'locked'
          const icon = step.state === 'passed' ? <CheckCircleFilled /> : step.state === 'open' ? <ClockCircleOutlined /> : <LockOutlined />
          const chip = (
            <div role="listitem" data-latest={step.key === latestKey} aria-disabled={!reachedStep} className={`${styles['process-step']} ${styles[reachedStep ? 'process-step-current' : 'process-step-locked']}`}>
              <span className={styles['process-step-head']}>{icon} Bước {step.index}/{total}</span>
              <span className={styles['process-step-label']}>{step.label}</span>
            </div>
          )
          return <Tooltip key={step.key} title={<>{step.label}<div>{step.hint}</div></>}>{chip}</Tooltip>
        })}
      </div>
    </div>
  )
}
