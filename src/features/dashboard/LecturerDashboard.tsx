import { useMemo, useState } from 'react'
import { Button, Input, Pagination, Select } from '@/components/ui'
import type { DashboardResponse, GroupSummary } from '@/services/api/dashboardService'
import { GroupsTable } from './GroupsTable'
import { EmptyNote, RiskBadge, StatCard, Widget } from './DashboardParts'
import { ReminderDialog, type ReminderTarget } from './ReminderDialog'
import { queueThesisOpen } from './pendingThesis'
import { RISK_ORDER, formatDateTime, normalizeText, parseDate } from './dashboardUtils'
import styles from './Dashboard.module.scss'

type Filter = 'all' | 'pending' | 'dueSoon' | 'overdue' | 'completed'
type Sort = 'risk' | 'deadline' | 'activity' | 'title'
const PAGE_SIZE = 10

const matchers: Record<Filter, (g: GroupSummary) => boolean> = {
  all: () => true,
  pending: g => g.status !== 'COMPLETED' && g.waitingOn === 'LECTURER',
  dueSoon: g => g.risk === 'WARNING' && !!g.dueAt,
  overdue: g => g.status === 'OVERDUE',
  completed: g => g.status === 'COMPLETED',
}

const time = (value?: string | null) => parseDate(value)?.getTime() ?? Number.MAX_SAFE_INTEGER

export function LecturerDashboard({ data, now, onNavigate, onReload }: { data: DashboardResponse; now: number; onNavigate: (path: string) => void; onReload: () => void }) {
  const groups = useMemo(() => data.groups ?? [], [data.groups])
  const kpi = data.kpi ?? {}
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('risk')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [reminder, setReminder] = useState<ReminderTarget | null>(null)

  const visible = useMemo(() => {
    const q = normalizeText(search.trim())
    const rows = groups.filter(matchers[filter]).filter(g => !q
      || normalizeText(`${g.title} ${g.members.map(m => `${m.fullName} ${m.username}`).join(' ')}`).includes(q))
    const compare: Record<Sort, (a: GroupSummary, b: GroupSummary) => number> = {
      risk: (a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || time(a.dueAt) - time(b.dueAt),
      deadline: (a, b) => time(a.dueAt) - time(b.dueAt),
      activity: (a, b) => time(b.lastActivityAt) - time(a.lastActivityAt),
      title: (a, b) => a.title.localeCompare(b.title, 'vi'),
    }
    return [...rows].sort(compare[sort])
  }, [groups, filter, search, sort])

  const pageRows = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const select = (f: Filter) => { setFilter(f); setPage(1) }
  const queue = data.attentionQueue ?? []
  const remind = (g: GroupSummary) => {
    queueThesisOpen(g.id, { tab: 'notes', audience: 'STUDENT', draft: `Nhắc nhóm hoàn thành bước "${g.stageName}"${g.dueAt ? ` trước hạn ${formatDateTime(g.dueAt)}` : ''}.` })
    onNavigate('/lecturer/advising/documents')
  }

  if (groups.length === 0) return <EmptyNote>Bạn chưa được phân công hướng dẫn nhóm nào trong đợt này.</EmptyNote>
  return (
    <>
      <div className={styles.kpis}>
        <StatCard label="Nhóm đang hướng dẫn" value={kpi.total ?? 0} tone="info" active={filter === 'all'} onClick={() => select('all')} />
        <StatCard label="Chờ bạn xử lý" value={kpi.pending ?? 0} tone="warning" active={filter === 'pending'} onClick={() => select('pending')} />
        <StatCard label="Sắp tới hạn" value={kpi.dueSoon ?? 0} tone="warning" active={filter === 'dueSoon'} onClick={() => select('dueSoon')} />
        <StatCard label="Đã trễ hạn" value={kpi.overdue ?? 0} tone="critical" active={filter === 'overdue'} onClick={() => select('overdue')} />
        <StatCard label="Hoàn thành" value={kpi.completed ?? 0} tone="normal" active={filter === 'completed'} onClick={() => select('completed')} />
      </div>

      <Widget title={`Cần xử lý (${queue.length})`}>
        {queue.length === 0 ? <EmptyNote>Không có nhóm cần chú ý.</EmptyNote> : (
          <ul className={styles.list}>
            {queue.slice(0, 8).map(item => {
              const group = groups.find(g => g.id === item.groupId)
              return (
                <li key={item.id} className={styles.listItem}>
                  <div className={styles.itemMain}><strong>{item.title}</strong><span>{item.detail}</span></div>
                  <div className={styles.itemSideFixed}>
                    <RiskBadge risk={item.severity} />
                    {group ? <Button size="small" onClick={() => { queueThesisOpen(group.id); onNavigate('/lecturer/advising/documents') }}>Xem đồ án</Button> : <span />}
                    {item.canRemind
                      ? <Button size="small" type="primary" onClick={() => group && remind(group)}>{item.primaryLabel}</Button>
                      : <Button size="small" type="primary" onClick={() => item.primaryUrl && onNavigate(item.primaryUrl)}>{item.primaryLabel}</Button>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {queue.length > 8 ? <p className={styles.muted}>Còn {queue.length - 8} mục khác — dùng bộ lọc bên dưới.</p> : null}
      </Widget>

      <Widget title="Các nhóm đang hướng dẫn">
        <div className={styles.filters}>
          <Input allowClear placeholder="Tìm theo đề tài hoặc sinh viên" value={search} style={{ maxWidth: 320 }}
            onChange={e => { setSearch(e.target.value); setPage(1) }} aria-label="Tìm nhóm" />
          <Select value={sort} className={styles.filterSelect} aria-label="Sắp xếp" onChange={v => setSort(v)}
            options={[{ value: 'risk', label: 'Ưu tiên / rủi ro' }, { value: 'deadline', label: 'Hạn gần nhất' }, { value: 'activity', label: 'Hoạt động mới nhất' }, { value: 'title', label: 'Tên đề tài' }]} />
          <span className={styles.muted}>{visible.length} nhóm</span>
        </div>
        <GroupsTable groups={pageRows} variant="lecturer" now={now}
          actions={{ onOpen: g => { queueThesisOpen(g.id); onNavigate('/lecturer/advising/documents') }, onRemind: g => remind(g) }} />
        {visible.length > PAGE_SIZE
          ? <div style={{ marginTop: 12, textAlign: 'right' }}><Pagination current={page} pageSize={PAGE_SIZE} total={visible.length} showSizeChanger={false} onChange={setPage} /></div> : null}
      </Widget>
      <ReminderDialog request={reminder} onClose={() => setReminder(null)} onSent={onReload} />
    </>
  )
}
