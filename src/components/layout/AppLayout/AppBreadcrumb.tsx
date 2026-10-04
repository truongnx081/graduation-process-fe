import type { NavItem } from '../SideNav'
import styles from './AppBreadcrumb.module.scss'

function findTrail(items: NavItem[], key: string): string[] | undefined {
  for (const item of items) {
    const label = typeof item.label === 'string' ? item.label : item.key
    if (item.key === key || item.to === key) return [label]
    const child = findTrail(item.children || [], key)
    if (child) return [label, ...child]
  }
  return undefined
}

export function AppBreadcrumb({ items, activeKey, rootLabel }: { items: NavItem[]; activeKey: string; rootLabel: string }) {
  const trail = findTrail(items, activeKey) || findTrail(items, window.location.pathname) || []
  return <nav className={styles.breadcrumb} aria-label="Vị trí trang">
    {[rootLabel, ...trail].map((label, index) => <span key={`${index}-${label}`} className={index === trail.length ? styles.current : undefined}>
      {index > 0 && <span aria-hidden="true" className={styles.separator}>/</span>}{label}
    </span>)}
  </nav>
}
