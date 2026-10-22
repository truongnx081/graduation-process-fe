import type { CardProps, TabsProps } from 'antd'
import { Card, Tabs } from '../Controls'
import styles from './ManagementContainers.module.scss'

/** Pass available workspace height through a card to its grid or tabs. */
export function ManagementCard({ className = '', ...props }: CardProps) {
  return <Card {...props} className={`${styles.card} ${className}`} />
}

/** Active panes fill the workspace; the grid owns scrolling and its footer. */
export function ManagementTabs({ className = '', ...props }: TabsProps) {
  return <Tabs {...props} className={`${styles.tabs} ${className}`} />
}
