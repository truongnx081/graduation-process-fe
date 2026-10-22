import { MinusOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons'
import { Button } from '../Controls'

/** Toolbar for HTML documents; PDF documents keep their browser-provided toolbar. */
export function DocumentToolbar({ title, summary, zoom, onZoom }: {
  title: string
  summary?: string
  zoom: number
  onZoom: (value: number) => void
}) {
  return <div className="document-view-toolbar" role="toolbar" aria-label="Công cụ đọc tài liệu">
    <FileTextOutlined />
    <span className="document-view-name" title={title}>{title}</span>
    {summary && <span className="document-view-summary">{summary}</span>}
    <div className="document-view-zoom">
      <Button type="text" size="small" icon={<MinusOutlined />} aria-label="Thu nhỏ tài liệu" disabled={zoom <= 50} onClick={() => onZoom(Math.max(50, zoom - 10))} />
      <Button type="text" size="small" aria-label="Đặt lại độ thu phóng 100%" onClick={() => onZoom(100)}>{zoom}%</Button>
      <Button type="text" size="small" icon={<PlusOutlined />} aria-label="Phóng to tài liệu" disabled={zoom >= 150} onClick={() => onZoom(Math.min(150, zoom + 10))} />
    </div>
  </div>
}
