import { userOverridePermissions } from '@/features/admin/pages/RbacManagement/UserPermissions.permissions'
import { useEffect, useRef, useState } from 'react'
import { AccessDenied, Alert, App, Button, Checkbox, ErrorState, ManagementWorkspace, Select, SimpleDataTable, Space, Tag } from '@/components/ui'
import { rbacService, type MenuItemData, type RbacSetupData, type UserPermissionSnapshot } from '@/services/api/rbacService'
import { usePermissions } from '@/features/auth/PermissionContext'

const actions: Record<string,string> = { VIEW: 'Truy cập', CREATE: 'Thêm', UPDATE: 'Sửa', DELETE: 'Xóa', APPROVE: 'Duyệt / Công bố', ASSIGN_ROLE: 'Gán vai trò', EXPORT: 'Xuất' }

export function UserPermissionsView() {
  const can = usePermissions()
  const { message } = App.useApp()
  const [setup, setSetup] = useState<RbacSetupData>()
  const [userId, setUserId] = useState('')
  const [roundId, setRoundId] = useState<string>()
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
  const mayLeave = () => !dirty || window.confirm('Bỏ thay đổi quyền chưa lưu?')
  const save = async () => {
    if (!snapshot || loading || saving) return
    setSaving(true); setError('')
    try {
      const updated = await rbacService.saveUserPermissions(userId, draft, snapshot.version, roundId)
      setSnapshot(updated); setDraft(updated.deniedPermissionIds); message.success('Đã lưu. API áp dụng ngay; giao diện user tự cập nhật tối đa 30 giây.')
    } catch (e) { setError((e as Error).message) }
    finally { setSaving(false) }
  }
  if (!can(userOverridePermissions.view)) return <AccessDenied />
  const catalogue = setup?.permissions.filter(p => p.enabled && p.action) || []
  const rows = (setup?.menus || []).filter(m => catalogue.some(p => p.menuCode === m.code &&
    (snapshot?.inheritedCodes.includes(p.code) || draft.includes(p.id) || snapshot?.globalDeniedPermissionIds.includes(p.id))))
  const globallyDenied = (id: string) => !!roundId && !!snapshot?.globalDeniedPermissionIds.includes(id)
  const user = setup?.users.find(u => u.id === userId)
  return <ManagementWorkspace title="Phân quyền người dùng" loading={loading} description="Vai trò cấp quyền nền. Chọn Chặn để giới hạn riêng; bỏ chặn để kế thừa quyền vai trò." actions={[
    { key: 'reload', content: <Button action="refresh" disabled={!userId || saving} onClick={() => { if (mayLeave()) void load(userId, roundId) }}>Tải lại</Button> },
    { key: 'restore', content: <Button action="refresh" disabled={!snapshot || snapshot.protectedAdmin || saving} onClick={() => setDraft([])}>Khôi phục theo role</Button> },
    { key: 'save', content: <Button action="save" type="primary" loading={saving} disabled={!can(userOverridePermissions.update) || !dirty || !snapshot || snapshot.protectedAdmin || loading} onClick={() => void save()}>Lưu giới hạn</Button> },
  ]}>
    <Space wrap style={{ marginBottom: 16 }}>
      <Select aria-label="Người dùng cần phân quyền" showSearch optionFilterProp="label" placeholder="Chọn người dùng" style={{ minWidth: 320 }} value={userId || undefined} disabled={saving}
        options={setup?.users.map(u => ({ value: u.id, label: `${u.fullName} (${u.username})` }))}
        onChange={id => { if (mayLeave()) { setUserId(id); void load(id, roundId) } }} />
      <Select aria-label="Phạm vi giới hạn" allowClear placeholder="Toàn hệ thống" style={{ minWidth: 240 }} value={roundId} disabled={saving}
        options={setup?.rounds.map(r => ({ value: r.id, label: r.name }))}
        onChange={id => { if (mayLeave()) { setRoundId(id); void load(userId, id) } }} />
      {user?.roles.map(role => <Tag key={role}>{role}</Tag>)}
    </Space>
    {error && <ErrorState message={error} />}
    {snapshot?.protectedAdmin && <Alert type="info" title="ADMIN hệ thống luôn toàn quyền và không thể bị giới hạn riêng." />}
    {roundId && <Alert type="info" title="Giới hạn toàn hệ thống luôn được ưu tiên. Khôi phục ở đợt này không bỏ giới hạn toàn hệ thống." />}
    <SimpleDataTable<MenuItemData> rowKey="id" dataSource={rows} scroll={{ x: 1100 }} columns={[
      { title: 'Màn hình', dataIndex: 'label', width: 230 },
      ...Object.entries(actions).filter(([action]) => catalogue.some(p => p.action === action)).map(([action,label]) => ({
        title: label, key: action, width: 145,
        render: (_: unknown, menu: MenuItemData) => {
          const permission = catalogue.find(p => p.menuCode === menu.code && p.action === action)
          if (!permission) return '—'
          const view = catalogue.find(p => p.code === menu.permissionCode)
          const inherited = !!snapshot?.inheritedCodes.includes(permission.code)
          const noView = !!view && (!snapshot?.inheritedCodes.includes(view.code) || draft.includes(view.id) || globallyDenied(view.id))
          const denied = draft.includes(permission.id)
          const blocked = globallyDenied(permission.id)
          const effective = inherited && !denied && !blocked && (action === 'VIEW' || !noView)
          return <div><Tag color={effective ? 'green' : 'default'}>{effective ? 'Cho phép' : 'Không có quyền'}</Tag>
            <Checkbox aria-label={`Chặn ${label}: ${menu.label}`} checked={denied || blocked}
              disabled={!can(userOverridePermissions.update) || saving || loading || snapshot?.protectedAdmin || blocked || (!inherited && !denied)}
              onChange={e => setDraft(previous => e.target.checked ? [...new Set([...previous, permission.id])] : previous.filter(id => id !== permission.id))}>
              {blocked ? 'Chặn toàn hệ thống' : 'Chặn riêng'}
            </Checkbox></div>
        },
      })),
    ]} pagination={{ defaultPageSize: 15 }} />
  </ManagementWorkspace>
}
