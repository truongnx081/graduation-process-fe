import { diffWords } from 'diff'

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const normalise = (value: string | null) => (value || '').replace(/\s+/g, ' ').trim()
const blocksOf = (html: string) => [...new DOMParser().parseFromString(html, 'text/html').body.children] as HTMLElement[]
const keyOf = (block: HTMLElement) => `${block.tagName}|${normalise(block.textContent)}`
/** Blocks whose text can be diffed word by word; lists and tables are shown as removed/added as a whole. */
const TEXT_BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'])

type Op = { type: 'same' | 'del' | 'ins'; block: HTMLElement }

/** Longest-common-subsequence over blocks, so unchanged paragraphs stay aligned. */
function align(before: HTMLElement[], after: HTMLElement[]): Op[] {
  const a = before.map(keyOf), b = after.map(keyOf)
  const table: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  const ops: Op[] = []
  let i = 0, j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { ops.push({ type: 'same', block: after[j] }); i++; j++ }
    else if (table[i + 1][j] >= table[i][j + 1]) ops.push({ type: 'del', block: before[i++] })
    else ops.push({ type: 'ins', block: after[j++] })
  }
  while (i < a.length) ops.push({ type: 'del', block: before[i++] })
  while (j < b.length) ops.push({ type: 'ins', block: after[j++] })
  return ops
}

function wordDiff(oldBlock: HTMLElement, newBlock: HTMLElement): string {
  const tag = newBlock.tagName.toLowerCase()
  const inner = diffWords(normalise(oldBlock.textContent), normalise(newBlock.textContent)).map(part => {
    const text = escapeHtml(part.value)
    return part.added ? `<ins>${text}</ins>` : part.removed ? `<del>${text}</del>` : text
  }).join('')
  return `<${tag} class="diffMod">${inner}</${tag}>`
}

/** HTML of `after` with changes against `before` marked: <ins>/<del> inside edited text, green/red blocks otherwise. */
export function diffHtml(before: string, after: string): string {
  const ops = align(blocksOf(before), blocksOf(after))
  const out: string[] = []
  for (let k = 0; k < ops.length;) {
    if (ops[k].type === 'same') { out.push(ops[k].block.outerHTML); k++; continue }
    const removed: HTMLElement[] = [], added: HTMLElement[] = []
    while (k < ops.length && ops[k].type !== 'same') { (ops[k].type === 'del' ? removed : added).push(ops[k].block); k++ }
    const pairs = Math.min(removed.length, added.length)
    for (let p = 0; p < pairs; p++) {
      const [oldBlock, newBlock] = [removed[p], added[p]]
      if (oldBlock.tagName === newBlock.tagName && TEXT_BLOCKS.has(newBlock.tagName)) out.push(wordDiff(oldBlock, newBlock))
      else { out.push(`<div class="diffDel">${oldBlock.outerHTML}</div>`, `<div class="diffIns">${newBlock.outerHTML}</div>`) }
    }
    removed.slice(pairs).forEach(block => out.push(`<div class="diffDel">${block.outerHTML}</div>`))
    added.slice(pairs).forEach(block => out.push(`<div class="diffIns">${block.outerHTML}</div>`))
  }
  return out.join('')
}
