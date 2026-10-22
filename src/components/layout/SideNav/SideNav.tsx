import { Button } from '@/components/ui'
import type { FC, Key } from 'react'
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Layout, Menu, Tooltip } from '@/components/ui'
import type { MenuProps } from 'antd'
import {
  MagnifyingGlass,
  SidebarSimple,
  GraduationCap,
  UserGear,
  ChalkboardTeacher,
  Student,
  UsersThree,
} from '@phosphor-icons/react'
import { SideNavSearchModal, type SideNavSearchEntry } from './SideNavSearchModal'
import styles from './SideNav.module.scss'

const { Sider } = Layout
export const SIDER_WIDTH = 334
export const RAIL_WIDTH = 86
export const PANEL_WIDTH = 248

export interface NavItem {
  key: string
  icon?: ReactNode
  label?: ReactNode
  children?: NavItem[]
  disabled?: boolean
  to?: string
  permissionCode?: string
}

function childrenOf(item: NavItem | undefined): NavItem[] {
  return item?.children ?? []
}

function containsPath(items: NavItem[], pathOrKey: string): boolean {
  return items.some(
    (item) =>
      item.key === pathOrKey ||
      item.to === pathOrKey ||
      containsPath(childrenOf(item), pathOrKey)
  )
}

function findActiveTopKey(items: NavItem[], pathOrKey: string): string | undefined {
  const match = items.find(
    (item) =>
      item.key === pathOrKey ||
      item.to === pathOrKey ||
      containsPath(childrenOf(item), pathOrKey)
  )
  return match?.key
}

function findItemDeep(items: NavItem[], key: Key): NavItem | undefined {
  for (const item of items) {
    if (String(item.key) === String(key)) return item
    const childMatch = findItemDeep(childrenOf(item), key)
    if (childMatch) return childMatch
  }
  return undefined
}

function flattenSearchable(items: NavItem[], trail: string[] = []): SideNavSearchEntry[] {
  const result: SideNavSearchEntry[] = []
  for (const item of items) {
    const label = typeof item.label === 'string' ? item.label : item.key
    // Any clickable leaf item
    const children = childrenOf(item)
    if (children.length === 0) {
      result.push({
        key: item.key,
        to: item.to || (item.key.startsWith('/') ? item.key : `/${item.key}`),
        label,
        breadcrumb: [...trail, label].join(' > '),
        permissionCode: item.permissionCode,
      })
    } else {
      result.push(...flattenSearchable(children, [...trail, label]))
    }
  }
  return result
}

/**
 * RailNavIcon: Icon + short label stacked for the collapsed rail.
 */
function RailNavIcon({ icon, label }: { icon: ReactNode; label: ReactNode }) {
  const resizedIcon = isValidElement<{ size?: number }>(icon)
    ? cloneElement(icon, { size: 20 })
    : icon
  const isSingleWord = typeof label === 'string' && !label.includes(' ')

  return (
    <span className="rail-nav-icon">
      <span className="rail-nav-icon__box">{resizedIcon}</span>
      <span
        className={`rail-nav-icon__label ${isSingleWord ? 'rail-nav-icon__label--single-word' : ''}`}
      >
        {label}
      </span>
    </span>
  )
}

export interface SideNavProps {
  collapsed: boolean
  onCollapse: (collapsed: boolean) => void
  items?: NavItem[]
  activeKey?: string
  onSelect?: (key: string, to?: string) => void
  brandTitle?: string
  brandSubtitle?: string
  currentRole?: string
  currentUser?: {
    fullName?: string
    username?: string
    role?: string
  } | null
  extraBottom?: ReactNode
}

export const SideNav: FC<SideNavProps> = ({
  collapsed,
  onCollapse,
  items = [],
  activeKey: propActiveKey,
  onSelect,
  brandTitle = 'EduPortal DATN',
  brandSubtitle = 'Quản lý Đồ Án Tốt Nghiệp',
  currentRole = 'ADMIN',
  currentUser,
  extraBottom,
}) => {
  const [logoHovered, setLogoHovered] = useState(false)
  const [manualActiveKey, setManualActiveKey] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    if (collapsed) setLogoHovered(false)
  }, [collapsed])

  // When active prop changes from outside, reset manual active key
  useEffect(() => {
    if (propActiveKey) {
      setManualActiveKey(null)
    }
  }, [propActiveKey])

  const routeActiveKey = useMemo(
    () => (propActiveKey ? findActiveTopKey(items, propActiveKey) : undefined),
    [items, propActiveKey]
  )

  const activeTopKey = manualActiveKey ?? routeActiveKey ?? (items.length > 0 ? items[0].key : undefined)

  const activeTopItem = useMemo(
    () => items.find((item) => item.key === activeTopKey),
    [items, activeTopKey]
  )

  const activeChildren = childrenOf(activeTopItem)
  const activeLabel = activeTopItem?.label

  // Rail items:
  // When collapsed: preserve children so antd's popup menu previews the items on hover
  // When expanded: strip children so clicking a rail item switches the side panel instead of opening a popup
  const railItems = useMemo(
    () =>
      collapsed
        ? items.map((item) => {
            const children = childrenOf(item)
            const railItem = {
              key: item.key,
              icon: <RailNavIcon icon={item.icon} label={item.label} />,
              title: typeof item.label === 'string' ? item.label : String(item.key),
              disabled: item.disabled,
            }
            if (children.length === 0) return railItem
            return {
              ...railItem,
              popupClassName: 'sidenav-panel-menu',
              popupOffset: [0, 8] as [number, number],
              children: [
                {
                  key: `${item.key}__group`,
                  type: 'group' as const,
                  label: item.label,
                  children: children.map((c) => ({
                    key: c.key,
                    label: c.label,
                    icon: c.icon,
                    disabled: c.disabled,
                  })),
                },
              ],
            }
          })
        : items.map((item) => ({
            key: item.key,
            icon: <RailNavIcon icon={item.icon} label={item.label} />,
            disabled: item.disabled,
          })),
    [items, collapsed]
  )

  const searchEntries = useMemo<SideNavSearchEntry[]>(
    () => flattenSearchable(items),
    [items]
  )

  const railScrollRef = useRef<HTMLDivElement>(null)
  const [railShadowBottom, setRailShadowBottom] = useState(false)

  const updateRailShadow = useCallback(() => {
    const el = railScrollRef.current
    if (!el) return
    setRailShadowBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 1)
  }, [])

  useEffect(() => {
    updateRailShadow()
    const el = railScrollRef.current
    if (!el) return
    const resizeObserver = new ResizeObserver(updateRailShadow)
    resizeObserver.observe(el)
    return () => resizeObserver.disconnect()
  }, [updateRailShadow, items])

  const handleSelect = (key: string, to?: string) => {
    if (onSelect) {
      onSelect(key, to)
    }
  }

  const handleRailClick: MenuProps['onClick'] = ({ key }) => {
    const original = findItemDeep(items, key)
    if (!original) return

    if (childrenOf(original).length > 0) {
      setManualActiveKey(key)
      if (collapsed) {
        onCollapse(false)
      }
      return
    }

    handleSelect(key, original.to)
  }

  const handlePanelClick: MenuProps['onClick'] = ({ key }) => {
    const item = findItemDeep(items, key)
    handleSelect(key, item?.to)
  }

  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case 'ADMIN': return <UserGear size={22} color="#0051d5" />
      case 'FACULTY_STAFF': return <ChalkboardTeacher size={22} color="#0d9488" />
      case 'LECTURER': return <ChalkboardTeacher size={22} color="#8b5cf6" />
      case 'STUDENT': return <Student size={22} color="#f59e0b" />
      case 'COMMITTEE': return <UsersThree size={22} color="#10b981" />
      default: return <GraduationCap size={22} color="#0051d5" />
    }
  }

  return (
    <Sider
      theme="light"
      width={SIDER_WIDTH}
      collapsedWidth={RAIL_WIDTH}
      collapsed={collapsed}
      trigger={null}
      collapsible
      className={`${styles.sider} sidenav-sider`}
    >
      {/* Top Header Rail: Brand + Collapse Toggle */}
      <div className={`${styles.headerRail} ${collapsed ? styles.collapsed : styles.expanded}`}>
        {collapsed ? (
          <div
            className={styles.logoTriggerWrap}
            onMouseEnter={() => setLogoHovered(true)}
            onMouseLeave={() => setLogoHovered(false)}
          >
            <div className={`${styles.brandLogo} ${logoHovered ? styles.hidden : ''}`}>
              <GraduationCap size={20} weight="fill" />
            </div>
            <Tooltip title="Mở rộng menu (Sidebar)" placement="right">
              <Button
                type="text"
                className={`${styles.toggleBtn} ${logoHovered ? '' : styles.hidden}`}
                onClick={() => onCollapse(false)}
                aria-label="Mở rộng menu"
              >
                <SidebarSimple size={20} />
              </Button>
            </Tooltip>
          </div>
        ) : (
          <>
            <div className={styles.brandInfo}>
              <div className={styles.brandLogo}>
                <GraduationCap size={20} weight="fill" />
              </div>
              <div className={styles.brandText}>
                <span className={styles.brandName}>{brandTitle}</span>
                <span className={styles.brandDesc}>{brandSubtitle}</span>
              </div>
            </div>

            <Tooltip title="Thu gọn menu">
              <Button
                type="text"
                className={styles.toggleBtn}
                style={{ position: 'relative' }}
                onClick={() => onCollapse(true)}
                aria-label="Thu gọn menu"
              >
                <SidebarSimple size={20} />
              </Button>
            </Tooltip>
          </>
        )}
      </div>

      {/* Body: Left Rail (86px) + Right Sub-Panel (248px) */}
      <div className={styles.bodyContainer}>
        {/* 1. Left Rail Navigation (86px) */}
        <div className={styles.leftRail}>
          {/* Quick Search Button */}
          <div className={styles.searchWrap}>
            <Tooltip title="Tìm nhanh menu & URL (Ctrl+K)" placement="right">
              <Button
                type="text"
                className={styles.searchBtn}
                onClick={() => setSearchOpen(true)}
                aria-label="Tìm kiếm menu"
              >
                <MagnifyingGlass size={20} />
              </Button>
            </Tooltip>
          </div>

          {/* Rail Items Scroll Container */}
          <div
            ref={railScrollRef}
            onScroll={updateRailShadow}
            className={`rail-nav-scroll ${railShadowBottom ? 'rail-nav-scroll--shadow-bottom' : ''}`}
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              overflowX: 'hidden',
              padding: '4px 0',
            }}
          >
            <Menu
              mode="inline"
              inlineCollapsed
              items={railItems as MenuProps['items']}
              selectedKeys={collapsed ? (propActiveKey ? [propActiveKey] : []) : activeTopKey ? [activeTopKey] : []}
              onClick={handleRailClick}
            />
          </div>

          {/* Bottom Switcher / User Profile */}
          <div className={styles.railBottom}>
            {extraBottom ? (
              extraBottom
            ) : (
              <Tooltip title={`Vai trò: ${currentUser?.role || currentRole}`} placement="right">
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
                  }}
                >
                  {getRoleIcon(currentRole)}
                </div>
              </Tooltip>
            )}
          </div>
        </div>

        {/* 2. Right Sub-Panel Navigation (248px) */}
        {activeChildren.length > 0 && (
        <div className={`sidenav-panel ${styles.subPanel} ${collapsed ? styles.collapsed : styles.expanded}`}>
          <div style={{ width: 248, padding: 12 }}>
            {activeLabel && (
              <div
                className="mb-3 px-1 font-semibold"
                style={{
                  fontSize: 13,
                  fontWeight: 650,
                  color: 'var(--ds-color-text-primary)',
                  marginBottom: 12,
                  padding: '0 4px',
                }}
              >
                {activeLabel}
              </div>
            )}

            <Menu
              mode="inline"
              items={activeChildren as MenuProps['items']}
              selectedKeys={propActiveKey ? [propActiveKey] : []}
              className="sidenav-panel-menu"
              onClick={handlePanelClick}
            />
          </div>
        </div>
        )}
      </div>

      {/* Quick Search Modal */}
      <SideNavSearchModal
        open={searchOpen}
        entries={searchEntries}
        onClose={() => setSearchOpen(false)}
        onSelect={(key, to) => handleSelect(key, to)}
      />
    </Sider>
  )
}
