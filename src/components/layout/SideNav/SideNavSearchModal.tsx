import type { FC, ReactNode } from 'react'
import { useState, useEffect, useMemo } from 'react'
import { Modal, Input, Empty, Tag } from '@/components/ui'
import { MagnifyingGlass, ArrowRight, Compass } from '@phosphor-icons/react'
import styles from './SideNav.module.scss'

export interface SideNavSearchEntry {
  key: string
  to?: string
  label: ReactNode
  breadcrumb: string
  permissionCode?: string
}

export interface SideNavSearchModalProps {
  open: boolean
  entries: SideNavSearchEntry[]
  sidebarWidth?: number
  onClose: () => void
  onSelect: (key: string, to?: string) => void
}

export const SideNavSearchModal: FC<SideNavSearchModalProps> = ({
  open,
  entries,
  onClose,
  onSelect,
}) => {
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (open) {
      setSearchTerm('')
    }
  }, [open])

  // Global hotkey: Ctrl+K or Cmd+K to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) {
          onClose()
        }
      }
      if (e.key === 'Escape' && open) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const filteredEntries = useMemo(() => {
    if (!searchTerm.trim()) {
      return entries.slice(0, 15) // Show top 15 entries when empty
    }
    const lower = searchTerm.toLowerCase().trim()
    return entries.filter((item) => {
      const labelStr = typeof item.label === 'string' ? item.label : ''
      return (
        labelStr.toLowerCase().includes(lower) ||
        item.breadcrumb.toLowerCase().includes(lower) ||
        item.key.toLowerCase().includes(lower) ||
        (item.to && item.to.toLowerCase().includes(lower))
      )
    })
  }, [entries, searchTerm])

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title={null}
      closable={false}
      width={560}
      centered
      destroyOnClose
      styles={{
        body: {
          padding: 20,
        },
      }}
    >
      <div className={styles.searchModalContent}>
        <div className={styles.searchHeader}>
          <Input
            autoFocus
            size="large"
            placeholder="Tìm kiếm chức năng, menu hoặc URL... (nhập tên hoặc đường dẫn)"
            prefix={<MagnifyingGlass size={20} color="#0051d5" style={{ marginRight: 6 }} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
            allowClear
          />
        </div>

        <div className={styles.searchList}>
          {filteredEntries.length === 0 ? (
            <div style={{ padding: '32px 0' }}>
              <Empty description="Không tìm thấy trang hoặc chức năng phù hợp" />
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const displayLabel = typeof entry.label === 'string' ? entry.label : entry.key
              return (
                <div
                  key={entry.key}
                  className={styles.searchItem}
                  onClick={() => {
                    onSelect(entry.key, entry.to)
                    onClose()
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div className={styles.searchItemLabel}>
                      {displayLabel}
                    </div>
                    <div className={styles.searchItemBreadcrumb}>
                      {entry.breadcrumb}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {entry.to ? (
                      <span className={styles.searchItemTag}>{entry.to}</span>
                    ) : (
                      <Tag color="blue" style={{ borderRadius: 6, margin: 0 }}>
                        {entry.key}
                      </Tag>
                    )}
                    <ArrowRight size={14} color="#94a3b8" />
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 10,
            borderTop: '1px solid #f1f5f9',
            fontSize: 12,
            color: '#64748b',
          }}
        >
          <span>
            <Compass size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
            Nhấn <Tag style={{ fontSize: 11, padding: '0 4px', margin: '0 2px' }}>Enter</Tag> hoặc click để điều hướng
          </span>
          <span>
            <Tag style={{ fontSize: 11, padding: '0 4px', margin: '0 2px' }}>Esc</Tag> để đóng
          </span>
        </div>
      </div>
    </Modal>
  )
}
