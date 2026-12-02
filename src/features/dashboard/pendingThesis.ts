const KEY = 'dashboard:open-thesis'
const OPTS_KEY = 'dashboard:open-thesis-opts'

export interface ThesisOpenOptions { tab?: 'notes'; audience?: 'STUDENT' | 'LECTURER' | 'FACULTY'; draft?: string }

/** Dashboard hands the chosen thesis to the target page, which opens its detail on mount. */
export const queueThesisOpen = (id: string, options?: ThesisOpenOptions) => {
  sessionStorage.setItem(KEY, id)
  if (options) sessionStorage.setItem(OPTS_KEY, JSON.stringify(options))
  else sessionStorage.removeItem(OPTS_KEY)
}

export function takeQueuedThesis(): string | null {
  const id = sessionStorage.getItem(KEY)
  if (id) sessionStorage.removeItem(KEY)
  return id
}

export function takeQueuedOptions(): ThesisOpenOptions | null {
  const raw = sessionStorage.getItem(OPTS_KEY)
  sessionStorage.removeItem(OPTS_KEY)
  try { return raw ? JSON.parse(raw) as ThesisOpenOptions : null } catch { return null }
}
