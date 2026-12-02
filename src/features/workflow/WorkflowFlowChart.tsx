import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ZoomInOutlined, ZoomOutOutlined } from '@ant-design/icons'
import { Button, Tooltip } from '@/components/ui'
import type { WorkflowStep } from '@/services/api/workflowService'

export interface FlowDetail { label: string; value: ReactNode }
export interface Props {
  steps: WorkflowStep[]
  phaseOf: (step: WorkflowStep) => 'APPROVAL' | 'EXECUTION'
  phaseLabels: Record<'APPROVAL' | 'EXECUTION', string>
  /** Everything configured for the step, in the order it should be shown. */
  detailsOf: (step: WorkflowStep) => FlowDetail[]
  /** 'FEEDBACK' = the flow always continues; 'APPROVAL' = a rejection goes back along the reject branch. */
  reviewModeOf: (step: WorkflowStep) => 'FEEDBACK' | 'APPROVAL'
}

const NODE_W = 540
const NODE_H = 54
const GAP = 38
const HEADER = 34
const LEFT = 70
const RIGHT = 130
export const MIN_ZOOM = 0.5
export const MAX_ZOOM = 1.6
export const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100))
export const KIND_COLOR: Record<string, string> = { SUBMIT: '#1677ff', REVIEW: '#fa8c16', TASK: '#52c41a' }

export const LEGEND_TEXT = { fontSize: 12, color: '#536579' }

/** Tooltip body listing everything configured for a step. */
export function StepDetail({ step, details }: { step: WorkflowStep; details: FlowDetail[] }) {
  return <div style={{ minWidth: 240, maxWidth: 360 }}>
    <div style={{ fontWeight: 600, marginBottom: 6 }}>{step.label}</div>
    {details.map(item => <div key={item.label} style={{ display: 'flex', gap: 8, padding: '2px 0', fontSize: 12 }}>
      <span style={{ width: 110, flex: 'none', color: '#8a94a6' }}>{item.label}</span>
      <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{item.value}</span>
    </div>)}
  </div>
}
/** Chart-style legend: a swatch followed by its label, in one row. */
function Legend() {
  const swatch = (color: string) => <span style={{ width: 12, height: 12, borderRadius: 3, background: color, display: 'inline-block' }} />
  const line = (color: string, dashed: boolean) => <svg width={28} height={12} aria-hidden><line x1={1} y1={6} x2={21} y2={6} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '5 3' : undefined} /><path d="M 20 2 L 27 6 L 20 10 z" fill={color} /></svg>
  const items: { key: string; icon: ReactNode; label: string }[] = [
    { key: 'submit', icon: swatch(KIND_COLOR.SUBMIT), label: 'Nộp' },
    { key: 'review', icon: swatch(KIND_COLOR.REVIEW), label: 'Duyệt' },
    { key: 'task', icon: swatch(KIND_COLOR.TASK), label: 'Thực hiện' },
    { key: 'pass', icon: line('#52c41a', false), label: 'Đạt' },
    { key: 'back', icon: line('#f5222d', true), label: 'Chưa đạt' },
  ]
  return <ul aria-label="Chú thích" style={{ ...LEGEND_TEXT, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 20px', margin: 0, padding: 0, listStyle: 'none' }}>
    {items.map(item => <li key={item.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{item.icon}<span>{item.label}</span></li>)}
  </ul>
}

/** The process as a flow chart: steps top to bottom by stage, "pass" arrows in the middle, "not passed" loops on the right. */
export function WorkflowFlowChart({ steps, phaseOf, phaseLabels, detailsOf, reviewModeOf }: Props) {
  const [active, setActive] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const viewport = useRef<HTMLDivElement>(null)
  // Ctrl + mouse wheel zooms the chart instead of the whole page (needs a non-passive listener).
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
    let y = 0
    let phase: string | null = null
    const nodes = steps.map(step => {
      const current = phaseOf(step)
      if (current !== phase) { phase = current; y += HEADER }
      const node = { step, y, phase: current }
      y += NODE_H + GAP
      return node
    })
    return { nodes, height: y + 40 }
  }, [steps, phaseOf])
  const at = (key: string) => layout.nodes.findIndex(node => node.step.step_key === key)
  const cx = LEFT + NODE_W / 2
  const mid = (index: number) => layout.nodes[index].y + NODE_H / 2
  const width = LEFT + NODE_W + RIGHT

  const edges: ReactNode[] = []
  layout.nodes.forEach(({ step }, index) => {
    const nextKey = step.next_key || steps[index + 1]?.step_key || 'end'
    const target = nextKey === 'end' ? -1 : at(nextKey)
    const from = layout.nodes[index].y + NODE_H
    if (target === index + 1) {
      edges.push(<line key={`n${index}`} x1={cx} y1={from} x2={cx} y2={layout.nodes[target].y - 2} stroke="#52c41a" strokeWidth={2} markerEnd="url(#arrow-ok)" />)
    } else if (target >= 0) {
      // A jump: leave from the left edge and come back in to the target from the left.
      const x = LEFT - 28
      edges.push(<path key={`n${index}`} d={`M ${LEFT} ${mid(index)} H ${x} V ${mid(target)} H ${LEFT - 2}`} fill="none" stroke="#52c41a" strokeWidth={2} markerEnd="url(#arrow-ok)" />)
    } else {
      edges.push(<line key={`n${index}`} x1={cx} y1={from} x2={cx} y2={from + GAP - 6} stroke="#52c41a" strokeWidth={2} markerEnd="url(#arrow-ok)" />)
    }
    if (step.kind === 'REVIEW' && step.reject_key && reviewModeOf(step) === 'APPROVAL') {
      const back = at(step.reject_key)
      if (back >= 0) {
        const xr = LEFT + NODE_W
        const bulge = xr + 36 + Math.min(Math.abs(index - back), 6) * 8
        edges.push(<path key={`r${index}`} d={`M ${xr} ${mid(index)} H ${bulge} V ${mid(back)} H ${xr + 2}`} fill="none" stroke="#f5222d" strokeWidth={1.8} strokeDasharray="6 4" markerEnd="url(#arrow-no)" />)
      }
    }
  })

  const bands = (['APPROVAL', 'EXECUTION'] as const).flatMap(phase => {
    const inPhase = layout.nodes.filter(node => node.phase === phase)
    if (inPhase.length === 0) return []
    return [{ phase, top: inPhase[0].y - HEADER, bottom: inPhase[inPhase.length - 1].y + NODE_H + GAP / 2 }]
  })

  const detail = (step: WorkflowStep) => <StepDetail step={step} details={detailsOf(step)} />

  return <div style={{ width: '100%', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}><Legend /></div>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 4 }} role="group" aria-label="Thu phóng">
          <Button size="small" icon={<ZoomOutOutlined />} aria-label="Thu nhỏ" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom(current => clampZoom(current - 0.1))} />
          <Button size="small" aria-label="Về 100%" style={{ minWidth: 52 }} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</Button>
          <Button size="small" icon={<ZoomInOutlined />} aria-label="Phóng to" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom(current => clampZoom(current + 0.1))} />
        </div>
      </div>
      <div ref={viewport} style={{ overflow: 'auto', maxHeight: '66vh' }}>
      <div style={{ width: width * zoom, height: layout.height * zoom, margin: '0 auto' }}>
      <div style={{ position: 'relative', width, height: layout.height, transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
        <svg width={width} height={layout.height} style={{ position: 'absolute', inset: 0 }} aria-hidden>
          <defs>
            <marker id="arrow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#52c41a" /></marker>
            <marker id="arrow-no" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#f5222d" /></marker>
          </defs>
          {bands.map(band => <g key={band.phase}>
            <rect x={6} y={band.top} width={width - 12} height={band.bottom - band.top} rx={10} fill={band.phase === 'APPROVAL' ? '#f5f9ff' : '#f6fbf4'} stroke={band.phase === 'APPROVAL' ? '#d6e4ff' : '#d9f0d0'} />
            <text x={18} y={band.top + 22} fontSize={13} fontWeight={600} fill="#536579">{band.phase === 'APPROVAL' ? 'Giai đoạn 1' : 'Giai đoạn 2'} · {phaseLabels[band.phase]}</text>
          </g>)}
          {edges}
        </svg>
        {layout.nodes.map(({ step, y }, index) => <Tooltip key={step.step_key} placement="right" trigger={['hover', 'click', 'focus']} color="#fff" styles={{ container: { color: '#1f2d3d', padding: 12 } }} title={detail(step)}>
          <Button type="text" onClick={() => setActive(step.step_key)} aria-label={`Bước ${index + 1}: ${step.label}`}
            style={{ position: 'absolute', left: LEFT, top: y, width: NODE_W, height: NODE_H, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', textAlign: 'left', cursor: 'pointer', background: '#fff', borderRadius: 10, whiteSpace: 'normal', border: `2px solid ${active === step.step_key ? '#1677ff' : '#d9dee5'}`, borderLeft: `6px solid ${KIND_COLOR[step.kind] ?? '#8a94a6'}`, boxShadow: active === step.step_key ? '0 0 0 3px #1677ff22' : '0 1px 2px #0001' }}>
            <span style={{ flex: 'none', width: 26, height: 26, borderRadius: 13, background: '#eef2f7', color: '#536579', fontWeight: 600, fontSize: 12, display: 'grid', placeItems: 'center' }}>{index + 1}</span>
            <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', fontSize: 13, lineHeight: 1.3 }}>{step.label}</span>
          </Button>
        </Tooltip>)}
      </div>
      </div>
      </div>
  </div>
}
