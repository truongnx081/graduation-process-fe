import { usePermissions } from '@/features/auth/PermissionContext'
import { menuPermissions } from '@/features/admin/pages/RbacManagement/MenuConfiguration.permissions'
import { AccessDenied, ErrorState } from '@/components/ui'
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import type { Key } from 'react'
import { App, Button, Form, Input, InputNumber, Select, Space, Switch, Tag } from '@/components/ui'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { FilterField, FormDrawer, FormSection, ManagementWorkspace, singleRowSelection, TreeDataTable } from '@/components/ui'
import { getMenuIcon } from '@/components/layout/AppLayout/menuConfig'
import { rbacService } from '@/services/api/rbacService'
import type { MenuItemData, RbacSetupData } from '@/services/api/rbacService'
import { friendlyError, vietnameseValidation } from './rbacLabels'
import styles from './MenuConfigurationView.module.scss'

const actionLabels: Record<string, string> = { CREATE: 'Thêm', UPDATE: 'Sửa', DELETE: 'Xóa', APPROVE: 'Duyệt', EXPORT: 'Xuất dữ liệu', ASSIGN_ROLE: 'Gán vai trò' }
const iconLabels: Record<string, string> = {
  DashboardOutlined: 'Tổng quan', UserOutlined: 'Người dùng', TeamOutlined: 'Nhóm',
  BookOutlined: 'Đề tài', MenuOutlined: 'Menu', KeyOutlined: 'Quyền', SettingOutlined: 'Cài đặt',
  CalendarOutlined: 'Lịch', CheckSquareOutlined: 'Phê duyệt', FileTextOutlined: 'Hồ sơ',
  MailOutlined: 'Thông báo', SafetyCertificateOutlined: 'Vai trò', BarChartOutlined: 'Báo cáo',
  ClockCircleOutlined: 'Thời gian', ControlOutlined: 'Quy trình', ScheduleOutlined: 'Lịch trình',
  UploadOutlined: 'Nộp hồ sơ', UserSwitchOutlined: 'Phân công', ExclamationCircleOutlined: 'Cảnh báo',
}
type MenuValues = Pick<MenuItemData, 'code' | 'label' | 'path' | 'parentId' | 'icon' | 'sortOrder' | 'active'>
type Visibility = 'all' | 'active' | 'hidden'
type MenuFilter = { query: string; visibility: Visibility }
const emptyData: RbacSetupData = { users: [], roles: [], menus: [], permissions: [], memberships: [], rounds: [], ownPermissions: [] }

function errorMessage(error: unknown, fallback: string) {
  return friendlyError(error, fallback)
}

export function MenuConfigurationView() {
  const { message, modal } = App.useApp()
  const formId = useId()
  const [form] = Form.useForm<MenuValues>()
  const [data, setData] = useState(emptyData)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<MenuFilter>({ query: '', visibility: 'all' })
  const [appliedFilter, setAppliedFilter] = useState(filter)
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([])
  const [selectedMenuId, setSelectedMenuId] = useState('')
  const [editing, setEditing] = useState<MenuItemData | null>(null)
  const [open, setOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const can = usePermissions()
  const hasChildren = (id: string) => data.menus.some(menu => menu.parentId === id)

  const load = useCallback(async () => {
    setLoading(true)
    setSelectedMenuId('')
    setError('')
    try { setData(await rbacService.getSetup()) }
    catch (error) { setError(errorMessage(error, 'Không tải được danh sách menu. Vui lòng thử lại.')) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (!open || !dirty) return
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [open, dirty])

  const treeRows = useMemo(() => {
    const keyword = appliedFilter.query.trim().toLocaleLowerCase('vi')
    const build = (parentId: string | null = null, ancestorMatches = false): MenuItemData[] => data.menus
      .filter(menu => (menu.parentId || null) === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'vi'))
      .flatMap(menu => {
        const matches = ancestorMatches || !keyword || `${menu.label} ${menu.code} ${menu.path}`.toLocaleLowerCase('vi').includes(keyword)
        const visible = appliedFilter.visibility === 'all' || (appliedFilter.visibility === 'active' ? menu.active : !menu.active)
        const children = build(menu.id, matches)
        if (!(matches && visible) && !children.length) return []
        return [{ ...menu, children: children.length ? children : undefined }]
      })
    return build()
  }, [data.menus, appliedFilter])
  const branchKeys = data.menus.filter(menu => hasChildren(menu.id)).map(menu => menu.id)

  const openEditor = (menu: MenuItemData | null) => {
    setEditing(menu)
    setDirty(false)
    form.resetFields()
    form.setFieldsValue(menu ? { ...menu, parentId: menu.parentId || undefined } : { code: '', label: '', path: '/', parentId: undefined, sortOrder: 0, active: true })
    setOpen(true)
  }
  const closeEditor = () => {
    if (saving) return
    if (!dirty) { setOpen(false); return }
    modal.confirm({ title: 'Bỏ thay đổi chưa lưu?', content: 'Các thay đổi trong hộp thoại sẽ không được lưu.', okText: 'Bỏ thay đổi', cancelText: 'Tiếp tục chỉnh', onOk: () => { setOpen(false); setDirty(false) } })
  }
  const unavailableParents = useMemo(() => {
    const ids = new Set(editing ? [editing.id] : [])
    let previousSize = -1
    while (ids.size !== previousSize) {
      previousSize = ids.size
      data.menus.forEach(menu => { if (menu.parentId && ids.has(menu.parentId)) ids.add(menu.id) })
    }
    return ids
  }, [data.menus, editing])
  const editingIsGroup = !!editing && hasChildren(editing.id)
  const editingIsCore = !!editing && ['users','roles','permissions','menus','nguoi-dung-phan-quyen'].includes(editing.code)

  const save = async (values: MenuValues) => {
    if (saving || !(editing ? can(menuPermissions.update) : can(menuPermissions.create))) return
    setSaving(true)
    try {
      const payload = { ...values, code: editing?.code || `menu-${crypto.randomUUID()}`, parentId: values.parentId || null }
      if (editing) {
        await rbacService.updateMenuConfiguration(editing.id, payload)
      } else await rbacService.createMenu(payload)
      setOpen(false)
      setDirty(false)
      message.success(editing ? 'Đã cập nhật menu' : 'Đã thêm menu')
      await load()
    } catch (error) { message.error(errorMessage(error, 'Không lưu được menu. Vui lòng thử lại.')) }
    finally { setSaving(false) }
  }
  const remove = (menu: MenuItemData) => modal.confirm({
    title: `Xóa menu “${menu.label}”?`,
    content: 'Menu và các quyền gắn với menu này sẽ bị xóa.',
    okText: 'Xóa menu', cancelText: 'Hủy', okButtonProps: { danger: true },
    onOk: async () => {
      setSaving(true)
      try { await rbacService.deleteMenu(menu.id); message.success('Đã xóa menu'); await load() }
      catch (error) { message.error(errorMessage(error, 'Không xóa được menu.')); throw error }
      finally { setSaving(false) }
    },
  })

  const columns: ColumnsType<MenuItemData> = [
    { title: 'Tên menu', dataIndex: 'label', width: 250, render: (label, menu) => <span className={styles.menuName}><span className={styles.menuIcon}>{getMenuIcon(menu.icon)}</span><span>{label}</span></span> },
    { title: 'Loại menu', key: 'type', width: 145, render: (_, menu) => hasChildren(menu.id) ? 'Nhóm màn hình' : 'Màn hình chức năng' },
    { title: 'Thứ tự hiển thị', dataIndex: 'sortOrder', width: 110, align: 'center' },
    { title: 'Hiển thị', dataIndex: 'active', width: 105, align: 'center', render: active => <Tag color={active ? 'blue' : 'default'}>{active ? 'Hiển thị' : 'Đang ẩn'}</Tag> },
    { title: 'Thao tác hỗ trợ', key: 'supported', width: 200, render: (_, menu) => hasChildren(menu.id) ? <span className={styles.muted}>Cấp quyền ở màn hình con</span> : <div className={styles.tags}>{Object.keys(actionLabels).filter(action => data.permissions.some(permission => permission.menuCode === menu.code && permission.action === action && permission.enabled === true)).map(action => <Tag key={action}>{actionLabels[action]}</Tag>)}{!data.permissions.some(p => p.menuCode === menu.code && p.action && p.action !== 'VIEW' && p.enabled) && <span className={styles.muted}>Chỉ xem màn hình</span>}</div> },

  ]

  const visibleMenuIds = new Set<string>()
  const collectVisible = (items: MenuItemData[]) => items.forEach(menu => {
    visibleMenuIds.add(menu.id)
    if (expandedKeys.includes(menu.id) && menu.children) collectVisible(menu.children)
  })
  collectVisible(treeRows)
  const selectedMenu = visibleMenuIds.has(selectedMenuId) ? data.menus.find(menu => menu.id === selectedMenuId) : undefined
  const selectedIsCore = !!selectedMenu && ['users', 'roles', 'permissions', 'menus', 'nguoi-dung-phan-quyen'].includes(selectedMenu.code)

  if (!loading && !error && !can(menuPermissions.view)) return <AccessDenied />

  return <>
    <ManagementWorkspace title="Cấu hình menu" loading={loading} selectionLabel={selectedMenu?.label} onSearch={() => { setSelectedMenuId(''); setAppliedFilter({ ...filter }); setExpandedKeys(filter.query.trim() || filter.visibility !== 'all' ? branchKeys : []) }} onReset={() => { setSelectedMenuId(''); setFilter({ query: '', visibility: 'all' }); setAppliedFilter({ query: '', visibility: 'all' }); setExpandedKeys([]) }} filters={<>
      <FilterField label="Tìm menu" htmlFor="menu-query"><Input id="menu-query" allowClear placeholder="Tên màn hình hoặc nhóm menu..." value={filter.query} onChange={event => setFilter(previous => ({ ...previous, query: event.target.value }))} /></FilterField>
      <FilterField label="Trạng thái" htmlFor="menu-visibility"><Select id="menu-visibility" value={filter.visibility} onChange={visibility => setFilter(previous => ({ ...previous, visibility }))} options={[{ value: 'all', label: 'Tất cả' }, { value: 'active', label: 'Hiển thị' }, { value: 'hidden', label: 'Đang ẩn' }]} /></FilterField>
    </>} actions={[
{ key: '0', content: (<Button type="primary" icon={<PlusOutlined />} disabled={!can(menuPermissions.create) || loading || saving} onClick={() => openEditor(null)}>Thêm menu</Button>) },
{ key: '1', content: (<Button icon={<EditOutlined />} disabled={!selectedMenu || !can(menuPermissions.update) || loading || saving} onClick={() => { if (selectedMenu) openEditor(selectedMenu) }}>Chỉnh sửa</Button>) },
{ key: '2', content: (<Button danger icon={<DeleteOutlined />} disabled={!selectedMenu || !can(menuPermissions.delete) || selectedIsCore || (!!selectedMenu && hasChildren(selectedMenu.id)) || loading || saving} onClick={() => { if (selectedMenu) remove(selectedMenu) }}>Xóa</Button>) }
    ]}>
      {error && <ErrorState message={error} onRetry={() => void load()} retrying={loading} />}
        <TreeDataTable<MenuItemData> key={`${appliedFilter.query}-${appliedFilter.visibility}`} flat defaultExpandAll={false} rowKey="id" columns={columns} dataSource={treeRows} {...singleRowSelection<MenuItemData>({ selectedKey: selectedMenu?.id, disabled: loading || saving, label: menu => `Chọn menu ${menu.label}`, onSelect: menu => setSelectedMenuId(menu.id) })} pagination={{ defaultPageSize: 20, onChange: () => setSelectedMenuId('') }} countLabel="menu gốc" emptyText="Không có menu phù hợp" expandable={{ expandedRowKeys: expandedKeys, onExpandedRowsChange: keys => setExpandedKeys([...keys]) }} />
    </ManagementWorkspace>
    <FormDrawer open={open} title={editing ? 'Sửa menu' : 'Thêm menu'} subtitle={editing?.label} formId={formId} onCancel={closeEditor} saving={saving} saveDisabled={!dirty || !(editing ? can(menuPermissions.update) : can(menuPermissions.create))} saveLabel={editing ? 'Lưu thay đổi' : 'Thêm menu'}>
      <Form validateMessages={vietnameseValidation} id={formId} form={form} layout="vertical" onFinish={save} onValuesChange={() => setDirty(true)} disabled={saving || !(editing ? can(menuPermissions.update) : can(menuPermissions.create))}>
        <FormSection title="Thông tin menu">
        <div className={styles.formGrid}>
          <Form.Item name="label" label="Tên menu" rules={[{ required: true, whitespace: true, message: 'Nhập tên menu' }, { max: 120, message: 'Tối đa 120 ký tự' }]}><Input placeholder="Ví dụ: Danh sách đề tài" /></Form.Item>
          <Form.Item name="parentId" label="Nhóm menu chứa màn hình"><Select disabled={editingIsCore} allowClear showSearch optionFilterProp="label" placeholder="Không thuộc nhóm nào" options={data.menus.filter(menu => !unavailableParents.has(menu.id) && !['users','roles','menus'].includes(menu.code)).map(menu => ({ value: menu.id, label: menu.label }))} /></Form.Item>
          <Form.Item className={styles.wide} name="path" label="Đường dẫn màn hình" rules={[{ required: true, message: 'Nhập đường dẫn màn hình' }, { pattern: /^\//, message: 'Đường dẫn bắt đầu bằng /' }]}><Input disabled={editingIsCore} placeholder="/topics" /></Form.Item>
          <Form.Item name="icon" label="Biểu tượng"><Select allowClear showSearch optionFilterProp="label" placeholder="Chọn biểu tượng" options={Object.entries(iconLabels).map(([value, label]) => ({ value, label, icon: getMenuIcon(value) }))} optionRender={option => <Space>{option.data.icon}{option.data.label}</Space>} /></Form.Item>
          <Form.Item name="sortOrder" label="Thứ tự" rules={[{ required: true, message: 'Nhập thứ tự' }]}><InputNumber controls={false} min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="active" label="Hiển thị menu" valuePropName="checked"><Switch disabled={editingIsCore} /></Form.Item>
        </div>
        </FormSection>
        <p className={styles.groupNote}>Quyền xem và thao tác được cấp tại Vai trò & Phân quyền. Ẩn menu chỉ thay đổi hiển thị.</p>
        {editingIsGroup && <p className={styles.groupNote}>Menu này là nhóm. Quyền truy cập và thao tác được cấu hình cho từng menu con.</p>}
      </Form>
    </FormDrawer>
  </>
}
