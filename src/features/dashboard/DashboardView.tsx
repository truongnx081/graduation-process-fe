import { useCallback, useEffect, useState } from 'react'
import { Button, LoadingState, ErrorState, Select } from '@/components/ui'
import { dashboardService, type DashboardResponse } from '@/services/api/dashboardService'
import { DashboardHeader } from './DashboardParts'
import { StudentDashboard } from './StudentDashboard'
import { LecturerDashboard } from './LecturerDashboard'
import { FacultyDashboard } from './FacultyDashboard'
import { formatDateTime } from './dashboardUtils'
import styles from './Dashboard.module.scss'

const TITLES = { STUDENT: 'Tổng quan đồ án của tôi', LECTURER: 'Tổng quan hướng dẫn', FACULTY: 'Tổng quan toàn Khoa' } as const

export function DashboardView({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [roundId, setRoundId] = useState<string | undefined>()
  const [now, setNow] = useState(() => Date.now())
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)

  const load = useCallback(async (round?: string) => {
    setError(null)
    try {
      const res = await dashboardService.get(round)
      setData(res)
      setUpdatedAt(Date.now())
    } catch (e) { setError((e as { message?: string })?.message || 'Không tải được dữ liệu tổng quan') }
  }, [])

  useEffect(() => { void load(roundId) }, [load, roundId])
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])

  if (error && !data) return <ErrorState message={error} onRetry={() => void load(roundId)} />
  if (!data) return <LoadingState />

  const reload = () => void load(roundId)
  const rounds = data.rounds ?? []
  return (
    <div className={styles.page} aria-label="Trang tổng quan">
      <DashboardHeader title={TITLES[data.role]} subtitle={updatedAt ? `Cập nhật lúc ${formatDateTime(new Date(updatedAt).toISOString())}` : undefined}>
        {rounds.length > 1 ? (
          <Select value={data.roundId ?? undefined} className={styles.filterSelect} aria-label="Chọn đợt"
            onChange={v => setRoundId(v)} options={rounds.map(r => ({ value: r.id, label: r.name }))} />
        ) : null}
        <Button onClick={reload}>Làm mới</Button>
      </DashboardHeader>
      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {data.role === 'STUDENT' ? <StudentDashboard data={data} now={now} onNavigate={onNavigate} /> : null}
      {data.role === 'LECTURER' ? <LecturerDashboard data={data} now={now} onNavigate={onNavigate} onReload={reload} /> : null}
      {data.role === 'FACULTY' ? <FacultyDashboard data={data} now={now} onNavigate={onNavigate} onReload={reload} /> : null}
    </div>
  )
}
