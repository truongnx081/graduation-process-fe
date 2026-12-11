import { userOverridePermissions, userPermissionGroups } from '@/features/admin/pages/RbacManagement/UserPermissions.permissions'
import { useEffect, useRef, useState } from 'react'
import { AccessDenied, Alert, App, Button, Checkbox, ErrorState, FilterField, Input, ManagementPanel, ManagementSplitPane, ManagementWorkspace, Select, SimpleDataTable, Space, Tag, singleRowSelection, useConfirmDiscard } from '@/components/ui'
import { rbacService, type MenuItemData, type RbacSetupData, type UserItem, type UserPermissionSnapshot } from '@/services/api/rbacService'
import { usePermissions } from '@/features/auth/PermissionContext'

export function UserPermissionsView() {
  const can = usePermissions()
  const { message } = App.useApp()
  const [setup, setSetup] = useState<RbacSetupData>()
  const [userId, setUserId] = useState('')
  const [roundId, setRoundId] = useState<string>()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [snapshot, setSnapshot] = useState<UserPermissionSnapshot>()
  const [draft, setDraft] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const requestId = useRef(0)
  const dirty = !!snapshot && [...draft].sort().join() !== [...snapshot.deniedPermissionIds].sort().join()
  const load = async (id = userId, scope?: string) => {
    if (!id) return
    const token = ++requestId.current
    setLoading(true); setSnapshot(undefined); setError('')
    try {
      const data = await rbacService.getUserPermissions(id, scope)
      if (token === requestId.current) { setSnapshot(data); setDraft(data.deniedPermissionIds) }
    } catch (e) { if (token === requestId.current) setError((e as Error).message) }
    finally { if (token === requestId.current) setLoading(false) }
  }
  useEffect(() => { let live = true; void rbacService.getSetup().then(data => { if (live) setSetup(data) }).catch(e => { if (live) setError(e.message) }); return () => { live = false; requestId.current++ } }, [])
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('rbac-dirty', { detail: dirty }))
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => { window.removeEventListener('beforeunload', warn); window.dispatchEvent(new CustomEvent('rbac-dirty', { detail: false })) }
  }, [dirty])
  const confirmDiscard = useConfirmDiscard()
  const mayLeave = () => dirty ? confirmDiscard({ title: 'Bỏ thay đổi quyền chưa lưu?', content: 'Giới hạn quyền của người dùng này chưa được lưu và sẽ bị mất.' }) : Promise.resolve(true)
  const save = async () => {
    if (!snapshot || loading || saving || !can(userOverridePermissions.update) || snapshot.protectedAdmin) return
    setSaving(true); setError('')
    try {
      const screenCodes = new Set(menus.filter(menu => !parentIds.has(menu.id) && !menu.children?.length && menu.path?.startsWith('/')).map(menu => menu.code))
      const screenPermissionIds = new Set(catalogue.filter(p => p.menuCode && screenCodes.has(p.menuCode)).map(p => p.id))
      const updated = await rbacService.saveUserPermissions(userId, draft.filter(id => screenPermissionIds.has(id)), snapshot.version, roundId)
      setSnapshot(updated); setDraft(updated.deniedPermissionIds); message.success('Đã lưu. API áp dụng ngay; giao diện user tự cập nhật tối đa 30 giây.')
    } catch (e) { setError((e as Error).message) }
    finally { setSaving(false) }
  }
  if (!can(userOverridePermissions.view)) return <AccessDenied />
  const catalogue = setup?.permissions.filter(p => p.enabled && p.action) || []
  const menus = setup?.menus || []
  const parentIds = new Set(menus.map(menu => menu.parentId).filter(Boolean))
  // A top-level leaf can be a screen; having children makes a menu a group regardless of its URL.
  const rows = menus.filter(m => m.active && !parentIds.has(m.id) && !m.children?.length && m.path?.startsWith('/') && catalogue.some(p => p.menuCode === m.code &&
    (snapshot?.inheritedCodes.includes(p.code) || draft.includes(p.id) || snapshot?.globalDeniedPermissionIds.includes(p.id))))
    .map(({ children: _children, ...menu }) => menu)
  const globallyDenied = (id: string) => !!roundId && !!snapshot?.globalDeniedPermissionIds.includes(id)
  const user = setup?.users.find(u => u.id === userId)
  const keyword = search.trim().toLocaleLowerCase('vi')
  const visibleUsers = (setup?.users || []).filter(item => `${item.username} ${item.fullName}`.toLocaleLowerCase('vi').includes(keyword))
  return <ManagementWorkspace title="Phân quyền người dùng" loading={loading} selectionLabel={user?.fullName}
    filters={<FilterField label="Người dùng" htmlFor="user-permission-search"><Input id="user-permission-search" value={query} allowClear onChange={event => setQuery(event.target.value)} placeholder="Mã đăng nhập hoặc họ tên user" /></FilterField>}
    onSearch={() => setSearch(query)} onReset={() => { setQuery(''); setSearch('') }} actions={[
    { key: 'reload', content: <Button action="refresh" disabled={!userId || saving} onClick={() => { void mayLeave().then(ok => { if (ok) void load(userId, roundId) }) }}>Tải lại</Button> },
    { key: 'restore', content: <Button action="refresh" disabled={!can(userOverridePermissions.update) || !snapshot || snapshot.protectedAdmin || saving || loading} onClick={() => setDraft([])}>Khôi phục theo role</Button> },
    { key: 'save', content: <Button action="save" type="primary" loading={saving} disabled={!can(userOverridePermissions.update) || !dirty || !snapshot || snapshot.protectedAdmin || loading} onClick={() => void save()}>Lưu giới hạn</Button> },
  ]}>
    {error && <ErrorState message={error} />}
    <ManagementSplitPane leftLabel="Danh sách người dùng" rightLabel="Quyền theo màn hình" left={
      <SimpleDataTable<UserItem> rowKey="id" dataSource={visibleUsers} scroll={{ x: 440 }}
        columns={[
          { title: 'Mã đăng nhập', dataIndex: 'username', width: 130 },
          { title: 'Họ và tên', dataIndex: 'fullName', width: 180 },
          { title: 'Vai trò', dataIndex: 'roles', width: 130, render: (roles: string[]) => <Space wrap>{roles?.map(code => <Tag key={code}>{setup?.roles.find(role => role.roleCode === code)?.roleName || code}</Tag>)}</Space> },
        ]}
        {...singleRowSelection<UserItem>({ selectedKey: userId, disabled: saving || loading, label: item => `Chọn ${item.fullName}`, onSelect: item => { void mayLeave().then(ok => { if (ok) { setUserId(item.id); void load(item.id, roundId) } }) } })}
        pagination={{ defaultPageSize: 20 }} />
    } right={<ManagementPanel title={user ? `${user.fullName} · ${user.username}` : 'Chọn người dùng'} status={dirty ? 'Có thay đổi chưa lưu' : undefined}
      notice="Bật Xem trước khi chọn Thêm, Xóa, Sửa. Tắt Xem sẽ vô hiệu các thao tác; bật lại sẽ giữ cấu hình trước đó. Sửa gồm duyệt, công bố và gán vai trò; Xem gồm xuất dữ liệu."
      tabs={<Space wrap>
      <Select aria-label="Phạm vi giới hạn" allowClear placeholder="Toàn hệ thống" style={{ minWidth: 240 }} value={roundId} disabled={saving}
        options={setup?.rounds.map(r => ({ value: r.id, label: r.name }))}
        onChange={id => { void mayLeave().then(ok => { if (ok) { setRoundId(id); void load(userId, id) } }) }} />
    </Space>}>
    {snapshot?.protectedAdmin && <Alert type="info" title="ADMIN hệ thống luôn toàn quyền và không thể bị giới hạn riêng." />}
    {roundId && <Alert type="info" title="Giới hạn toàn hệ thống luôn được ưu tiên. Khôi phục ở đợt này không bỏ giới hạn toàn hệ thống." />}
    <SimpleDataTable<MenuItemData> rowKey="id" dataSource={rows} scroll={{ x: 630 }} columns={[
      { title: 'Màn hình', dataIndex: 'label', width: 230 },
      ...userPermissionGroups.map(({ key: action, label, actions }) => ({
        title: label, key: action, width: 100, align: 'center' as const,
        render: (_: unknown, menu: MenuItemData) => {
          const group = catalogue.filter(p => p.menuCode === menu.code && actions.some(value => value === p.action))
          if (!group.length) return '—'
          const view = catalogue.find(p => p.code === menu.permissionCode && p.action === 'VIEW')
          const inherited = group.filter(p => snapshot?.inheritedCodes.includes(p.code))
          const canView = !!view && !!snapshot?.inheritedCodes.includes(view.code) && !draft.includes(view.id) && !globallyDenied(view.id)
          const requiresView = action !== 'VIEW' && !canView
          const editable = inherited.filter(p => !globallyDenied(p.id))
          const effective = inherited.filter(p => !draft.includes(p.id) && !globallyDenied(p.id) && (p.action === 'VIEW' || canView))
          const groupIds = new Set(group.map(p => p.id))
          return <Checkbox aria-label={`Cho phép ${label}: ${menu.label}`} checked={inherited.length > 0 && effective.length === inherited.length}
            indeterminate={effective.length > 0 && effective.length < inherited.length}
            title={requiresView ? 'Cần bật quyền Xem trước khi cấp quyền thao tác' : !inherited.length ? 'Vai trò chưa cấp quyền này' : !editable.length ? 'Bị chặn toàn hệ thống' : undefined}
            disabled={!can(userOverridePermissions.update) || saving || loading || snapshot?.protectedAdmin || !editable.length || requiresView}
            onChange={e => { if (requiresView) return; setDraft(previous => e.target.checked ? previous.filter(id => !groupIds.has(id)) : [...new Set([...previous, ...groupIds])]) }} />
        },
      })),
    ]} pagination={{ defaultPageSize: 15 }} />
    </ManagementPanel>} />
  </ManagementWorkspace>
}
