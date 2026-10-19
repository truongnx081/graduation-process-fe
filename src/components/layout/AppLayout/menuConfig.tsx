import type { ReactNode } from 'react'
import type { MenuProps } from 'antd'
import {
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  ControlOutlined,
  DashboardOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  KeyOutlined,
  MailOutlined,
  MenuOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
  SettingOutlined,
  TeamOutlined,
  UploadOutlined,
  UserOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons'
import type { MenuItemData } from '@/services/api/rbacService'

export type MenuItem = Required<MenuProps>['items'][number]

export interface MasterMenuItem {
  key: string
  label: ReactNode
  icon?: ReactNode
  permissionCode?: string
  path?: string
  disabled?: boolean
  children?: MasterMenuItem[]
}

export interface NavItemConfig {
  key: string
  label: ReactNode
  icon?: ReactNode
  to?: string
  permissionCode?: string
  disabled?: boolean
  children?: NavItemConfig[]
}

const MENU_ICON_MAP: Record<string, ReactNode> = {
  BarChartOutlined: <BarChartOutlined />,
  BookOutlined: <BookOutlined />,
  CalendarOutlined: <CalendarOutlined />,
  CheckSquareOutlined: <CheckSquareOutlined />,
  ClockCircleOutlined: <ClockCircleOutlined />,
  ControlOutlined: <ControlOutlined />,
  DashboardOutlined: <DashboardOutlined />,
  ExclamationCircleOutlined: <ExclamationCircleOutlined />,
  FileTextOutlined: <FileTextOutlined />,
  KeyOutlined: <KeyOutlined />,
  MailOutlined: <MailOutlined />,
  MenuOutlined: <MenuOutlined />,
  SafetyCertificateOutlined: <SafetyCertificateOutlined />,
  ScheduleOutlined: <ScheduleOutlined />,
  SettingOutlined: <SettingOutlined />,
  TeamOutlined: <TeamOutlined />,
  UploadOutlined: <UploadOutlined />,
  UserOutlined: <UserOutlined />,
  UserSwitchOutlined: <UserSwitchOutlined />,
}

export const getMenuIcon = (iconName?: string): ReactNode => {
  return iconName ? MENU_ICON_MAP[iconName] ?? <FileTextOutlined /> : <FileTextOutlined />
}

export const convertApiMenusToMasterTree = (apiMenus: MenuItemData[]): MasterMenuItem[] => {
  const isActive = (item: MenuItemData) => item.active !== false

  const transform = (item: MenuItemData): MasterMenuItem => ({
    key: item.code || item.path.replace(/^\//, ''),
    label: item.label,
    icon: getMenuIcon(item.icon),
    permissionCode: item.permissionCode || undefined,
    path: item.path,
    disabled: item.disabled || undefined,
    children: (() => {
      const children = item.children
        ?.filter(isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(transform)

      return children && children.length > 0 ? children : undefined
    })(),
  })

  return apiMenus
    .filter(isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(transform)
}

export const filterMenusByPermissions = (
  nodes: MasterMenuItem[] = [],
  permissions: string[] = []
): MenuItem[] => {

  return nodes.reduce<MenuItem[]>((result, node) => {
    if (node.children?.length) {
      const children = filterMenusByPermissions(node.children, permissions)
      if (children.length > 0) {
        result.push({ ...node, children } as MenuItem)
      }
      return result
    }

    if (!node.permissionCode || permissions.includes(node.permissionCode)) {
      result.push(node as MenuItem)
    }
    return result
  }, [])
}

export const convertMasterTreeToNavItems = (nodes: MasterMenuItem[]): NavItemConfig[] => {
  const transform = (node: MasterMenuItem): NavItemConfig => {
    const children = node.children?.map(transform)

    return {
      key: node.key,
      label: node.label,
      icon: node.icon || <FileTextOutlined />,
      to: node.path || (node.key.startsWith('/') ? node.key : `/${node.key}`),
      permissionCode: node.permissionCode,
      disabled: node.disabled,
      ...(children && children.length > 0 ? { children } : {}),
    }
  }

  return nodes.map(transform)
}
