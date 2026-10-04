import type { ReactNode } from 'react'
import styles from './SimpleTableText.module.scss'

export type SimpleTableTextVariant =
  | 'default'
  | 'strong'
  | 'muted'
  | 'code'
  | 'path'
  | 'success'
  | 'inactive'

export interface SimpleTableTextProps {
  children?: ReactNode
  variant?: SimpleTableTextVariant
  block?: boolean
  emptyText?: ReactNode
}

export function SimpleTableText({
  children,
  variant = 'default',
  block = false,
  emptyText = 'Chưa có',
}: SimpleTableTextProps) {
  const isEmpty = children === undefined || children === null || children === ''
  const Tag = block ? 'div' : 'span'

  return (
    <Tag className={`${styles.text} ${styles[variant]}`}>
      {isEmpty ? emptyText : children}
    </Tag>
  )
}
