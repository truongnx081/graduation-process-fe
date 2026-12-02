import { useMemo, useState } from 'react'
import { Button, Input, Pagination, Select } from '@/components/ui'
import type { DashboardResponse, GroupSummary } from '@/services/api/dashboardService'
import { GroupsTable } from './GroupsTable'
import { EmptyNote, StatCard, Widget, pressKey } from './DashboardParts'
import { ReminderDialog, type ReminderTarget } from './ReminderDialog'
import { useUrlFilters } from './useUrlFilters'
import { queueThesisOpen } from './pendingThesis'
import { RISK_ORDER, formatDateTime, normalizeText, parseDate } from './dashboardUtils'
import styles from './Dashboard.module.scss'

const KEYS = ['lecturer', 'stage', 'risk', 'waiting', 'q', 'kpi'] as const
const PAGE_SIZE = 10

const kpiMatchers: Record<string, (g: GroupSummary) => boolean> = {
  onTrack: g => g.status !== 'COMPLETED' && g.risk === 'NORMAL',
  atRisk: g => g.risk === 'WARNING',
  overdue: g => g.status === 'OVERDUE',
  waitingLecturer: g => g.status !== 'COMPLETED' && g.waitingOn === 'LECTURER',
  completed: g => g.status === 'COMPLETED',
}

const time = (v?: string | null) => parseDate(v)?.getTime() ?? Number.MAX_SAFE_INTEGER

export function FacultyDashboard({ data, now, onNavigate, onReload }: { data: DashboardResponse; now: number; onNavigate: (path: string) => void; onReload: () => void }) {
  const groups = useMemo(() => data.groups ?? [], [data.groups])
  const kpi = data.kpi ?? {}
  const [f, setF] = useUrlFilters(KEYS)
  const [page, setPage] = useState(1)
  const [reminder, setReminder] = useState<ReminderTarget | null>(null)

  const visible = useMemo(() => {
    const q = normalizeText(f.q.trim())
    const rows = groups.filter(g =>
      (!f.kpi || !kpiMatchers[f.kpi] || kpiMatchers[f.kpi](g))
      && (!f.lecturer || (f.lecturer === 'none' ? !g.lecturerId : g.lecturerId === f.lecturer))
      && (!f.stage || g.stageKey === f.stage)
      && (!f.risk || g.risk === f.risk)
      && (!f.waiting || g.waitingOn === f.waiting)
      && (!q || normalizeText(`${g.title} ${g.lecturerName ?? ''} ${g.members.map(m => `${m.fullName} ${m.username}`).join(' ')}`).includes(q)))
    return [...rows].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || time(a.dueAt) - time(b.dueAt))
  }, [groups, f])

  const hasFilter = KEYS.some(k => f[k])
  const apply = (patch: Partial<Record<(typeof KEYS)[number], string>>) => { setF(patch); setPage(1) }
  const pageRows = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const stageMax = Math.max(1, ...(data.stageDistribution ?? []).map(s => s.count))
  const lateGroups = groups.filter(g => g.status === 'OVERDUE')

  const remind = (g: GroupSummary, target: 'STUDENT' | 'LECTURER') => {
    const lecturer = target === 'LECTURER'
    queueThesisOpen(g.id, { tab: 'notes', audience: target, draft: `${lecturer ? 'Nhắc giảng viên xử lý' : 'Nhắc nhóm hoàn thành'} bước "${g.stageName}"${g.dueAt ? ` (hạn ${formatDateTime(g.dueAt)})` : ''}.` })
    onNavigate('/progress/list')
  }

  return (
    <>
      <div className={styles.kpis}>
        <StatCard label="Tổng số nhóm" value={kpi.total ?? 0} tone="info" active={!f.kpi} onClick={() => apply({ kpi: '' })} />
        <StatCard label="Đúng tiến độ" value={kpi.onTrack ?? 0} tone="normal" active={f.kpi === 'onTrack'} onClick={() => apply({ kpi: 'onTrack' })} />
        <StatCard label="Có nguy cơ" value={kpi.atRisk ?? 0} tone="warning" active={f.kpi === 'atRisk'} onClick={() => apply({ kpi: 'atRisk' })} />
        <StatCard label="Trễ hạn" value={kpi.overdue ?? 0} tone="critical" active={f.kpi === 'overdue'} onClick={() => apply({ kpi: 'overdue' })} />
        <StatCard label="Chờ giảng viên" value={kpi.waitingLecturer ?? 0} tone="warning" active={f.kpi === 'waitingLecturer'} onClick={() => apply({ kpi: 'waitingLecturer' })} />
        <StatCard label="Hoàn thành" value={kpi.completed ?? 0} tone="normal" active={f.kpi === 'completed'} onClick={() => apply({ kpi: 'completed' })} />
      </div>

      <div className={styles.grid}>
        <Widget title="Phân bố theo giai đoạn" className={styles.span6}>
          {(data.stageDistribution ?? []).length === 0 ? <EmptyNote>Chưa có dữ liệu.</EmptyNote> : (
            <ul className={styles.list}>
              {(data.stageDistribution ?? []).map(s => (
                <li key={s.key}>
                  <div role="button" tabIndex={0} className={styles.barRow} aria-pressed={f.stage === s.key}
                    onKeyDown={pressKey(() => apply({ stage: f.stage === s.key ? '' : s.key }))}
                    onClick={() => apply({ stage: f.stage === s.key ? '' : s.key })}>
                    <span>{s.name}</span>
                    <span className={styles.barTrack}><span className={styles.barFill} style={{ width: `${(s.count / stageMax) * 100}%` }} /></span>
                    <strong>{s.count}</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        <Widget title="Điểm nghẽn" className={styles.span6}>
          {(data.bottlenecks ?? []).length === 0 ? <EmptyNote>Không có điểm nghẽn.</EmptyNote> : (
            <ul className={styles.list}>
              {(data.bottlenecks ?? []).map(b => (
                <li key={b.id} className={styles.listItem}>
                  <div className={styles.itemMain}><strong>{b.title}</strong></div>
                  <div className={styles.itemSide}>
                    <span className={`${styles.badge} ${styles.risk_WARNING}`}>{b.count} nhóm</span>
                    <Button size="small" onClick={() => apply({ stage: b.filter.stage ?? '', risk: b.filter.risk ?? '', waiting: b.filter.waiting ?? '', kpi: '' })}>Lọc</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        <Widget title="Hạn nộp theo giai đoạn" className={styles.span12}>
          {(data.deadlines ?? []).length === 0 ? <EmptyNote>Chưa có hạn nộp.</EmptyNote> : (
            <ul className={styles.list}>
              {(data.deadlines ?? []).map(d => (
                <li key={d.stepKey} className={styles.listItem}>
                  <div className={styles.itemMain}>
                    <strong>{d.title}</strong>
                    <span>Hạn: {formatDateTime(d.dueAt)}</span>
                  </div>
                  <div className={styles.itemSide}>
                    <span>{d.submittedCount}/{d.requiredCount} đã nộp</span>
                    {d.lateCount > 0 ? <span className={`${styles.badge} ${styles.risk_CRITICAL}`}>{d.lateCount} trễ</span> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>
      </div>

      <Widget title="Danh sách nhóm"
        extra={lateGroups.length > 0
          ? <Button size="small" danger onClick={() => setReminder({ groupIds: lateGroups.map(g => g.id), target: 'STUDENT', label: `Nhắc tất cả nhóm trễ hạn (${lateGroups.length})` })}>Nhắc tất cả nhóm trễ</Button>
          : undefined}>
        <div className={styles.filters}>
          <Input allowClear placeholder="Tìm đề tài, sinh viên, GVHD" value={f.q} style={{ maxWidth: 280 }} aria-label="Tìm nhóm"
            onChange={e => apply({ q: e.target.value })} />
          <Select allowClear placeholder="Giảng viên" value={f.lecturer || undefined} className={styles.filterSelect} showSearch optionFilterProp="label"
            onChange={v => apply({ lecturer: v ?? '' })}
            options={[{ value: 'none', label: 'Chưa có GVHD' }, ...(data.lecturers ?? []).map(l => ({ value: l.id, label: l.name }))]} />
          <Select allowClear placeholder="Giai đoạn" value={f.stage || undefined} className={styles.filterSelect}
            onChange={v => apply({ stage: v ?? '' })} options={(data.steps ?? []).map(s => ({ value: s.key, label: s.name }))} />
          <Select allowClear placeholder="Mức độ" value={f.risk || undefined} className={styles.filterSelect}
            onChange={v => apply({ risk: v ?? '' })}
            options={[{ value: 'CRITICAL', label: 'Nghiêm trọng' }, { value: 'WARNING', label: 'Cần chú ý' }, { value: 'NORMAL', label: 'Bình thường' }]} />
          <Select allowClear placeholder="Chờ xử lý bởi" value={f.waiting || undefined} className={styles.filterSelect}
            onChange={v => apply({ waiting: v ?? '' })}
            options={[{ value: 'STUDENT', label: 'Sinh viên' }, { value: 'LECTURER', label: 'Giảng viên' }, { value: 'FACULTY', label: 'Khoa' }]} />
          {hasFilter ? <Button size="small" onClick={() => apply({ lecturer: '', stage: '', risk: '', waiting: '', q: '', kpi: '' })}>Xóa bộ lọc</Button> : null}
          <span className={styles.muted}>{visible.length}/{groups.length} nhóm</span>
        </div>
        <GroupsTable groups={pageRows} variant="faculty" now={now}
          actions={{ onOpen: g => { queueThesisOpen(g.id); onNavigate('/progress/list') }, onRemind: remind }} />
        {visible.length > PAGE_SIZE
          ? <div style={{ marginTop: 12, textAlign: 'right' }}><Pagination current={page} pageSize={PAGE_SIZE} total={visible.length} showSizeChanger={false} onChange={setPage} /></div> : null}
      </Widget>
      <ReminderDialog request={reminder} onClose={() => setReminder(null)} onSent={onReload} />
    </>
  )
}
