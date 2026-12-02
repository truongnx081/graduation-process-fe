import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ZoomInOutlined, ZoomOutOutlined } from '@ant-design/icons'
import { Button, Tooltip } from '@/components/ui'
import type { WorkflowStep } from '@/services/api/workflowService'
import { KIND_COLOR, LEGEND_TEXT, MAX_ZOOM, MIN_ZOOM, StepDetail, clampZoom, type Props } from './WorkflowFlowChart'

const NODE_W = 420
const NODE_H = 60
const DIAMOND_H = 84
const GAP = 44
const HEADER = 34
const TOP = 56
const LEFT = 70
const RIGHT = 130
const EVENT_R = 14
const OK = '#52c41a'
const NO = '#f5222d'

function Legend() {
  const icon = (shape: ReactNode) => <svg width={28} height={18} aria-hidden>{shape}</svg>
  const arrow = (color: string, dashed: boolean) => <svg width={28} height={12} aria-hidden><line x1={1} y1={6} x2={21} y2={6} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '5 3' : undefined} /><path d="M 20 2 L 27 6 L 20 10 z" fill={color} /></svg>
  const items: { key: string; icon: ReactNode; label: string }[] = [
    { key: 'event', icon: icon(<circle cx={14} cy={9} r={7} fill="#fff" stroke="#8a94a6" strokeWidth={2} />), label: 'Bắt đầu / Kết thúc' },
    { key: 'process', icon: icon(<rect x={2} y={3} width={24} height={12} rx={4} fill="#fff" stroke="#1677ff" strokeWidth={2} />), label: 'Xử lý (đi qua)' },
    { key: 'decision', icon: icon(<polygon points="14,1 27,9 14,17 1,9" fill="#fff" stroke="#fa8c16" strokeWidth={2} />), label: 'Duyệt (đạt / chưa đạt)' },
    { key: 'pass', icon: arrow(OK, false), label: 'Đạt' },
    { key: 'back', icon: arrow(NO, true), label: 'Chưa đạt' },
  ]
  return <ul aria-label="Chú thích" style={{ ...LEGEND_TEXT, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 20px', margin: 0, padding: 0, listStyle: 'none' }}>
    {items.map(item => <li key={item.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{item.icon}<span>{item.label}</span></li>)}
  </ul>
}

/** BPMN-style notation: rounded rectangles for steps that simply pass through, diamonds for steps that decide pass / not pass. */
export function BpmnFlowChart({ steps, phaseOf, phaseLabels, detailsOf, reviewModeOf }: Props) {
  const [active, setActive] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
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
    let y = TOP
    let phase: string | null = null
    const nodes = steps.map(step => {
      const current = phaseOf(step)
      if (current !== phase) { phase = current; y += HEADER }
      const node = { step, y, phase: current, decision: step.kind === 'REVIEW' && reviewModeOf(step) === 'APPROVAL' }
      y += (node.decision ? DIAMOND_H : NODE_H) + GAP
      return node
    })
    return { nodes, endCy: y + EVENT_R, height: y + EVENT_R * 2 + 16 }
  }, [steps, phaseOf, reviewModeOf])

  const at = (key: string) => layout.nodes.findIndex(node => node.step.step_key === key)
  const cx = LEFT + NODE_W / 2
  const heightOf = (index: number) => layout.nodes[index].decision ? DIAMOND_H : NODE_H
  const mid = (index: number) => layout.nodes[index].y + heightOf(index) / 2
  const leftX = () => LEFT
  const rightX = () => LEFT + NODE_W
  const width = LEFT + NODE_W + RIGHT
  const startCy = TOP - 34

  const edges: ReactNode[] = []
  if (layout.nodes.length > 0) {
    edges.push(<line key="start" x1={cx} y1={startCy + EVENT_R} x2={cx} y2={layout.nodes[0].y - 2} stroke={OK} strokeWidth={2} markerEnd="url(#bpmn-ok)" />)
  }
  layout.nodes.forEach(({ step, y, decision }, index) => {
    const nextKey = step.next_key || steps[index + 1]?.step_key || 'end'
    const target = nextKey === 'end' ? -1 : at(nextKey)
    const bottom = y + heightOf(index)
    if (target === index + 1) {
      edges.push(<line key={`n${index}`} x1={cx} y1={bottom} x2={cx} y2={layout.nodes[target].y - 2} stroke={OK} strokeWidth={2} markerEnd="url(#bpmn-ok)" />)
      if (decision) edges.push(<text key={`l${index}`} x={cx + 8} y={bottom + GAP / 2 + 4} fontSize={11} fill={OK}>Đạt</text>)
    } else if (target >= 0) {
      const x = LEFT - 28
      edges.push(<path key={`n${index}`} d={`M ${leftX()} ${mid(index)} H ${x} V ${mid(target)} H ${leftX() - 2}`} fill="none" stroke={OK} strokeWidth={2} markerEnd="url(#bpmn-ok)" />)
    } else if (index === layout.nodes.length - 1) {
      edges.push(<line key={`n${index}`} x1={cx} y1={bottom} x2={cx} y2={layout.endCy - EVENT_R - 2} stroke={OK} strokeWidth={2} markerEnd="url(#bpmn-ok)" />)
      if (decision) edges.push(<text key={`l${index}`} x={cx + 8} y={bottom + GAP / 2 + 4} fontSize={11} fill={OK}>Đạt</text>)
    } else {
      const x = LEFT - 28
      edges.push(<path key={`n${index}`} d={`M ${leftX()} ${mid(index)} H ${x} V ${layout.endCy} H ${cx - EVENT_R - 2}`} fill="none" stroke={OK} strokeWidth={2} markerEnd="url(#bpmn-ok)" />)
    }
    if (decision && step.reject_key) {
      const back = at(step.reject_key)
      if (back >= 0) {
        const xr = rightX()
        const bulge = LEFT + NODE_W + 36 + Math.min(Math.abs(index - back), 6) * 8
        edges.push(<path key={`r${index}`} d={`M ${xr} ${mid(index)} H ${bulge} V ${mid(back)} H ${rightX() + 2}`} fill="none" stroke={NO} strokeWidth={1.8} strokeDasharray="6 4" markerEnd="url(#bpmn-no)" />)
        edges.push(<text key={`rl${index}`} x={xr + 8} y={mid(index) - 6} fontSize={11} fill={NO}>Chưa đạt</text>)
      }
    }
  })

  const bands = (['APPROVAL', 'EXECUTION'] as const).flatMap(phase => {
    const inPhase = layout.nodes.filter(node => node.phase === phase)
    if (inPhase.length === 0) return []
    return [{ phase, top: inPhase[0].y - HEADER, bottom: inPhase[inPhase.length - 1].y + (inPhase[inPhase.length - 1].decision ? DIAMOND_H : NODE_H) + GAP / 2 }]
  })

  const shape = ({ step, y, decision }: (typeof layout.nodes)[number]) => {
    const stroke = active === step.step_key ? '#1677ff' : KIND_COLOR[step.kind] ?? '#8a94a6'
    const strokeWidth = active === step.step_key ? 3 : 2
    if (decision) return <polygon key={step.step_key} points={`${cx},${y} ${LEFT + NODE_W},${y + DIAMOND_H / 2} ${cx},${y + DIAMOND_H} ${LEFT},${y + DIAMOND_H / 2}`} fill="#fff" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    return <rect key={step.step_key} x={LEFT} y={y} width={NODE_W} height={NODE_H} rx={16} fill="#fff" stroke={stroke} strokeWidth={strokeWidth} />
  }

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
              <marker id="bpmn-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill={OK} /></marker>
              <marker id="bpmn-no" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill={NO} /></marker>
            </defs>
            {bands.map(band => <g key={band.phase}>
              <rect x={6} y={band.top} width={width - 12} height={band.bottom - band.top} rx={10} fill={band.phase === 'APPROVAL' ? '#f5f9ff' : '#f6fbf4'} stroke={band.phase === 'APPROVAL' ? '#d6e4ff' : '#d9f0d0'} />
              <text x={18} y={band.top + 22} fontSize={13} fontWeight={600} fill="#536579">{band.phase === 'APPROVAL' ? 'Giai đoạn 1' : 'Giai đoạn 2'} · {phaseLabels[band.phase]}</text>
            </g>)}
            {edges}
            <circle cx={cx} cy={startCy} r={EVENT_R} fill="#fff" stroke="#8a94a6" strokeWidth={2} />
            <text x={cx + EVENT_R + 8} y={startCy + 4} fontSize={12} fill="#536579">Bắt đầu</text>
            <circle cx={cx} cy={layout.endCy} r={EVENT_R} fill="#fff" stroke="#434343" strokeWidth={4} />
            <text x={cx + EVENT_R + 8} y={layout.endCy + 4} fontSize={12} fill="#536579">Kết thúc</text>
            {layout.nodes.map(shape)}
          </svg>
          {layout.nodes.map(({ step, y, decision }, index) => <Tooltip key={step.step_key} placement="right" trigger={['hover', 'click', 'focus']} color="#fff" styles={{ container: { color: '#1f2d3d', padding: 12 } }} title={<StepDetail step={step} details={detailsOf(step)} />}>
            <div role="button" tabIndex={0} aria-label={`Bước ${index + 1}: ${step.label}`} onClick={() => setActive(step.step_key)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActive(step.step_key) } }}
              style={{ position: 'absolute', left: LEFT, top: y, width: NODE_W, height: decision ? DIAMOND_H : NODE_H, display: 'flex', alignItems: 'center', gap: 8, padding: `0 ${decision ? 90 : 18}px`, cursor: 'pointer', outline: 'none' }}>
              <span style={{ flex: 'none', width: 26, height: 26, borderRadius: 13, background: '#eef2f7', color: '#536579', fontWeight: 600, fontSize: 12, display: 'grid', placeItems: 'center' }}>{index + 1}</span>
              <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', fontSize: 13, lineHeight: 1.3, textAlign: 'center' }}>{step.label}</span>
            </div>
          </Tooltip>)}
        </div>
      </div>
    </div>
  </div>
}
