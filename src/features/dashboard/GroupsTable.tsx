import type { TableColumnsType } from 'antd'
import { Button, EmptyState, Table } from '@/components/ui'
import type { GroupSummary } from '@/services/api/dashboardService'
import { DeadlineBadge, ProgressBar, RiskBadge, StatusBadge } from './DashboardParts'
import styles from './Dashboard.module.scss'

export interface GroupActions {
  onRemind?: (group: GroupSummary, target: 'STUDENT' | 'LECTURER') => void
  onOpen?: (group: GroupSummary) => void
}

const WAITING_LABEL: Record<string, string> = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', FACULTY: 'Khoa' }
const studentNames = (g: GroupSummary) => g.members.map(m => m.fullName).join(', ') || 'Chưa có thành viên'

function RowActions({ group, actions, showLecturer }: { group: GroupSummary; actions: GroupActions; showLecturer: boolean }) {
  const slot = (width: number, node: React.ReactNode) => <span style={{ display: 'inline-block', width }}>{node}</span>
  const remindStudent = actions.onRemind && group.status !== 'COMPLETED'
  const remindLecturer = showLecturer && actions.onRemind && group.lecturerId && group.waitingOn === 'LECTURER'
  return (
    <>
      {actions.onOpen ? slot(56, <Button size="small" block onClick={() => actions.onOpen!(group)}>Xem</Button>) : null}
      {actions.onRemind ? slot(96, remindStudent ? <Button size="small" block onClick={() => actions.onRemind!(group, 'STUDENT')}>Nhắc nhóm</Button> : null) : null}
      {showLecturer && actions.onRemind ? slot(84, remindLecturer ? <Button size="small" block onClick={() => actions.onRemind!(group, 'LECTURER')}>Nhắc GV</Button> : null) : null}
    </>
  )
}

/** Responsive group list: a table on desktop and cards below 720px. `variant` picks the columns each role needs. */
export function GroupsTable({ groups, variant, actions, now }: { groups: GroupSummary[]; variant: 'lecturer' | 'faculty'; actions: GroupActions; now: number }) {
  if (groups.length === 0) return <EmptyState description="Không có nhóm nào phù hợp." />
  const faculty = variant === 'faculty'
  const columns: TableColumnsType<GroupSummary> = [
    { title: 'Nhóm / Đề tài', key: 'title', render: (_, g) => <div className={styles.groupTitle}><strong>{g.title}</strong><small>{studentNames(g)}</small></div> },
    ...(faculty ? [{ title: 'GVHD', key: 'lecturer', render: (_: unknown, g: GroupSummary) => g.lecturerName ?? <span className={styles.textCritical}>Chưa có</span> }] : []),
    { title: 'Giai đoạn', key: 'stage', render: (_, g) => <>{g.stageName}<br /><small className={styles.muted}>{g.stageIndex}/{g.stageTotal}</small></> },
    faculty ? { title: 'Vấn đề', key: 'reason', render: (_, g) => g.reason ?? '—' } : { title: 'Tiến độ', key: 'progress', render: (_, g) => <ProgressBar percent={g.progressPercent} /> },
    { title: 'Hạn', key: 'due', render: (_, g) => <DeadlineBadge dueAt={g.dueAt} now={now} /> },
    { title: faculty ? 'Mức độ' : 'Trạng thái', key: 'risk', render: (_, g) => faculty ? <RiskBadge risk={g.risk} /> : <StatusBadge status={g.status} /> },
    { title: 'Chờ xử lý bởi', key: 'waiting', render: (_, g) => g.waitingOn ? WAITING_LABEL[g.waitingOn] : '—' },
    { title: 'Thao tác', key: 'actions', render: (_, g) => <div className={styles.headerTools} style={{ flexWrap: 'nowrap', whiteSpace: 'nowrap' }}><RowActions group={g} actions={actions} showLecturer={faculty} /></div> },
  ]
  return (
    <>
      <div className={styles.tableWrap}>
        <Table<GroupSummary> rowKey="id" size="small" pagination={false} dataSource={groups} columns={columns} scroll={{ x: 'max-content' }} />
      </div>
      <div className={styles.cards}>
        {groups.map(g => (
          <article key={g.id} className={styles.groupCard}>
            <div className={styles.groupTitle}><strong>{g.title}</strong><small>{studentNames(g)}</small></div>
            <div>{g.stageIndex}/{g.stageTotal} · {g.stageName}</div>
            {faculty ? <div>GVHD: {g.lecturerName ?? 'Chưa có'}{g.reason ? ` · ${g.reason}` : ''}</div> : <ProgressBar percent={g.progressPercent} />}
            <DeadlineBadge dueAt={g.dueAt} now={now} />
            <div className={styles.headerTools}>{faculty ? <RiskBadge risk={g.risk} /> : <StatusBadge status={g.status} />}</div>
            <div className={styles.headerTools}><RowActions group={g} actions={actions} showLecturer={faculty} /></div>
          </article>
        ))}
      </div>
    </>
  )
}

