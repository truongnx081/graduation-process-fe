import { useEffect, useRef } from 'react'
import { Button } from '../Controls'
import { ClearOutlined } from '@ant-design/icons'

const WIDTH = 640
const HEIGHT = 220

export interface SignaturePadProps {
  /** Existing signature to redraw, so the pad survives being hidden and shown again. */
  value?: string
  /** Receives a transparent PNG data URL after each stroke, or '' once cleared. */
  onChange: (png: string) => void
  disabled?: boolean
}

/** Freehand signature box (mouse, pen or touch). */
export function SignaturePad({ value, onChange, disabled }: SignaturePadProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const inked = useRef(false)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b1f4d'
    if (value) {
      const image = new Image()
      image.onload = () => { ctx.drawImage(image, 0, 0, WIDTH, HEIGHT); inked.current = true }
      image.src = value
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - rect.left) * (WIDTH / rect.width), y: (event.clientY - rect.top) * (HEIGHT / rect.height) }
  }
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = true
    const { x, y } = point(event)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y + 0.1); ctx.stroke()
  }
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = point(event)
    ctx.lineTo(x, y); ctx.stroke()
    inked.current = true
  }
  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    if (inked.current && canvas.current) onChange(canvas.current.toDataURL('image/png'))
  }
  const clear = () => {
    canvas.current?.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT)
    inked.current = false
    onChange('')
  }

  return <div>
    <div style={{ position: 'relative', border: '1px dashed #8a94a6', borderRadius: 6, background: '#fff' }}>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label="Ô ký tên"
        style={{ display: 'block', width: '100%', height: 'auto', touchAction: 'none', cursor: disabled ? 'not-allowed' : 'crosshair' }}
        onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end} />
      <span aria-hidden style={{ position: 'absolute', left: 12, bottom: 8, color: '#c3c8d1', fontSize: 12, pointerEvents: 'none' }}>Ký tên vào khung này</span>
    </div>
    <Button size="small" icon={<ClearOutlined />} style={{ marginTop: 6 }} disabled={disabled} onClick={clear}>Xóa chữ ký</Button>
  </div>
}
