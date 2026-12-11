import DOMPurify from 'dompurify'
import styles from './EmailPreview.module.scss'

/** Preserve the server email layout inside an isolated, non-interactive document. */
export function EmailPreview({ html }: { html: string }) {
  const safeHtml = DOMPurify.sanitize(html, {
    WHOLE_DOCUMENT: true,
    FORBID_TAGS: ['script', 'iframe', 'form', 'input', 'button', 'link', 'meta', 'base', 'object', 'embed'],
  })
  const source = safeHtml.replace(/<head>/i, `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><style>a { pointer-events: none; }</style>`)
  return <iframe title="Nội dung email" className={styles.preview} sandbox="" referrerPolicy="no-referrer" srcDoc={source} />
}
