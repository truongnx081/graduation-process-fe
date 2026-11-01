import { useEffect } from 'react'
import { Button, Divider, Space, Tooltip } from '../Controls'
import { BoldOutlined, ItalicOutlined, OrderedListOutlined, RedoOutlined, TableOutlined, UndoOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import DOMPurify from 'dompurify'
import styles from './RichTextEditor.module.scss'

export interface RichTextEditorProps {
  value?: string
  onChange?: (html: string) => void
  placeholder?: string
  disabled?: boolean
}

const EMPTY = '<p></p>'

/** Jira-style description editor: headings, bullet/numbered lists and tables. Value is HTML. */
export function RichTextEditor({ value, onChange, placeholder, disabled }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit, Table.configure({ resizable: false }), TableRow, TableHeader, TableCell, Placeholder.configure({ placeholder })],
    content: value || EMPTY,
    editable: !disabled,
    onUpdate: ({ editor: e }) => onChange?.(e.isEmpty ? '' : e.getHTML()),
  })
  useEffect(() => { editor?.setEditable(!disabled, false) }, [editor, disabled])
  useEffect(() => {
    if (editor && (value || '') !== (editor.isEmpty ? '' : editor.getHTML())) editor.commands.setContent(value || EMPTY, { emitUpdate: false })
  }, [editor, value])
  if (!editor) return null
  const inTable = editor.isActive('table')
  const tool = (title: string, icon: React.ReactNode, run: () => void, active = false, off = false) =>
    <Tooltip title={title}><Button size="small" type={active ? 'primary' : 'text'} icon={icon} disabled={disabled || off} aria-label={title} onMouseDown={e => e.preventDefault()} onClick={run} /></Tooltip>
  return (
    <div className={styles.editor} data-disabled={disabled || undefined}>
      <Space className={styles.toolbar} size={2} wrap>
        {tool('Hoàn tác', <UndoOutlined />, () => editor.chain().focus().undo().run(), false, !editor.can().undo())}
        {tool('Làm lại', <RedoOutlined />, () => editor.chain().focus().redo().run(), false, !editor.can().redo())}
        <Divider orientation="vertical" />
        {tool('Tiêu đề lớn (mục)', <b>H2</b>, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 }))}
        {tool('Tiêu đề nhỏ (mục con)', <b>H3</b>, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 }))}
        {tool('In đậm', <BoldOutlined />, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {tool('In nghiêng', <ItalicOutlined />, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        <Divider orientation="vertical" />
        {tool('Danh sách dấu đầu dòng', <UnorderedListOutlined />, () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {tool('Danh sách đánh số', <OrderedListOutlined />, () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
        <Divider orientation="vertical" />
        {tool('Chèn bảng 3×3', <TableOutlined />, () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), false, inTable)}
        {inTable && <>
          <Button size="small" type="text" disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().addRowAfter().run()}>+ Hàng</Button>
          <Button size="small" type="text" disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Cột</Button>
          <Button size="small" type="text" disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().deleteRow().run()}>− Hàng</Button>
          <Button size="small" type="text" disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().deleteColumn().run()}>− Cột</Button>
          <Button size="small" type="text" danger disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => editor.chain().focus().deleteTable().run()}>Xóa bảng</Button>
        </>}
      </Space>
      <EditorContent editor={editor} className={styles.content} />
    </div>
  )
}

/** Read-only render of stored description HTML (sanitised). Plain text from older records is kept as-is. */
export function RichTextView({ html }: { html?: string }) {
  if (!html) return null
  const looksHtml = /<\/?(p|ul|ol|li|table|h\d|strong|em|br)\b/i.test(html)
  if (!looksHtml) return <div className={styles.view} style={{ whiteSpace: 'pre-wrap' }}>{html}</div>
  return <div className={styles.view} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
}
