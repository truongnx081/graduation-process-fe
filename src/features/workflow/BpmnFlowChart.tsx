import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CheckCircleFilled, ClockCircleOutlined, CloseOutlined, ExpandOutlined, SendOutlined, UndoOutlined, UserOutlined, ZoomInOutlined, ZoomOutOutlined } from '@ant-design/icons'
import { Button, Checkbox, Tooltip } from '@/components/ui'
import type { WorkflowStep } from '@/services/api/workflowService'
import { KIND_COLOR, MAX_ZOOM, MIN_ZOOM, clampZoom, type FlowDetail, type Props } from './WorkflowFlowChart'

const CARD_W = 420
const CARD_H = 92
const CONN = 80
const DIVIDER_H = 46
const START_H = 56
const END_H = 56
const PILL_W = 150
const LEFT = 90
const RIGHT = 120
const TOP = 12
const OK = '#52c41a'
const NO = '#f5222d'
const LINE = '#94a3b8'

const KIND_LABEL: Record<string, string> = { SUBMIT: 'Nộp hồ sơ', REVIEW: 'Duyệt', TASK: 'Thực hiện' }
const ROLE_LABEL: Record<string, string> = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', FACULTY_STAFF: 'Khoa', COMMITTEE: 'Hội đồng' }

const chipStyle = (color: string, background: string) => ({ display: 'inline-flex', alignItems: 'center', gap: 4, height: 20, padding: '0 8px', borderRadius: 10, fontSize: 11, fontWeight: 600, color, background, whiteSpace: 'nowrap' as const })
const pillStyle = (color: string, borderStyle: 'solid' | 'dashed' = 'solid') => ({ position: 'absolute' as const, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 22, padding: '0 10px', borderRadius: 11, fontSize: 11, fontWeight: 600, color, background: '#fff', border: `1px ${borderStyle} ${color}`, whiteSpace: 'nowrap' as const, transform: 'translateX(-50%)' })

/** Flow chart in a card layout: a start pill, one card per step joined by a vertical line, a diamond with "Đạt" / "Chưa đạt" after each approval step. */
export function BpmnFlowChart({ steps, phaseOf, phaseLabels, detailsOf, reviewModeOf }: Props) {
  const [active, setActive] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [showReturns, setShowReturns] = useState(true)
  const viewport = useRef<HTMLDivElement>(null)
  // Ctrl + wheel zooms the chart; the listener must be non-passive to cancel page zoom.
  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      setZoom(current => clampZoom(current + (event.deltaY < 0 ? 0.1 : -0.1)))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  const layout = useMemo(() => {
    let y = TOP + START_H
    let phase: string | null = null
    const nodes = steps.map(step => {
      const current = phaseOf(step)
      y += CONN
      const phaseStart = current !== phase
      if (phaseStart) { phase = current; y += DIVIDER_H }
      const node = { step, y, phase: current, phaseStart, decision: step.kind === 'REVIEW' && reviewModeOf(step) === 'APPROVAL' }
      y += CARD_H
      return node
    })
    const endTop = y + CONN
    return { nodes, endTop, height: endTop + END_H + 16 }
  }, [steps, phaseOf, reviewModeOf])

  const width = LEFT + CARD_W + RIGHT
  const cx = LEFT + CARD_W / 2
  const at = (key: string) => layout.nodes.findIndex(node => node.step.step_key === key)
  const mid = (index: number) => layout.nodes[index].y + CARD_H / 2

  const fit = () => {
    const available = viewport.current?.clientWidth
    if (available) setZoom(clampZoom(Math.min(1, (available - 24) / width)))
  }

  const edges: ReactNode[] = []
  const pills: ReactNode[] = []
  const line = (key: string, x1: number, y1: number, x2: number, y2: number, arrow: boolean) => <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={LINE} strokeWidth={2} markerEnd={arrow ? 'url(#flow-arrow)' : undefined} />
  edges.push(line('start', cx, TOP + START_H, cx, layout.nodes[0]?.y - 2 || layout.endTop - 2, true))

  layout.nodes.forEach(({ step, y, decision }, index) => {
    const nextKey = step.next_key || steps[index + 1]?.step_key || 'end'
    const target = nextKey === 'end' ? -1 : at(nextKey)
    const bottom = y + CARD_H
    const nextTop = index === layout.nodes.length - 1 ? layout.endTop : layout.nodes[index + 1].y
    const straight = target === index + 1 || (target < 0 && index === layout.nodes.length - 1)
    const diamondCy = bottom + 30
    const back = decision && step.reject_key ? at(step.reject_key) : -1

    if (straight) {
      if (decision) {
        edges.push(line(`a${index}`, cx, bottom, cx, diamondCy - 11, false))
        edges.push(line(`b${index}`, cx, diamondCy + 11, cx, nextTop - 2, true))
        edges.push(<polygon key={`d${index}`} points={`${cx},${diamondCy - 11} ${cx + 11},${diamondCy} ${cx},${diamondCy + 11} ${cx - 11},${diamondCy}`} fill="#fef3c7" stroke="#f59e0b" strokeWidth={1.5} strokeLinejoin="round" />)
        pills.push(<span key={`ok${index}`} style={{ ...pillStyle('#15803d'), left: cx, top: diamondCy + 18 }}>Đạt</span>)
        if (back >= 0) {
          const pillLeft = cx + 52
          edges.push(<line key={`rl${index}`} x1={cx + 11} y1={diamondCy} x2={pillLeft} y2={diamondCy} stroke={NO} strokeWidth={1.5} />)
          pills.push(<span key={`no${index}`} style={{ ...pillStyle(NO), left: pillLeft + PILL_W / 2, top: diamondCy - 11, width: PILL_W }}>Chưa đạt → Bước {back + 1}</span>)
          if (showReturns) {
            const bulge = LEFT + CARD_W + 28 + Math.min(Math.abs(index - back), 6) * 8
            edges.push(<path key={`rp${index}`} d={`M ${pillLeft + PILL_W} ${diamondCy} H ${bulge} V ${mid(back)} H ${LEFT + CARD_W + 2}`} fill="none" stroke={NO} strokeWidth={1.8} strokeDasharray="6 4" markerEnd="url(#flow-no)" />)
          }
        }
      } else {
        edges.push(<circle key={`dot${index}`} cx={cx} cy={bottom} r={3.5} fill={LINE} />)
        edges.push(line(`n${index}`, cx, bottom, cx, nextTop - 2, true))
      }
      return
    }
    // The step jumps somewhere other than the next card: leave from the left edge.
    const x = LEFT - 36
    const destination = target >= 0 ? mid(target) : layout.endTop + END_H / 2
    const arriveX = target >= 0 ? LEFT - 2 : cx - 130 - 2
    edges.push(<path key={`n${index}`} d={`M ${LEFT} ${mid(index)} H ${x} V ${destination} H ${arriveX}`} fill="none" stroke={OK} strokeWidth={2} markerEnd="url(#flow-ok)" />)
    if (back >= 0 && showReturns) {
      const bulge = LEFT + CARD_W + 28 + Math.min(Math.abs(index - back), 6) * 8
      edges.push(<path key={`rp${index}`} d={`M ${LEFT + CARD_W} ${mid(index)} H ${bulge} V ${mid(back)} H ${LEFT + CARD_W + 2}`} fill="none" stroke={NO} strokeWidth={1.8} strokeDasharray="6 4" markerEnd="url(#flow-no)" />)
      edges.push(<text key={`rt${index}`} x={LEFT + CARD_W + 8} y={mid(index) - 6} fontSize={11} fill={NO}>Chưa đạt</text>)
    }
  })

  const toolbar = (
    <div role="group" aria-label="Điều khiển sơ đồ" style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 2, display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 4px 14px #0f172a1a' }}>
      <Tooltip title="Vừa chiều rộng"><Button size="small" type="text" icon={<ExpandOutlined />} aria-label="Vừa chiều rộng" onClick={fit} /></Tooltip>
      <Button size="small" type="text" icon={<ZoomOutOutlined />} aria-label="Thu nhỏ" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom(current => clampZoom(current - 0.1))} />
      <span style={{ minWidth: 44, textAlign: 'center', fontSize: 12, color: '#475569' }}>{Math.round(zoom * 100)}%</span>
      <Button size="small" type="text" icon={<ZoomInOutlined />} aria-label="Phóng to" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom(current => clampZoom(current + 0.1))} />
      <Tooltip title="Về 100%"><Button size="small" type="text" icon={<UndoOutlined />} aria-label="Về 100%" onClick={() => setZoom(1)} /></Tooltip>
      <span aria-hidden style={{ width: 1, height: 18, background: '#e2e8f0', margin: '0 4px' }} />
      <Checkbox checked={showReturns} onChange={event => setShowReturns(event.target.checked)} style={{ fontSize: 12 }}>Hiện đường lùi</Checkbox>
    </div>
  )

  const legend = (
    <ul aria-label="Chú thích" style={{ flex: 'none', display: 'flex', flexWrap: 'wrap', gap: '4px 14px', margin: 0, padding: '8px 14px', listStyle: 'none', fontSize: 12, color: '#475569', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
      {Object.entries(KIND_LABEL).map(([kind, label]) => <li key={kind} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: KIND_COLOR[kind] }} />{label}</li>)}
      <li style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, transform: 'rotate(45deg) scale(0.85)', background: '#fef3c7', border: '1.5px solid #f59e0b' }} />Đạt / chưa đạt</li>
      <li style={{ color: '#94a3b8' }}>Bấm vào bước để xem chi tiết</li>
    </ul>
  )

  const selectedStep = steps.find(step => step.step_key === active)

  return <div style={{ display: 'flex', width: '100%', minWidth: 0, height: '70vh', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
    <div style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
    {legend}
    {toolbar}
    <div ref={viewport} style={{ overflow: 'auto', flex: 1, minHeight: 0, backgroundColor: '#f8fafc', backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '18px 18px', backgroundAttachment: 'local' }}>
      <div style={{ width: width * zoom, height: layout.height * zoom, margin: '0 auto' }}>
        <div style={{ position: 'relative', width, height: layout.height, transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
          <svg width={width} height={layout.height} style={{ position: 'absolute', inset: 0 }} aria-hidden>
            <defs>
              <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill={LINE} /></marker>
              <marker id="flow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill={OK} /></marker>
              <marker id="flow-no" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill={NO} /></marker>
            </defs>
            {layout.nodes.filter(node => node.phaseStart).map(node => <line key={`dv${node.phase}`} x1={12} y1={node.y - DIVIDER_H / 2} x2={width - 12} y2={node.y - DIVIDER_H / 2} stroke="#cbd5e1" strokeDasharray="4 4" />)}
            {edges}
          </svg>
          {layout.nodes.filter(node => node.phaseStart).map(node => <span key={`dl${node.phase}`} style={{ position: 'absolute', left: 16, top: node.y - DIVIDER_H / 2 - 12, height: 24, display: 'inline-flex', alignItems: 'center', padding: '0 12px', borderRadius: 12, background: '#e2e8f0', color: '#334155', fontSize: 12, fontWeight: 700 }}>{node.phase === 'APPROVAL' ? 'Giai đoạn 1' : 'Giai đoạn 2'} · {phaseLabels[node.phase]}</span>)}

          <div style={{ position: 'absolute', left: cx - 130, top: TOP, width: 260, height: START_H, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: START_H / 2, border: '1px solid #93c5fd', background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', color: '#1e3a8a', fontWeight: 700, fontSize: 14, boxShadow: '0 2px 8px #1e3a8a14' }}>
            <span style={{ width: 28, height: 28, borderRadius: 14, background: '#fff', display: 'grid', placeItems: 'center', color: '#1677ff' }}><SendOutlined /></span>Bắt đầu quy trình
          </div>
          <div style={{ position: 'absolute', left: cx - 130, top: layout.endTop, width: 260, height: END_H, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: END_H / 2, border: '1px solid #86efac', background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', color: '#166534', fontWeight: 700, fontSize: 14, boxShadow: '0 2px 8px #16653414' }}>
            <span style={{ width: 28, height: 28, borderRadius: 14, background: '#fff', display: 'grid', placeItems: 'center', color: '#16a34a' }}><CheckCircleFilled /></span>Hoàn thành quy trình
          </div>

          {pills}

          {layout.nodes.map(({ step, y }, index) => {
            const color = KIND_COLOR[step.kind] ?? '#8a94a6'
            const selected = active === step.step_key
            return <div key={step.step_key}>
              <div role="button" tabIndex={0} aria-pressed={selected} title="Bấm để xem chi tiết" aria-label={`Bước ${index + 1}: ${step.label}`} onClick={() => setActive(step.step_key)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActive(step.step_key) } }}
                style={{ position: 'absolute', left: LEFT, top: y, width: CARD_W, height: CARD_H, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '8px 16px 6px', background: '#fff', borderRadius: 12, borderTop: `4px solid ${color}`, boxShadow: selected ? `0 0 0 3px ${color}40, 0 6px 16px #0f172a1f` : '0 2px 8px #0f172a14', cursor: 'pointer', outline: 'none', transition: 'box-shadow .15s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: '100%' }}>
                  <span style={{ flex: 'none', width: 26, height: 26, borderRadius: 13, background: color, color: '#fff', fontWeight: 700, fontSize: 12, display: 'grid', placeItems: 'center' }}>{index + 1}</span>
                  <span style={{ minWidth: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', fontSize: 14, fontWeight: 700, lineHeight: 1.3, color: '#0f172a' }}>{step.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={chipStyle('#475569', '#f1f5f9')}><UserOutlined />{ROLE_LABEL[step.assignee_role] ?? step.assignee_role}</span>
                  <span style={chipStyle(color, `${color}1a`)}>{KIND_LABEL[step.kind] ?? step.kind}</span>
                  {step.due_days ? <span style={chipStyle('#1d4ed8', '#dbeafe')}><ClockCircleOutlined />{step.due_days} ngày</span> : null}
                </div>
              </div>
            </div>
          })}
        </div>
      </div>
    </div>
    </div>
    {selectedStep && <DetailPanel step={selectedStep} index={steps.indexOf(selectedStep)} details={detailsOf(selectedStep)} onClose={() => setActive(null)} />}
  </div>
}

/** Rows that describe the form / documents of a step; everything before them is general information. */
const FORM_LABELS = new Set(['Upload PDF', 'Chữ ký', 'Mẫu docx', 'Số trang form', 'Trường nhập'])

function DetailPanel({ step, index, details, onClose }: { step: WorkflowStep; index: number; details: FlowDetail[]; onClose: () => void }) {
  const color = KIND_COLOR[step.kind] ?? '#8a94a6'
  const section = (title: string, rows: FlowDetail[]) => rows.length === 0 ? null : <section style={{ padding: '14px 18px', borderTop: '1px solid #eef2f7' }}>
    <h4 style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', color: '#94a3b8' }}>{title}</h4>
    <dl style={{ margin: 0, display: 'grid', gap: 12 }}>
      {rows.map(row => <div key={row.label}>
        <dt style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>{row.label}</dt>
        <dd style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: '#0f172a', overflowWrap: 'anywhere' }}>{row.value}</dd>
      </div>)}
    </dl>
  </section>
  return <aside aria-label={`Chi tiết bước ${index + 1}`} style={{ flex: 'none', width: 360, height: '100%', overflowY: 'auto', background: '#fff', borderLeft: '1px solid #e2e8f0' }}>
    <div style={{ position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'flex-start', gap: 10, padding: '14px 14px 12px 18px', background: '#fff', borderTop: `4px solid ${color}` }}>
      <span style={{ flex: 'none', width: 28, height: 28, borderRadius: 14, background: color, color: '#fff', fontWeight: 700, fontSize: 13, display: 'grid', placeItems: 'center' }}>{index + 1}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35, color: '#0f172a' }}>{step.label}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          <span style={chipStyle('#475569', '#f1f5f9')}><UserOutlined />{ROLE_LABEL[step.assignee_role] ?? step.assignee_role}</span>
          <span style={chipStyle(color, `${color}1a`)}>{KIND_LABEL[step.kind] ?? step.kind}</span>
        </div>
      </div>
      <Button size="small" type="text" icon={<CloseOutlined />} aria-label="Đóng chi tiết" onClick={onClose} />
    </div>
    {section('Thông tin chung', details.filter(row => !FORM_LABELS.has(row.label)))}
    {section('Biểu mẫu & tài liệu', details.filter(row => FORM_LABELS.has(row.label)))}
  </aside>
}