import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Select, Skeleton, ErrorState, Table, Tag, Alert } from '@/components/ui'
import { analyticsService, type AttentionRow, type BacklogRow, type DeadlineRow, type Metric, type SemesterAnalytics, type Unavailable } from '@/services/api/analyticsService'
import { Widget, EmptyNote, DashboardHeader, LinkButton } from '../dashboard/DashboardParts'
import { ReminderDialog, type ReminderTarget } from '../dashboard/ReminderDialog'
import { queueThesisOpen } from '../dashboard/pendingThesis'
import { useUrlFilters } from '../dashboard/useUrlFilters'
import { formatDateTime } from '../dashboard/dashboardUtils'
import dash from '../dashboard/Dashboard.module.scss'
import styles from './Analytics.module.scss'

const KEYS = ['round', 'compare', 'lecturer', 'stage', 'risk'] as const
const STATUS_LABEL: Record<string, string> = { GOOD: '✓ Tốt', WARNING: '⚠ Cần theo dõi', CRITICAL: '✕ Nghiêm trọng', INFO: 'ℹ Thông tin', NOT_AVAILABLE: '– Không đủ dữ liệu' }
const ACTOR: Record<string, string> = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', FACULTY: 'Khoa' }
const SLA: Record<string, string> = { BREACHED: '✕ Quá SLA', NEAR_SLA: '⚠ Sắp quá SLA', WITHIN_SLA: '✓ Trong SLA', NOT_APPLICABLE: '– Không áp dụng' }
const RISK: Record<string, string> = { NORMAL: '✓ Bình thường', WARNING: '⚠ Có nguy cơ', CRITICAL: '✕ Nghiêm trọng' }
const TYPE: Record<string, string> = { SUBMISSION_REQUIRED: 'Chờ sinh viên nộp', SUBMISSION_REVIEW: 'Chờ duyệt hồ sơ', OTHER: 'Khác' }

const fmt = (m: Metric) => {
  if (m.value == null) return 'Không đủ dữ liệu'
  const v = Number.isInteger(m.value) ? String(m.value) : m.value.toFixed(1)
  return m.unit === 'PERCENT' ? `${v}%` : m.unit === 'HOURS' ? `${v} giờ` : m.unit === 'DAYS' ? `${v} ngày` : v
}
const age = (h: number) => (h >= 48 ? `${Math.floor(h / 24)} ngày` : `${h} giờ`)
const pct = (n: number, d: number) => (d > 0 ? Math.round((n * 1000) / d) / 10 : 0)

function Unavail({ u }: { u: Unavailable }) { return <p className={styles.note}>Không đủ dữ liệu: {u.unavailableReason}</p> }

function MetricCard({ m, extra }: { m: Metric; extra?: string }) {
  const q = m.dataQuality
  return (
    <div className={`${styles.kpi} ${styles[`s_${m.status}`]}`}>
      <span className={styles.kpiName}>{m.name}</span>
      <strong className={styles.kpiValue}>{fmt(m)}</strong>
      <span className={styles.kpiStatus}>{STATUS_LABEL[m.status]}</span>
      {m.value != null && m.denominator != null ? <small>{m.numerator}/{m.denominator}{m.target != null ? ` · mục tiêu ≥ ${m.target}%` : ''}</small> : null}
      {m.p90 != null ? <small>P90: {m.p90}{m.unit === 'HOURS' ? ' giờ' : ''} · {m.sampleSize} mẫu</small> : null}
      {m.value == null && m.unavailableReason ? <small>{m.unavailableReason}</small> : null}
      {q && q.excludedRecordCount > 0 ? <small>Loại {q.excludedRecordCount} bản ghi thiếu dữ liệu</small> : null}
      {extra ? <small>{extra}</small> : null}
    </div>
  )
}

function Bar({ parts, total }: { parts: { label: string; value: number; cls: string }[]; total: number }) {
  return (
    <div className={styles.stack} role="img" aria-label={parts.map(p => `${p.label}: ${p.value}`).join(', ')}>
      {parts.map(p => p.value > 0 ? <span key={p.label} className={styles[p.cls]} style={{ width: `${pct(p.value, total)}%` }} title={`${p.label}: ${p.value}`} /> : null)}
    </div>
  )
}

function MiniBars({ rows, total }: { rows: { label: string; count: number }[]; total: number }) {
  return (
    <ul className={styles.mini}>
      {rows.map(a => (
        <li key={a.label}><span>{a.label}</span>
          <span className={styles.track}><span className={styles.fill} style={{ width: `${pct(a.count, Math.max(total, 1))}%` }} /></span>
          <strong>{a.count}</strong></li>
      ))}
    </ul>
  )
}

export function SemesterAnalyticsView({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [f, setF] = useUrlFilters(KEYS)
  const [data, setData] = useState<SemesterAnalytics | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reminder, setReminder] = useState<ReminderTarget | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try { setData(await analyticsService.semester({ roundId: f.round, compare: f.compare, lecturerId: f.lecturer, stage: f.stage, riskLevel: f.risk })) }
    catch (e) { setError((e as { message?: string })?.message || 'Không tải được thống kê học kỳ') }
    finally { setLoading(false) }
  }, [f.round, f.compare, f.lecturer, f.stage, f.risk])
  useEffect(() => { void load() }, [load])

  const open = (id: string, audience?: 'STUDENT' | 'LECTURER', draft?: string) => {
    queueThesisOpen(id, audience ? { tab: 'notes', audience, draft } : undefined)
    onNavigate('/progress/list')
  }
  const remind = (id: string, target: 'STUDENT' | 'LECTURER', title: string) => {
    open(id, target, `Nhắc ${target === 'LECTURER' ? 'giảng viên xử lý' : 'nhóm hoàn thành'} hồ sơ đang chờ của đồ án "${title}".`)
  }

  const metricMap = useMemo(() => Object.fromEntries((data?.metrics ?? []).map(m => [m.key, m])), [data])
  const compareIds = f.compare ? f.compare.split(',').filter(Boolean) : []
  const roundId = data?.roundId ?? f.round

  if (error && !data) return <ErrorState message={error} onRetry={() => void load()} />
  if (!data) return <Skeleton active paragraph={{ rows: 8 }} />

  const ops = data.operations, prog = data.progress, dl = data.deadlines, ql = data.quality, out = data.outcomes
  const empty = (data.scope?.groupCount ?? 0) === 0
  const stageKeyOptions = [{ value: '', label: 'Tất cả giai đoạn' }, ...(data.steps ?? []).map(s => ({ value: s.key, label: s.name })), { value: 'COMPLETED', label: 'Đã hoàn thành' }]
  const cmp = data.comparison?.rounds ?? []
  const attention = data.attention ?? []

  const backlogColumns = [
    { title: 'Đồ án', dataIndex: 'title', key: 'title', render: (v: string, r: BacklogRow) => <LinkButton onClick={() => open(r.groupId)}>{v}</LinkButton> },
    { title: 'Giai đoạn', dataIndex: 'stageName', key: 'stage' },
    { title: 'Loại việc', dataIndex: 'type', key: 'type', render: (v: string) => TYPE[v] ?? v },
    { title: 'Đang chờ', dataIndex: 'waitingFor', key: 'wf', render: (v: string) => ACTOR[v] ?? v },
    { title: 'Giảng viên', dataIndex: 'lecturerName', key: 'lec', render: (v?: string | null) => v || '—' },
    { title: 'Bắt đầu chờ', dataIndex: 'openedAt', key: 'open', render: (v: string) => formatDateTime(v) },
    { title: 'Tuổi tồn đọng', dataIndex: 'ageHours', key: 'age', render: (v: number) => age(v) },
    { title: 'SLA', dataIndex: 'slaState', key: 'sla', render: (v: string, r: BacklogRow) => <span className={styles[`sla_${v}`]}>{SLA[v]}{r.slaHours ? ` (${r.slaHours}h)` : ''}</span> },
  ]
  const attentionColumns = [
    { title: 'Đồ án', key: 'title', render: (_: unknown, r: AttentionRow) => <div><strong>{r.title}</strong><div className={dash.muted}>{r.members.map(m => m.fullName).join(', ')}</div></div> },
    { title: 'Giảng viên', dataIndex: 'lecturerName', key: 'lec', render: (v?: string | null) => v || '—' },
    { title: 'Giai đoạn', dataIndex: 'stageName', key: 'stage' },
    { title: 'Tiến độ', key: 'progress', render: (_: unknown, r: AttentionRow) => `${r.progressPercent}%${r.progressGap != null ? ` (${r.progressGap > 0 ? '+' : ''}${r.progressGap} điểm so với kỳ vọng)` : ''}` },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason' },
    { title: 'Tồn đọng', dataIndex: 'issueAgeDays', key: 'age', render: (v: number) => `${v} ngày` },
    { title: 'Mức độ', dataIndex: 'risk', key: 'risk', render: (v: string) => <Tag>{RISK[v]}</Tag> },
    { title: 'Ưu tiên', dataIndex: 'priorityScore', key: 'score' },
    {
      title: 'Thao tác', key: 'actions', render: (_: unknown, r: AttentionRow) => (
        <span className={styles.actions}>
          <Button size="small" onClick={() => open(r.id)}>Xem</Button>
          <Button size="small" onClick={() => remind(r.id, r.waitingOn === 'LECTURER' ? 'LECTURER' : 'STUDENT', r.title)}>{r.waitingOn === 'LECTURER' ? 'Nhắc GV' : 'Nhắc nhóm'}</Button>
        </span>
      ),
    },
  ]
  const deadlineColumns = [
    { title: 'Mốc', dataIndex: 'title', key: 't' },
    { title: 'Hạn', dataIndex: 'dueAt', key: 'd', render: (v: string) => formatDateTime(v) },
    { title: 'Trạng thái', dataIndex: 'state', key: 's', render: (v: string) => v === 'DUE' ? 'Đã đến hạn' : 'Chưa tới hạn' },
    { title: 'Đã nộp / bắt buộc', key: 'sub', render: (_: unknown, r: DeadlineRow) => r.isSubmission ? `${r.submitted}/${r.required}` : 'Không phải bước sinh viên nộp' },
    { title: 'Đúng hạn', dataIndex: 'onTime', key: 'o', render: (v: number, r: DeadlineRow) => r.isSubmission ? v : '—' },
    { title: 'Trễ', dataIndex: 'late', key: 'l', render: (v: number, r: DeadlineRow) => r.isSubmission ? v : '—' },
    { title: 'Chưa nộp', key: 'm', render: (_: unknown, r: DeadlineRow) => !r.isSubmission ? '—' : r.state === 'DUE' ? `${r.missing} (quá hạn)` : `${r.notSubmitted} (${r.atRisk} nhóm có nguy cơ)` },
  ]

  return (
    <div className={dash.page}>
      <DashboardHeader title="Thống kê học kỳ" subtitle={`${data.round?.name ?? ''} · cập nhật ${formatDateTime(data.generatedAt)} (${data.timezone}) · phiên bản công thức ${data.calculationVersion}`}>
        <Button onClick={() => void load()} loading={loading}>Làm mới</Button>
      </DashboardHeader>

      <div className={dash.filters} role="search" aria-label="Bộ lọc thống kê">
        <Select className={dash.filterSelect} aria-label="Chọn kỳ" value={roundId ?? undefined} onChange={v => setF({ round: v, compare: compareIds.filter(c => c !== v).join(',') })}
          options={data.rounds.map(r => ({ value: r.id, label: `${r.name} (${r.groupCount} nhóm)` }))} />
        <Select className={dash.filterSelect} mode="multiple" maxCount={3} allowClear placeholder="So sánh với kỳ khác (tối đa 3)" aria-label="So sánh kỳ" value={compareIds}
          onChange={(v: string[]) => setF({ compare: v.join(',') })} options={data.rounds.filter(r => r.id !== roundId).map(r => ({ value: r.id, label: r.name }))} />
        <Select className={dash.filterSelect} aria-label="Giảng viên" value={f.lecturer} onChange={v => setF({ lecturer: v })}
          options={[{ value: '', label: 'Tất cả giảng viên' }, { value: 'none', label: 'Chưa có giảng viên' }, ...(data.lecturers ?? []).map(l => ({ value: l.id, label: l.name }))]} />
        <Select className={dash.filterSelect} aria-label="Giai đoạn" value={f.stage} onChange={v => setF({ stage: v })} options={stageKeyOptions} />
        <Select className={dash.filterSelect} aria-label="Mức độ" value={f.risk} onChange={v => setF({ risk: v })}
          options={[{ value: '', label: 'Mọi mức độ' }, { value: 'NORMAL', label: 'Bình thường' }, { value: 'WARNING', label: 'Có nguy cơ' }, { value: 'CRITICAL', label: 'Nghiêm trọng' }]} />
        {(f.lecturer || f.stage || f.risk || f.compare) ? <Button onClick={() => setF({ lecturer: '', stage: '', risk: '', compare: '' })}>Xóa bộ lọc</Button> : null}
      </div>
      {error ? <Alert type="warning" showIcon title={error} /> : null}
      <p className={dash.muted}>
        {data.position?.available
          ? `Ngày ${data.position.elapsedDays}/${data.position.totalDays} của học kỳ (tuần ${data.position.academicWeek}) · ${data.position.status === 'ACTIVE' ? 'đang diễn ra' : data.position.status === 'COMPLETED' ? 'đã kết thúc' : 'chưa bắt đầu'}`
          : data.position?.unavailableReason}
        {data.scope?.filtered ? ` · đang lọc ${data.scope.groupCount}/${data.scope.totalGroupCount} nhóm` : ` · ${data.scope?.groupCount ?? 0} nhóm`}
      </p>

      {empty ? <Widget title="Chưa có dữ liệu"><EmptyNote>Không có nhóm nào khớp bộ lọc hiện tại, nên chưa tính được chỉ số.</EmptyNote></Widget> : (
        <div className={dash.grid}>
          <Widget title="Tổng quan học kỳ" className={dash.span12}>
            <div className={styles.kpis}>{(data.metrics ?? []).map(m => <MetricCard key={m.key} m={m} />)}</div>
            {out?.note ? <p className={styles.note}>{out.note}</p> : null}
          </Widget>

          <Widget title="Tiến độ so với kế hoạch" className={dash.span6}>
            {prog ? <>
              <div className={styles.compare}>
                <div><span className={dash.muted}>Thực tế (trung bình)</span><strong>{prog.actualPercent ?? '—'}%</strong></div>
                <div><span className={dash.muted}>Kỳ vọng</span><strong>{prog.expectedPercent ?? '—'}%</strong></div>
                <div><span className={dash.muted}>Chênh lệch</span><strong>{prog.variance == null ? '—' : `${prog.variance > 0 ? '+' : ''}${prog.variance} điểm`}</strong></div>
              </div>
              <p className={styles.note}>Kỳ vọng: {prog.expectedBasis}.</p>
              <Unavail u={prog.weeklyHistory} />
            </> : null}
          </Widget>

          <Widget title="Phân bố theo giai đoạn" className={dash.span6}>
            {prog ? (
              <ul className={styles.stageList}>
                {prog.stages.map(s => { const t = s.normal + s.warning + s.critical; return (
                  <li key={s.key}><span>{s.name}</span>
                    <Bar total={Math.max(t, 1)} parts={[{ label: 'Bình thường', value: s.normal, cls: 'bNormal' }, { label: 'Nguy cơ', value: s.warning, cls: 'bWarn' }, { label: 'Nghiêm trọng', value: s.critical, cls: 'bCrit' }]} />
                    <span className={dash.muted}>{t} nhóm ({s.normal} bình thường · {s.warning} nguy cơ · {s.critical} nghiêm trọng)</span></li>) })}
                <li><span>Đã hoàn thành</span><span className={dash.muted}>{prog.completed} nhóm</span></li>
              </ul>
            ) : null}
          </Widget>

          <Widget title="Tuân thủ hạn nộp & mốc sắp tới" className={dash.span12}>
            {dl ? <>
              <div className={styles.kpis}>
                {metricMap.on_time_submission_rate ? <MetricCard m={metricMap.on_time_submission_rate} /> : null}
                <MetricCard m={dl.lateDays} extra={`${dl.late} bài nộp trễ · ${dl.missing} chưa nộp quá hạn`} />
              </div>
              <p className={styles.note}>Nộp sớm được gộp vào đúng hạn vì hệ thống chưa tách mốc "sớm".</p>
              <Table<DeadlineRow> size="small" rowKey="stepKey" pagination={false} scroll={{ x: 'max-content' }} dataSource={dl.steps} columns={deadlineColumns} />
            </> : null}
          </Widget>

          <Widget title="Tình trạng xử lý & tắc nghẽn" className={dash.span12}>
            {ops ? <>
              <div className={styles.kpis}>
                <div className={styles.kpi}><span className={styles.kpiName}>Hồ sơ/việc đang tồn đọng</span><strong className={styles.kpiValue}>{ops.openBacklog}</strong>
                  <small>{ops.affectedGroupRate != null ? `${ops.affectedGroupRate}% số nhóm` : ''} · SV {ops.byActor.STUDENT ?? 0} · GV {ops.byActor.LECTURER ?? 0} · Khoa {ops.byActor.FACULTY ?? 0}</small></div>
                <div className={`${styles.kpi} ${ops.slaBreached ? styles.s_CRITICAL : styles.s_GOOD}`}><span className={styles.kpiName}>Quá SLA hiện tại</span><strong className={styles.kpiValue}>{ops.slaBreached}</strong>
                  <small>{ops.slaNear} sắp quá · SLA GV {ops.thresholds.lecturerSlaHours}h, Khoa {ops.thresholds.facultySlaHours}h</small></div>
                <MetricCard m={ops.slaCompliance} />
                <MetricCard m={ops.lecturerTurnaround} />
                <MetricCard m={ops.facultyTurnaround} />
                <div className={styles.kpi}><span className={styles.kpiName}>Nhóm không hoạt động ≥ {ops.inactiveDays} ngày</span><strong className={styles.kpiValue}>{ops.inactiveGroups}</strong></div>
              </div>
              <div className={styles.twoCol}>
                <div><h3>Tuổi tồn đọng</h3><MiniBars rows={ops.aging} total={ops.openBacklog} /></div>
                <div>
                  <h3>Giai đoạn tắc nghẽn</h3>
                  {ops.bottlenecks.length === 0 ? <EmptyNote>Không có giai đoạn nào tắc nghẽn.</EmptyNote> : (
                    <ul className={dash.list}>{ops.bottlenecks.map(b => (
                      <li key={b.stepKey} className={dash.listItem}><span>{b.name}</span>
                        <span className={dash.muted}>{b.affected}/{b.required} nhóm ({b.ratePercent}%) · SV {b.waitingStudent} · GV {b.waitingLecturer} · Khoa {b.waitingFaculty}</span></li>))}</ul>)}
                </div>
              </div>
              <h3>Danh sách tồn đọng</h3>
              {ops.items.length === 0 ? <EmptyNote>Không có việc tồn đọng.</EmptyNote>
                : <Table<BacklogRow> size="small" rowKey="groupId" dataSource={ops.items} columns={backlogColumns} scroll={{ x: 'max-content' }} pagination={{ pageSize: 10, showSizeChanger: false }} />}
              <p className={styles.note}>Chỉ thống kê nhóm/giai đoạn, không xếp hạng cá nhân giảng viên.</p>
            </> : null}
          </Widget>

          <Widget title="Chất lượng hồ sơ" className={dash.span6}>
            {ql ? <>
              <div className={styles.kpis}><MetricCard m={ql.firstPass} /><MetricCard m={ql.revisionRate} extra={ql.medianRevisions != null ? `Trung vị ${ql.medianRevisions} lần sửa` : undefined} /></div>
              <h3>Số vòng chỉnh sửa</h3>
              <MiniBars rows={ql.revisionDistribution} total={ql.reviewedSubmissions} />
              <p className={styles.note}>Tỷ lệ duyệt lần đầu cao không tự động chứng minh chất lượng cao.</p>
              <Unavail u={ql.grades} /><Unavail u={ql.rubric} />
            </> : null}
          </Widget>

          <Widget title="Kết quả đồ án" className={dash.span6}>
            {out ? <>
              <div className={styles.kpis}><MetricCard m={out.completion} /></div>
              <Unavail u={out.defenseEligibility} /><Unavail u={out.passRate} /><Unavail u={out.withdrawn} />
            </> : null}
          </Widget>

          {cmp.length > 0 ? (
            <Widget title="So sánh giữa các kỳ" className={dash.span12}>
              <p className={styles.note}>{data.comparison?.note}</p>
              <Table size="small" rowKey="key" pagination={false} scroll={{ x: 'max-content' }}
                dataSource={(data.metrics ?? []).filter(m => m.unit === 'PERCENT').map(m => ({ key: m.key, m }))}
                columns={[
                  { title: 'Chỉ số', key: 'n', render: (_: unknown, r: { m: Metric }) => r.m.name },
                  { title: `${data.round?.name} (kỳ hiện tại)`, key: 'c', render: (_: unknown, r: { m: Metric }) => fmt(r.m) },
                  ...cmp.map(c => ({
                    title: `${c.name} (${c.groupCount} nhóm)`, key: c.roundId, render: (_: unknown, r: { m: Metric }) => {
                      const o = c.metrics.find(x => x.key === r.m.key)
                      if (!o || o.value == null) return 'Không đủ dữ liệu'
                      const d = r.m.value == null ? null : Math.round((r.m.value - o.value) * 10) / 10
                      return `${fmt(o)}${d == null ? '' : ` · hiện tại ${d > 0 ? '+' : ''}${d} điểm %`}`
                    },
                  })),
                ]} />
            </Widget>
          ) : null}

          <Widget title="Nhóm cần chú ý" className={dash.span12}
            extra={attention.length ? <Button size="small" onClick={() => setReminder({ groupIds: attention.filter(a => a.risk !== 'NORMAL').slice(0, 100).map(a => a.id), target: 'STUDENT', label: 'Nhắc các nhóm cần chú ý' })}>Nhắc các nhóm cần chú ý</Button> : undefined}>
            {attention.length === 0 ? <EmptyNote>Không có nhóm nào cần chú ý.</EmptyNote>
              : <Table<AttentionRow> size="small" rowKey="id" dataSource={attention} columns={attentionColumns} scroll={{ x: 'max-content' }} pagination={{ pageSize: 10, showSizeChanger: false }} />}
            <p className={styles.note}>Điểm ưu tiên = 35% trễ hạn + 25% chậm tiến độ + 20% không hoạt động + 15% tuổi tồn đọng + 5% số vòng sửa.</p>
          </Widget>

          <Widget title="Chất lượng dữ liệu" className={dash.span6}>
            {data.dataQuality?.issues.length ? <ul className={dash.list}>{data.dataQuality.issues.map(i => (
              <li key={i.key} className={dash.listItem}><span>{i.label}</span><strong>{i.count}/{i.total}</strong></li>))}</ul> : <EmptyNote>Không phát hiện vấn đề dữ liệu.</EmptyNote>}
            <p className={styles.note}>Nguồn: {data.dataQuality?.source}.</p>
          </Widget>

          <Widget title="Định nghĩa chỉ số" className={dash.span6}>
            <ul className={dash.list}>{(data.definitions ?? []).map(d => (
              <li key={d.key} className={styles.def}><strong>{d.displayName}</strong><span>{d.formula}</span>
                {d.exclusions.length ? <small>Loại trừ: {d.exclusions.join('; ')}</small> : null}
                {d.target != null ? <small>Mục tiêu ≥ {d.target}% · nghiêm trọng &lt; {d.criticalThreshold}% · v{d.calculationVersion}</small> : <small>v{d.calculationVersion}</small>}
                {d.note ? <small>{d.note}</small> : null}</li>))}</ul>
          </Widget>
        </div>
      )}
      <ReminderDialog request={reminder} onClose={() => setReminder(null)} onSent={() => void load()} />
    </div>
  )
}
