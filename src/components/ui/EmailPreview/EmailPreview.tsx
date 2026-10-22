import DOMPurify from 'dompurify'
import styles from './EmailPreview.module.scss'

/** Render email content without an iframe, scripts or document-wide styles. */
export function EmailPreview({ html }: { html: string }) {
  const safeHtml = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'script', 'iframe', 'form', 'input', 'button', 'link', 'meta'], FORBID_ATTR: ['style', 'id', 'class'] })
  return <section aria-label="Nội dung email" className={styles.preview}
    onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault() }}
    dangerouslySetInnerHTML={{ __html: safeHtml }} />
}
