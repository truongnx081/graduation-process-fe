import { useCallback, useState } from 'react'

/** Keeps dashboard filters in the query string so a filtered view can be bookmarked or shared. */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const read = () => {
    const params = new URLSearchParams(window.location.search)
    return Object.fromEntries(keys.map(k => [k, params.get(k) ?? ''])) as Record<K, string>
  }
  const [values, setValues] = useState<Record<K, string>>(read)

  const set = useCallback((patch: Partial<Record<K, string>>) => {
    setValues(prev => {
      const next = { ...prev, ...patch }
      const params = new URLSearchParams(window.location.search)
      for (const k of keys) { if (next[k]) params.set(k, next[k]); else params.delete(k) }
      const qs = params.toString()
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`)
      return next
    })
  }, [keys])

  return [values, set] as const
}
