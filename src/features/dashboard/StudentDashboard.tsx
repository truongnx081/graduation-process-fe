import { useState } from 'react'
import { Button, Empty, Tabs } from '@/components/ui'
import type { DashboardResponse, StageItem } from '@/services/api/dashboardService'
import { DeadlineBadge, EmptyNote, ProgressBar, RiskBadge, StatusBadge, Widget } from './DashboardParts'
import { STAGE_LABELS, formatDateTime, relativeDeadline, relativePast } from './dashboardUtils'
import styles from './Dashboard.module.scss'

const STAGE_ICON: Record<string, string> = {
  COMPLETED: '✓', APPROVED: '✓', IN_PROGRESS: '●', SUBMITTED: '●', AVAILABLE: '●', REVISION_REQUIRED: '!', OVERDUE: '✕', LOCKED: '🔒',
}

function CurrentStage({ data, now, onNavigate }: { data: DashboardResponse; now: number; onNavigate: (path: string) => void }) {
  const project = data.project!
  const stage = (data.stages ?? []).find(s => s.key === project.stageKey)
  const completed = project.status === 'COMPLETED'
  const status = stage?.status
  const cta = completed || status === 'COMPLETED' || status === 'APPROVED' ? 'Xem kết quả'
    : status === 'OVERDUE' ? 'Nộp ngay'
      : status === 'REVISION_REQUIRED' ? 'Chỉnh sửa bài nộp'
        : status === 'SUBMITTED' ? 'Xem bài đã nộp' : 'Xem yêu cầu'
  const rel = relativeDeadline(project.dueAt, now)
  return (
    <Widget title={completed ? 'Đồ án đã hoàn thành' : `Giai đoạn ${project.stageIndex}/${project.stageTotal}`} className={styles.span8}>
      <h3 className={styles.stageName}>{project.stageName}</h3>
      <div className={styles.stageFacts}>
        <span>{status ? STAGE_LABELS[status] : ''}</span>
        {project.dueAt ? <DeadlineBadge dueAt={project.dueAt} now={now} /> : null}
        {project.dueAt ? <span className={`${styles.countdown} ${rel.overdue ? styles.textCritical : ''}`}>{rel.text}</span> : null}
      </div>
      {project.waitingOn && project.waitingOn !== 'STUDENT' && !completed
        ? <p className={styles.requirement}>Bước này do {project.waitingOn === 'LECTURER' ? 'giảng viên hướng dẫn' : 'Khoa'} xử lý. Bạn sẽ nhận thông báo khi có kết quả.</p>
        : null}
      <Button type="primary" onClick={() => onNavigate('/student/progress')}>{cta}</Button>
    </Widget>
  )
}

function Timeline({ stages, currentKey }: { stages: StageItem[]; currentKey: string }) {
  const [expanded, setExpanded] = useState(false)
  const currentIndex = Math.max(0, stages.findIndex(s => s.key === currentKey))
  const doneBefore = stages.slice(0, currentIndex).filter(s => s.status === 'COMPLETED' || s.status === 'APPROVED').length
  const collapsible = doneBefore > 1
  const visible = collapsible && !expanded ? stages.slice(currentIndex) : stages
  return (
    <>
      {collapsible ? (
        <p className={styles.timelineSummary}>
          <span>✓ {doneBefore}/{stages.length} giai đoạn đã hoàn thành</span>
          <Button type="link" size="small" onClick={() => setExpanded(v => !v)}>{expanded ? 'Thu gọn' : 'Xem tất cả giai đoạn'}</Button>
        </p>
      ) : null}
      <ol className={styles.timeline} aria-label="Các giai đoạn đồ án">
        {visible.map(s => {
          const current = s.key === currentKey
          return (
            <li key={s.key} className={[styles.step, styles[`step_${s.status}`], current ? styles.stepCurrent : '', s.status === 'LOCKED' ? styles.stepLocked : ''].filter(Boolean).join(' ')}
              aria-current={current ? 'step' : undefined}>
              <span className={styles.stepIcon} aria-hidden="true">{STAGE_ICON[s.status] ?? s.sequence}</span>
              <span className={styles.stepText}>
                <strong>{s.sequence}. {s.name}</strong>
                <small>{current ? 'Hiện tại · ' : ''}{STAGE_LABELS[s.status]}</small>
              </span>
            </li>
          )
        })}
      </ol>
    </>
  )
}
export function StudentDashboard({ data, now, onNavigate }: { data: DashboardResponse; now: number; onNavigate: (path: string) => void }) {
  const project = data.project
  if (!project) {
    return <Empty description="Bạn chưa được xếp vào nhóm đồ án nào trong đợt này. Hãy đăng ký đề tài hoặc liên hệ văn phòng Khoa."><Button type="primary" onClick={() => onNavigate('/directory/lecturers')}>Tìm giảng viên</Button></Empty>
  }
  const notifications = data.notifications ?? []
  const deadlines = data.upcomingDeadlines ?? []
  const actions = data.requiredActions ?? []
  const subs = data.recentSubmissions ?? []
  return (
    <>
      <section className={styles.hero} aria-label="Thông tin đồ án">
        <div>
          <h2>{project.title}</h2>
          <div className={styles.heroMeta}>
            <span>GVHD: <strong>{project.lecturerName ?? 'Chưa phân công'}</strong></span>
            <span>Nhóm: {project.members.map(m => `${m.fullName} (${m.username})`).join(', ')}</span>
          </div>
        </div>
        <div className={styles.heroSide}>
          <StatusBadge status={project.status} />
          <ProgressBar percent={project.progressPercent} label="Tiến độ đồ án" />
        </div>
      </section>

      <div className={styles.grid}>
        <CurrentStage data={data} now={now} onNavigate={onNavigate} />
        <Widget title="Hạn sắp tới" className={styles.span4} extra={<Button type="link" size="small" onClick={() => onNavigate('/student/progress')}>Xem tất cả</Button>}>
          {deadlines.length === 0 ? <EmptyNote>Không có deadline sắp tới.</EmptyNote> : (
            <ul className={styles.list}>
              {deadlines.map(d => (
                <li key={d.id} className={styles.listItem}>
                  <div className={styles.itemMain}><strong>{d.title}</strong></div>
                  <div className={styles.itemSide}><DeadlineBadge dueAt={d.dueAt} now={now} /></div>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        <Widget title="Tiến trình đồ án" className={styles.span12}>
          <Timeline stages={data.stages ?? []} currentKey={project.stageKey} />
        </Widget>

        <Widget title="Việc cần làm" className={styles.span6}>
          {actions.length === 0 ? <EmptyNote>Bạn không có việc cần làm.</EmptyNote> : (
            <ul className={styles.list}>
              {actions.map(a => (
                <li key={a.id} className={styles.listItem}>
                  <div className={styles.itemMain}>
                    <strong>{a.title}</strong>
                    {a.description ? <span>{a.description}</span> : null}
                    {a.dueAt ? <span>Hạn: {formatDateTime(a.dueAt)}</span> : null}
                  </div>
                  <div className={styles.itemSide}>
                    <RiskBadge risk={a.severity} />
                    <Button size="small" onClick={() => onNavigate(a.actionUrl)}>Mở</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        <Widget title="Thông báo mới" className={styles.span6} extra={<Button type="link" size="small" onClick={() => onNavigate('/notifications')}>Xem tất cả</Button>}>
          <Tabs items={[{
            key: 'notifications', label: 'Thông báo',
            children: notifications.length === 0 ? <EmptyNote>Bạn chưa có thông báo mới.</EmptyNote> : (
              <ul className={styles.list}>
                {notifications.map(n => (
                  <li key={n.id} className={styles.listItem}>
                    <div className={styles.itemMain}>
                      <strong>{n.unread ? <span className={styles.unreadDot} aria-label="Chưa đọc" /> : null}{n.title}</strong>
                      <span>{n.preview.length > 110 ? `${n.preview.slice(0, 110)}…` : n.preview}</span>
                    </div>
                    <div className={styles.itemSide}>
                      <span className={styles.muted}>{relativePast(n.createdAt, now)}</span>
                      {n.actionUrl ? <Button size="small" type="link" onClick={() => onNavigate(n.actionUrl!)}>Mở</Button> : null}
                    </div>
                  </li>
                ))}
              </ul>
            ),
          }]} />
        </Widget>

        <Widget title="Bài đã nộp gần đây" className={styles.span12}>
          {subs.length === 0 ? <EmptyNote>Bạn chưa nộp tài liệu nào.</EmptyNote> : (
            <ul className={styles.list}>
              {subs.map(s => (
                <li key={s.id} className={styles.listItem}>
                  <div className={styles.itemMain}>
                    <strong>{s.artifact}</strong>
                    <span>Nộp lúc {formatDateTime(s.submittedAt)}{s.hasAttachment ? ' · có tệp đính kèm' : ''}</span>
                    {s.feedback ? <span>Phản hồi: {s.feedback}</span> : null}
                  </div>
                  <div className={styles.itemSide}>
                    <span className={`${styles.badge} ${s.status === 'APPROVED' ? styles.risk_NORMAL : s.status === 'REVISION_REQUIRED' ? styles.risk_WARNING : styles.risk_INFO}`}>
                      {s.status === 'APPROVED' ? 'Đã duyệt' : s.status === 'REVISION_REQUIRED' ? 'Cần chỉnh sửa' : 'Chờ duyệt'}
                    </span>
                    <Button size="small" type="link" onClick={() => onNavigate('/student/progress')}>Xem chi tiết</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>
      </div>
    </>
  )
}

