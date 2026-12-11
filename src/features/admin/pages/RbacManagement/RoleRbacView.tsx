import { usePermissions } from '@/features/auth/PermissionContext'
import { userPermissions } from '@/features/admin/pages/RbacManagement/UserManagement.permissions'
import { rolePermissions } from '@/features/admin/pages/RbacManagement/RoleRbac.permissions'
import { AccessDenied, ErrorState } from '@/components/ui'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Alert, App, Button, Checkbox, Form, Input, Modal, Popconfirm, Select, Segmented, Space, Tag, Tooltip } from '@/components/ui'
import { PlusOutlined, SaveOutlined, EditOutlined, FileExcelOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { SimpleDataTable } from '@/components/ui/SimpleDataTable'
import { FilterField, FormDrawer, ManagementPanel, ManagementSplitPane, ManagementWorkspace, singleRowSelection, StatusBadge } from '@/components/ui'
import { rbacService, subscribeRbacChanges, type MenuItemData, type PermissionItem, type RbacSetupData, type RoleItem, type UserItem } from '@/services/api/rbacService'
import { friendlyError, moduleLabel, permissionLabel, roleLabel, screenLabel, userTypeLabel, vietnameseValidation } from './rbacLabels'
import { UserImportModal } from './UserImportModal'
import styles from './RbacSetupView.module.scss'

const titles: Record<string, string> = { users: 'Người dùng', roles: 'Vai trò & Phân quyền' }
const actionLabels: Record<string, string> = { VIEW: 'Cấp toàn bộ quyền màn hình' }
const emptyData: RbacSetupData = { users: [], roles: [], permissions: [], menus: [], memberships: [], rounds: [], ownPermissions: [] }
const errorText = (error: unknown) => friendlyError(error, 'Thao tác thất bại. Vui lòng thử lại.')

export function RoleRbacView({ activeTab = 'users' }: { activeTab?: string; onNavigateToTab?: (key: string, path?: string) => void }) {
  const userFormId = useId()
  const tab = titles[activeTab] ? activeTab : 'users'
  const { message, modal } = App.useApp()
  const [data, setData] = useState(emptyData)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [roleId, setRoleId] = useState('')
  const [permissionPanel, setPermissionPanel] = useState('screens')
  const [draft, setDraft] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)
  const [stale, setStale] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [userOpen, setUserOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [memberUser, setMemberUser] = useState<UserItem | null>(null)
  const [memberRoles, setMemberRoles] = useState<string[]>([])
  const [roundId, setRoundId] = useState<string | undefined>()
  const [userForm] = Form.useForm()
  const request = useRef(0)
  const selectedRoleId = useRef('')
  const role = data.roles.find(r => r.id === roleId)
  const can = usePermissions()
  const admin = data.ownPermissions.includes('ROLE_ADMIN')
  const manageableRole = (candidate: RoleItem) => admin || (candidate.roleCode !== 'ADMIN' && candidate.permissionCodes.every(code => data.ownPermissions.includes(code)))
  const canEditPermissions = can(rolePermissions.update) && role?.roleCode !== 'ADMIN'
  const keyword = search.trim().toLocaleLowerCase('vi')

  const load = useCallback(async () => {
    const id = ++request.current
    setLoading(true)
    try {
      const next = await rbacService.getSetup()
      if (id !== request.current) return
      setData(next)
      setSelectedUserId('')
      const selected = next.roles.find(r => r.id === selectedRoleId.current) || next.roles[0]
      selectedRoleId.current = selected?.id || ''
      setRoleId(selected?.id || '')
      setDraft(selected?.permissionIds || [])
      setDirty(false); setStale(false); setError('')
    } catch (error) { if (id === request.current) setError(errorText(error)) }
    finally { if (id === request.current) setLoading(false) }
  }, [])
  useEffect(() => {
    let live = true
    const invalidateRequest = () => { request.current++ }
    queueMicrotask(() => { if (live) void load() })
    return () => { live = false; invalidateRequest() }
  }, [load])
  useEffect(() => subscribeRbacChanges(() => { if (dirty) setStale(true); else void load() }), [load, dirty])
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', handler)
    // The app also guards navigation within the page.
    window.dispatchEvent(new CustomEvent('rbac-dirty', { detail: dirty }))
    return () => { window.removeEventListener('beforeunload', handler); window.dispatchEvent(new CustomEvent('rbac-dirty', { detail: false })) }
  }, [dirty])
  const discard = (work: () => void) => {
    if (dirty) modal.confirm({ title: 'Bỏ thay đổi chưa lưu?', okText: 'Bỏ thay đổi', cancelText: 'Tiếp tục chỉnh', onOk: work })
    else work()
  }
  const run = async (work: () => Promise<unknown>, success: string) => {
    if (saving) return false
    setSaving(true)
    try { await work(); message.success(success); await load(); return true }
    catch (error) { if ((error as { status?: number }).status === 409) setStale(true); message.error(errorText(error)); return false }
    finally { setSaving(false) }
  }

  const supported = useMemo(() => data.permissions.filter(p => p.enabled && p.menuCode && p.action && role?.allowedPermissionIds.includes(p.id)), [data.permissions, role])
  const permissionByCell = useMemo(() => new Map(supported.map(p => [`${p.menuCode}:${p.action}`, p])), [supported])
  const checked = new Set(draft)
  const roleMatchesSearch = data.roles.some(r => roleLabel(r).toLocaleLowerCase('vi').includes(keyword))
  const hasBusinessPermissions = data.permissions.some(p => p.enabled && !p.action)
  const businessPermissions = data.permissions.filter(p => p.enabled && !p.action)
    .filter(p => roleMatchesSearch || `${permissionLabel(p)} ${moduleLabel(p.module)}`.toLocaleLowerCase('vi').includes(keyword))
  const matrixRows = data.menus.filter(m => supported.some(p => p.menuCode === m.code))
    .filter(m => roleMatchesSearch || screenLabel(m, data.menus).toLocaleLowerCase('vi').includes(keyword))
    .map(({ children: _children, ...menu }) => menu)
  const toggle = (menu: MenuItemData, permission: PermissionItem, value: boolean) => {
    const view = supported.find(p => p.code === menu.permissionCode)
    if (permission.action === 'VIEW' && !value) {
      const removed = data.permissions.filter(p => p.menuCode === menu.code).map(p => p.id)
      const remove = () => { setDraft(previous => previous.filter(id => !removed.includes(id))); setDirty(true) }
      if (supported.some(p => p.menuCode === menu.code && p.action !== 'VIEW' && checked.has(p.id)))
        modal.confirm({ title: `Bỏ quyền truy cập ${menu.label}?`, content: 'Các quyền thao tác của màn hình này cũng sẽ bị bỏ.', okText: 'Bỏ quyền', cancelText: 'Hủy', onOk: remove })
      else remove()
      return
    }
    if (permission.action === 'VIEW' && value) {
      setDraft(previous => [...new Set([...previous, ...supported.filter(p => p.menuCode === menu.code).map(p => p.id)])]); setDirty(true); return
    }
    if (permission.action !== 'VIEW' && (!view || !checked.has(view.id))) return
    setDraft(previous => value ? [...new Set([...previous, permission.id])] : previous.filter(id => id !== permission.id))
    setDirty(true)
  }
  const matrixColumns: ColumnsType<MenuItemData> = [
    { title: 'Màn hình', key: 'screen', width: 200, render: (_, menu) => <div><strong>{menu.label}</strong><div className={styles.secondaryText}>{data.menus.find(item => item.id === menu.parentId)?.label}</div></div> },
    ...Object.entries(actionLabels).filter(([action]) => supported.some(p => p.action === action)).map(([action, label]) => ({
      title: label, key: action, width: action === 'VIEW' ? 95 : action === 'ASSIGN_ROLE' ? 100 : 70, align: 'center' as const,
      render: (_: unknown, menu: MenuItemData) => {
        const permission = permissionByCell.get(`${menu.code}:${action}`)
        if (!permission) return '—'
        const view = supported.find(p => p.code === menu.permissionCode)
        const inherited = role?.roleCode === 'ADMIN'
        const grantable = admin || data.ownPermissions.includes(permission.code) || (role?.permissionIds || []).includes(permission.id)
        return <Checkbox aria-label={`${label}: ${menu.label}`} checked={inherited || checked.has(permission.id)}
          disabled={!canEditPermissions || saving || stale || !grantable || (action !== 'VIEW' && (!view || !checked.has(view.id)))}
          onChange={event => toggle(menu, permission, event.target.checked)} />
      },
    })),
  ]
  const savePermissions = () => {
    if (!role || !canEditPermissions || stale) return
    const ids = draft.filter(id => data.permissions.some(p => p.id === id && p.enabled))
    const before = new Set(role.permissionIds)
    const added = ids.filter(id => !before.has(id)).length
    const removed = role.permissionIds.filter(id => !ids.includes(id)).length
    modal.confirm({ title: `Lưu phân quyền: ${roleLabel(role)}?`, content: `Cấp thêm ${added} quyền, thu hồi ${removed} quyền. Áp dụng cho mọi thành viên của vai trò.`,
      okText: 'Lưu phân quyền', cancelText: 'Hủy', onOk: async () => { await run(() => rbacService.assignRolePermissions(role.id, ids, role.permissionsVersion), 'Đã lưu phân quyền') } })
  }
  const openUser = (user: UserItem | null) => {
    setEditingUser(user); userForm.resetFields()
    userForm.setFieldsValue(user || { userType: 'STUDENT', status: 'ACTIVE' }); setUserOpen(true)
  }
  const scopeLabel = (id?: string | null) => id ? data.rounds.find(round => round.id === id)?.name || 'Đợt chưa xác định' : 'Toàn hệ thống'
  const memberCount = (id: string) => new Set(data.memberships.filter(member => member.roleId === id).map(member => member.userId)).size
  const userColumns: ColumnsType<UserItem> = [
    { title: 'Họ và tên', dataIndex: 'fullName', width: 170 },
    { title: 'Tên đăng nhập', dataIndex: 'username', width: 115 },
    { title: 'Thư điện tử', dataIndex: 'email', width: 200 },
    { title: 'Điện thoại', dataIndex: 'phone', width: 125, render: value => value || '—' },
    { title: 'Vai trò', key: 'roles', width: 280, render: (_, user) => {
      const assignments = new Map<string, Set<string>>()
      for (const member of data.memberships.filter(item => item.userId === user.id)) {
        const scopes = assignments.get(member.roleId) || new Set<string>()
        scopes.add(scopeLabel(member.thesisRoundId))
        assignments.set(member.roleId, scopes)
      }
      return <div className={styles.roleTags}>{[...assignments].map(([id, scopes]) => {
        const assigned = data.roles.find(item => item.id === id)
        return <Tooltip key={id} title={`Phạm vi: ${[...scopes].join('; ')}`}><Tag color={assigned?.roleCode === 'ADMIN' ? 'gold' : 'blue'}>{assigned ? roleLabel(assigned) : 'Vai trò chưa xác định'}</Tag></Tooltip>
      })}{!assignments.size && <span className={styles.secondaryText}>Chưa gán vai trò</span>}</div>
    } },
    { title: 'Trạng thái', dataIndex: 'status', width: 110, render: status => <StatusBadge tone={status === 'ACTIVE' ? 'success' : 'neutral'}>{status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}</StatusBadge> },
  ]
  if (!loading && !error && !can(tab === 'users' ? userPermissions.view : rolePermissions.view)) return <AccessDenied />
  const visibleRoles = data.roles
  const visibleUsers = data.users.filter(u => `${u.username} ${u.fullName} ${u.email} ${u.phone || ''} ${userTypeLabel(u.userType)} ${u.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'} ${data.memberships.filter(m => m.userId === u.id).map(m => { const assigned = data.roles.find(r => r.id === m.roleId); return assigned ? roleLabel(assigned) : '' }).join(' ')}`.toLocaleLowerCase('vi').includes(keyword))


  const selectedUser = visibleUsers.find(user => user.id === selectedUserId)

  const selectRole = (selected: RoleItem) => discard(() => {
    selectedRoleId.current = selected.id
    setRoleId(selected.id)
    setDraft(selected.permissionIds)
    setDirty(false)
  })
  const roleColumns: ColumnsType<RoleItem> = [
    { title: 'Tên vai trò', key: 'name', width: 190, render: (_, item) => roleLabel(item) },
    ...(can(userPermissions.view) ? [{ title: 'Số người dùng', key: 'members', width: 105, align: 'center' as const, render: (_: unknown, item: RoleItem) => memberCount(item.id) }] : []),
    { title: 'Số quyền', dataIndex: 'permissionCount', width: 80, align: 'center' },
  ]

  return <>
    <ManagementWorkspace title={titles[tab]} loading={loading} selectionLabel={tab === 'users' ? selectedUser?.fullName : undefined} onSearch={() => setSearch(query)} onReset={() => { setQuery(''); setSearch('') }} filters={<FilterField label={tab === 'users' ? 'Người dùng' : 'Tên vai trò hoặc màn hình'} htmlFor="rbac-query"><Input id="rbac-query" allowClear value={query} onChange={event => setQuery(event.target.value)} placeholder={tab === 'users' ? 'Họ tên, tên đăng nhập, vai trò...' : 'Tên vai trò hoặc màn hình...'} /></FilterField>} actions={tab === 'users' ? [
{ key: '0', content: (<Button type="primary" icon={<PlusOutlined />} disabled={!can(userPermissions.create) || saving || loading} onClick={() => openUser(null)}>Thêm</Button>) },
{ key: '3', content: (<Button icon={<FileExcelOutlined />} disabled={!can(userPermissions.create) || saving || loading} onClick={() => setImportOpen(true)}>Nhập Excel</Button>) },
{ key: '1', content: (<Button icon={<EditOutlined />} disabled={!selectedUser || !can(userPermissions.update) || saving || loading} onClick={() => { if (selectedUser) openUser(selectedUser) }}>Chỉnh sửa</Button>) },
{ key: '2', content: (<Button action="assign" disabled={!selectedUser || selectedUser.userType !== 'LECTURER' || !can(userPermissions.assignRole) || saving || loading} onClick={() => { if (selectedUser) { setMemberUser(selectedUser); setMemberRoles([]); setRoundId(undefined) } }}>Gán vai trò</Button>) },
    ] : [
      { key: 'cancel-changes', content: <Button action="cancel" disabled={!dirty || saving} onClick={() => { setDraft(role?.permissionIds || []); setDirty(false) }}>Hủy thay đổi</Button> },
      { key: 'save-permissions', content: <Button type="primary" icon={<SaveOutlined />} loading={saving} disabled={!dirty || !canEditPermissions || stale} onClick={savePermissions}>Lưu phân quyền</Button> },
    ]}>
      {error && <ErrorState message={error} onRetry={() => discard(() => void load())} retrying={loading} />}
      {stale && <Alert type="warning" showIcon title="Phân quyền đã thay đổi. Tải lại dữ liệu trước khi lưu." action={<Button action="refresh" onClick={() => discard(() => void load())}>Tải lại</Button>} />}
        {tab === 'users' ? <SimpleDataTable<UserItem> rowKey="id" columns={userColumns} dataSource={visibleUsers} scroll={{ x: 1040 }} {...singleRowSelection<UserItem>({ selectedKey: selectedUser?.id, disabled: loading || saving, label: user => `Chọn người dùng ${user.fullName}`, onSelect: user => setSelectedUserId(user.id) })} pagination={{ defaultPageSize: 20, onChange: () => setSelectedUserId('') }} /> : <ManagementSplitPane leftLabel="Danh sách vai trò" rightLabel="Quyền của vai trò" left={
            <SimpleDataTable<RoleItem> rowKey="id" columns={roleColumns} dataSource={visibleRoles} scroll={{ x: 410 }} {...singleRowSelection<RoleItem>({ selectedKey: role?.id, disabled: loading || saving, label: item => `Chọn vai trò ${roleLabel(item)}`, onSelect: selectRole })} pagination={{ defaultPageSize: 20 }} />
          } right={<ManagementPanel title={role ? roleLabel(role) : 'Chọn vai trò'} status={dirty ? 'Có thay đổi chưa lưu' : undefined} notice={role?.roleCode === 'ADMIN' ? <Alert type="info" showIcon title="Quản trị viên hệ thống luôn có toàn quyền. Không thể thay đổi bộ quyền này." /> : <p className={styles.note}>Chọn màn hình để cấp toàn bộ thao tác được hỗ trợ cho vai trò. Hạn chế từng người tại Phân quyền người dùng.</p>} tabs={hasBusinessPermissions ? <Segmented aria-label="Nhóm quyền" value={permissionPanel} onChange={setPermissionPanel} options={[{ value: 'screens', label: 'Quyền theo màn hình' }, { value: 'business', label: 'Quyền nghiệp vụ' }]} /> : undefined}>
          {permissionPanel === 'screens' && <SimpleDataTable<MenuItemData> rowKey="id" columns={[matrixColumns[0], { title: 'Quyền theo màn hình', children: matrixColumns.slice(1) }]} dataSource={role ? matrixRows : []} scroll={{ x: 605 }} pagination={{ defaultPageSize: 20 }} />}
          {permissionPanel === 'business' && <>
            <SimpleDataTable<PermissionItem> rowKey="id" dataSource={businessPermissions} scroll={{ x: 650 }} pagination={{ defaultPageSize: 10 }} columns={[
              { title: 'Chức năng', key: 'module', width: 165, render: (_, p) => moduleLabel(p.module) },
              { title: 'Quyền sử dụng', key: 'name', width: 350, render: (_, p) => permissionLabel(p) },
              { title: 'Cấp quyền', width: 95, align: 'center', render: (_, p) => <Checkbox aria-label={`Cấp quyền: ${permissionLabel(p)}`} checked={role?.roleCode === 'ADMIN' || checked.has(p.id)} disabled={!canEditPermissions || saving || stale || (!admin && !data.ownPermissions.includes(p.code) && !(role?.permissionIds || []).includes(p.id))} onChange={event => { setDraft(previous => event.target.checked ? [...new Set([...previous, p.id])] : previous.filter(id => id !== p.id)); setDirty(true) }} /> },
            ]} />
          </>}

          </ManagementPanel>} />}
    </ManagementWorkspace>
    <FormDrawer saveDisabled={!can(editingUser ? userPermissions.update : userPermissions.create)} width={560} formId={userFormId} saving={saving} title={editingUser ? 'Sửa tài khoản' : 'Tạo tài khoản'} subtitle={editingUser?.username} open={userOpen} onCancel={() => setUserOpen(false)}>
      <Form id={userFormId} disabled={saving} validateMessages={vietnameseValidation} form={userForm} layout="vertical" onFinish={async values => { const success = await run(() => editingUser ? rbacService.updateUser(editingUser.id, values) : rbacService.createUser(values), 'Đã lưu tài khoản'); if (success) setUserOpen(false) }}>
        {!editingUser && <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, whitespace: true }, { max: 50 }]}><Input /></Form.Item>}
        <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, whitespace: true }, { max: 100 }]}><Input /></Form.Item>
        <Form.Item name="email" label="Thư điện tử" rules={[{ required: true }, { type: 'email' }, { max: 120 }]}><Input /></Form.Item>
        <Form.Item name="phone" label="Điện thoại" rules={[{ max: 30 }]}><Input maxLength={30} /></Form.Item>
        {!editingUser && <Form.Item name="password" label="Mật khẩu" rules={[{ required: true }, { min: 6, max: 100 }]}><Input.Password /></Form.Item>}
        <Form.Item name="userType" label="Loại hồ sơ" rules={[{ required: true }]}><Select disabled={!!editingUser} options={[{ value: 'ADMIN', label: 'Quản trị viên' }, { value: 'LECTURER', label: 'Giảng viên' }, { value: 'STUDENT', label: 'Sinh viên' }]} /></Form.Item>
        {editingUser && <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}><Select options={[{ value: 'ACTIVE', label: 'Hoạt động' }, { value: 'INACTIVE', label: 'Khóa tài khoản' }]} /></Form.Item>}
        <p className={styles.note}>Tài khoản tự nhận vai trò nền theo loại hồ sơ. Giảng viên có thể được gán thêm nhiệm vụ Khoa hoặc Hội đồng.</p>
      </Form>
    </FormDrawer>
    {/* importUsers() notifies rbac listeners, so the list reloads itself after a real import. */}
    <UserImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    <Modal title="Vai trò người dùng" subtitle={memberUser?.fullName} open={!!memberUser} onCancel={() => setMemberUser(null)} footer={<Button action="cancel" onClick={() => setMemberUser(null)}>Đóng</Button>} destroyOnHidden>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <p className={styles.note}>Vai trò quyết định quyền truy cập. Chọn phạm vi toàn hệ thống hoặc chỉ một đợt đồ án.</p>
        {data.memberships.filter(m => m.userId === memberUser?.id).map(m => <div key={m.id}><Space>
          <Tag>{(() => { const assigned = data.roles.find(r => r.id === m.roleId); return assigned ? roleLabel(assigned) : 'Vai trò chưa xác định' })()}</Tag><span>{scopeLabel(m.thesisRoundId)}</span>
          <Popconfirm destructive disabled={!can(userPermissions.assignRole)} title="Bỏ vai trò này?" okText="Bỏ" cancelText="Hủy" onConfirm={() => run(() => rbacService.removeMember(m.id), 'Đã bỏ vai trò')}><Button action="delete" size="small" danger disabled={saving || !can(userPermissions.assignRole) || !data.roles.some(r => r.id === m.roleId && manageableRole(r) && (!['ADMIN','STUDENT','LECTURER'].includes(r.roleCode) || !!m.thesisRoundId))}>Bỏ</Button></Popconfirm>
        </Space></div>)}
        <label>Phạm vi áp dụng</label>
        <Select aria-label="Phạm vi vai trò" allowClear placeholder="Toàn hệ thống" value={roundId} onChange={value => { setRoundId(value); setMemberRoles([]) }} style={{ width: '100%' }} options={data.rounds.filter(r => r.active).map(r => ({ value: r.id, label: r.name }))} />
        <label>Vai trò cần gán</label>
        <Select aria-label="Vai trò cần gán" mode="multiple" showSearch optionFilterProp="label" placeholder="Chọn vai trò" value={memberRoles} onChange={setMemberRoles} style={{ width: '100%' }} options={data.roles.filter(r => manageableRole(r) && memberUser?.userType === 'LECTURER' && ['FACULTY_STAFF', 'COMMITTEE'].includes(r.roleCode) && (r.roleCode !== 'ADMIN' || (admin && !roundId)) && !data.memberships.some(m => m.userId === memberUser?.id && m.roleId === r.id && (m.thesisRoundId || undefined) === roundId)).map(r => ({ value: r.id, label: roleLabel(r) }))} />
        <Button action="assign" type="primary" loading={saving} disabled={!memberRoles.length || !can(userPermissions.assignRole)} onClick={async () => { if (!memberUser) return; if (await run(async () => { for (const id of memberRoles) await rbacService.addMember(memberUser.id, id, roundId) }, 'Đã gán vai trò')) setMemberRoles([]) }}>Gán vai trò</Button>
      </Space>
    </Modal>
  </>
}
