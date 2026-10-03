import React, { useState, useEffect, useCallback } from 'react'
import {
  Card,
  Button,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  Space,
  Drawer,
  Checkbox,
  message,
  Typography,
  Popconfirm,
  Row,
  Col,
  Alert,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { CheckCircleOutlined, KeyOutlined, LinkOutlined } from '@ant-design/icons'
import {
  rbacService,
  type UserItem,
  type RoleItem,
  type PermissionItem,
  type MenuItemData,
  subscribeRbacChanges,
} from '@/services/api/rbacService'
import { ContentCard, PageContainer } from '@/components/ui/PageLayout'
import { SimpleDataTable, SimpleTableText } from '@/components/ui/SimpleDataTable'

const { Text } = Typography
const { Option } = Select

export interface RbacManagementViewProps {
  activeTab?: string
  onNavigateToTab?: (tabKey: string, to?: string) => void
}

export const RbacManagementView: React.FC<RbacManagementViewProps> = ({
  activeTab = 'users',
}) => {
  const [loading, setLoading] = useState(false)
  const activeTabKey = activeTab

  // Data states
  const [users, setUsers] = useState<UserItem[]>([])
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [permissions, setPermissions] = useState<PermissionItem[]>([])
  const [menus, setMenus] = useState<MenuItemData[]>([])

  // Search & Filter states
  const [userSearch, setUserSearch] = useState<string>('')
  const [userTypeFilter, setUserTypeFilter] = useState<string>('ALL')

  const [roleSearch, setRoleSearch] = useState<string>('')

  const [permSearch, setPermSearch] = useState<string>('')
  const [permModuleFilter, setPermModuleFilter] = useState<string>('ALL')

  const [menuSearch, setMenuSearch] = useState<string>('')

  // Modal states
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false)
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false)
  const [selectedUserForRole, setSelectedUserForRole] = useState<UserItem | null>(null)

  const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false)
  const [isRolePermDrawerOpen, setIsRolePermDrawerOpen] = useState(false)
  const [selectedRoleForPerm, setSelectedRoleForPerm] = useState<RoleItem | null>(null)
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([])

  const [isAddPermModalOpen, setIsAddPermModalOpen] = useState(false)

  const [isAddMenuModalOpen, setIsAddMenuModalOpen] = useState(false)
  const [isEditMenuModalOpen, setIsEditMenuModalOpen] = useState(false)
  const [selectedMenuForEdit, setSelectedMenuForEdit] = useState<MenuItemData | null>(null)

  // Forms
  const [userForm] = Form.useForm()
  const [assignRoleForm] = Form.useForm()
  const [roleForm] = Form.useForm()
  const [permForm] = Form.useForm()
  const [menuForm] = Form.useForm()
  const [editMenuForm] = Form.useForm()

  // Load all RBAC data
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [uList, rList, pList, mList] = await Promise.all([
        rbacService.getUsers(),
        rbacService.getRoles(),
        rbacService.getPermissions(),
        rbacService.getMenus(),
      ])
      setUsers(uList)
      setRoles(rList)
      setPermissions(pList)
      setMenus(mList)
    } catch {
      message.error('Không thể tải dữ liệu phân quyền.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
    const unsubscribe = subscribeRbacChanges(() => {
      loadData()
    })
    return unsubscribe
  }, [loadData])

  // ==================== USER HANDLERS ====================
  const handleCreateUser = async (values: any) => {
    try {
      await rbacService.createUser({
        username: values.username,
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        userType: values.userType,
        roleId: values.roleId,
        departmentName: values.departmentName,
      })
      message.success(`Đã thêm người dùng ${values.fullName} thành công!`)
      setIsAddUserModalOpen(false)
      userForm.resetFields()
    } catch {
      message.error('Thêm người dùng thất bại!')
    }
  }

  const handleOpenAssignRole = (user: UserItem) => {
    setSelectedUserForRole(user)
    const currentRole = roles.find((role) => user.roles.includes(role.roleCode))
    assignRoleForm.setFieldsValue({
      roleId: currentRole?.id,
    })
    setIsAssignRoleModalOpen(true)
  }

  const handleAssignRoleSubmit = async (values: any) => {
    if (!selectedUserForRole) return
    try {
      await rbacService.assignRoleToUser(
        selectedUserForRole.id,
        values.roleId
      )
      const assignedRole = roles.find((role) => role.id === values.roleId)
      message.success(`Đã gán vai trò ${assignedRole?.roleCode || values.roleId} cho ${selectedUserForRole.fullName}!`)
      setIsAssignRoleModalOpen(false)
    } catch {
      message.error('Gán vai trò thất bại!')
    }
  }

  // ==================== ROLE HANDLERS ====================
  const handleCreateRole = async (values: any) => {
    try {
      await rbacService.createRole({
        roleCode: values.roleCode,
        roleName: values.roleName,
      })
      message.success(`Đã tạo vai trò ${values.roleCode} thành công!`)
      setIsAddRoleModalOpen(false)
      roleForm.resetFields()
    } catch {
      message.error('Tạo vai trò thất bại!')
    }
  }

  const handleOpenRolePermDrawer = (role: RoleItem) => {
    setSelectedRoleForPerm(role)
    setSelectedPermissionIds(role.permissionIds || [])
    setIsRolePermDrawerOpen(true)
  }

  const handleSaveRolePermissions = async () => {
    if (!selectedRoleForPerm) return
    try {
      await rbacService.assignRolePermissions(
        selectedRoleForPerm.id,
        selectedPermissionIds
      )
      message.success(`Đã cập nhật ${selectedPermissionIds.length} quyền cho vai trò ${selectedRoleForPerm.roleCode}!`)
      setIsRolePermDrawerOpen(false)
    } catch {
      message.error('Cập nhật quyền thất bại!')
    }
  }

  // ==================== PERMISSION HANDLERS ====================
  const handleCreatePermission = async (values: any) => {
    try {
      await rbacService.createPermission({
        code: values.code,
        name: values.name,
        module: values.module,
      })
      message.success(`Đã tạo quyền ${values.code} thành công!`)
      setIsAddPermModalOpen(false)
      permForm.resetFields()
    } catch {
      message.error('Tạo quyền thất bại!')
    }
  }

  // ==================== MENU HANDLERS ====================
  const handleCreateMenu = async (values: any) => {
    try {
      const newMenu = await rbacService.createMenu({
        parentId: values.parentId === 'ROOT' ? null : values.parentId,
        code: values.code,
        label: values.label,
        icon: values.icon || 'FileTextOutlined',
        path: values.path,
        permissionCode: values.permissionCode === 'NONE' ? null : values.permissionCode,
        sortOrder: Number(values.sortOrder) || 50,
        active: true,
      })
      message.success(`Đã thêm menu "${newMenu.label}" với URL "${newMenu.path}"!`)
      setIsAddMenuModalOpen(false)
      menuForm.resetFields()
    } catch {
      message.error('Thêm menu thất bại!')
    }
  }

  const handleOpenEditMenu = (menu: MenuItemData) => {
    setSelectedMenuForEdit(menu)
    editMenuForm.setFieldsValue({
      label: menu.label,
      path: menu.path,
      permissionCode: menu.permissionCode || 'NONE',
      sortOrder: menu.sortOrder,
      active: menu.active,
    })
    setIsEditMenuModalOpen(true)
  }

  const handleSaveEditMenu = async (values: any) => {
    if (!selectedMenuForEdit) return
    try {
      await rbacService.updateMenu(selectedMenuForEdit.id, {
        label: values.label,
        path: values.path,
        permissionCode: values.permissionCode === 'NONE' ? null : values.permissionCode,
        sortOrder: values.sortOrder,
        active: values.active,
      })
      message.success(`Đã cập nhật menu "${values.label}" thành công!`)
      setIsEditMenuModalOpen(false)
    } catch {
      message.error('Cập nhật menu thất bại!')
    }
  }

  const handleDeleteMenu = async (id: string) => {
    try {
      await rbacService.deleteMenu(id)
      message.success('Đã xóa menu thành công!')
    } catch {
      message.error('Không thể xóa menu!')
    }
  }

  // Flatten menus for table or tree display
  const flattenMenus = (
    items: MenuItemData[],
    parentLabel = 'Gốc (Root)'
  ): Array<MenuItemData & { parentName: string }> => {
    let result: Array<MenuItemData & { parentName: string }> = []
    for (const item of items) {
      result.push({ ...item, parentName: parentLabel })
      if (item.children && item.children.length > 0) {
        result = result.concat(flattenMenus(item.children, item.label))
      }
    }
    return result
  }

  const flatMenuList = flattenMenus(menus)

  // Filtered datasets for common DataTables
  const filteredUsers = users.filter((u) => {
    const matchSearch =
      !userSearch ||
      u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
    const matchType = userTypeFilter === 'ALL' || u.userType === userTypeFilter
    return matchSearch && matchType
  })

  const filteredRoles = roles.filter((r) => {
    return (
      !roleSearch ||
      r.roleCode.toLowerCase().includes(roleSearch.toLowerCase()) ||
      r.roleName.toLowerCase().includes(roleSearch.toLowerCase())
    )
  })

  const filteredPermissions = permissions.filter((p) => {
    const matchSearch =
      !permSearch ||
      p.code.toLowerCase().includes(permSearch.toLowerCase()) ||
      p.name.toLowerCase().includes(permSearch.toLowerCase())
    const matchModule = permModuleFilter === 'ALL' || p.module === permModuleFilter
    return matchSearch && matchModule
  })

  const filteredMenus = flatMenuList.filter((m) => {
    return (
      !menuSearch ||
      m.label.toLowerCase().includes(menuSearch.toLowerCase()) ||
      m.code.toLowerCase().includes(menuSearch.toLowerCase()) ||
      m.path.toLowerCase().includes(menuSearch.toLowerCase()) ||
      (m.permissionCode && m.permissionCode.toLowerCase().includes(menuSearch.toLowerCase()))
    )
  })

  const formatList = (values?: string[]) => {
    if (!values || values.length === 0) return 'Chưa có'
    return values.join(', ')
  }

  const userTypeNameMap: Record<string, string> = {
    ADMIN: 'Quản trị viên',
    STAFF: 'Cán bộ khoa',
    LECTURER: 'Giảng viên',
    STUDENT: 'Sinh viên',
  }

  const defaultRoleNameMap: Record<string, string> = {
    ADMIN: 'Quản trị viên hệ thống',
    FACULTY_STAFF: 'Cán bộ khoa',
    LECTURER: 'Giảng viên',
    STUDENT: 'Sinh viên',
    COMMITTEE: 'Hội đồng bảo vệ',
  }

  const roleNameMap = roles.reduce<Record<string, string>>((acc, role) => {
    acc[role.roleCode] = defaultRoleNameMap[role.roleCode] || role.roleName
    return acc
  }, { ...defaultRoleNameMap })

  const getUserTypeName = (type?: string) => (type ? userTypeNameMap[type] || type : 'Chưa có')

  const getRoleNames = (roleCodes?: string[]) => {
    if (!roleCodes || roleCodes.length === 0) return 'Chưa có'
    return roleCodes.map((code) => roleNameMap[code] || code).join(', ')
  }

  // ==================== COLUMNS DEFINITIONS ====================
  const userColumns: ColumnsType<UserItem> = [
    {
      title: 'Tài khoản',
      dataIndex: 'username',
      key: 'username',
      width: 150,
      render: (username) => <SimpleTableText variant="strong">{username}</SimpleTableText>,
    },
    {
      title: 'Họ tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (fullName, r) => (
        <div>
          <SimpleTableText variant="strong" block>{fullName}</SimpleTableText>
          {r.departmentName && (
            <SimpleTableText variant="muted" block>{r.departmentName}</SimpleTableText>
          )}
        </div>
      ),
    },
    {
      title: 'Email liên hệ',
      dataIndex: 'email',
      key: 'email',
      render: (email) => <SimpleTableText>{email}</SimpleTableText>,
    },
    {
      title: 'Phân loại',
      dataIndex: 'userType',
      key: 'userType',
      width: 120,
      render: (type) => <SimpleTableText>{getUserTypeName(type)}</SimpleTableText>,
    },
    {
      title: 'Vai trò',
      key: 'roles',
      render: (_, r) => <SimpleTableText>{getRoleNames(r.roles)}</SimpleTableText>,
    },
    {
      title: 'Tổng quyền',
      key: 'permCount',
      align: 'center',
      className: 'simple-table__number',
      width: 110,
      render: (_, r) => r.permissions.length,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <SimpleTableText variant={status === 'ACTIVE' ? 'success' : 'inactive'}>
          {status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa'}
        </SimpleTableText>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'right',
      className: 'simple-table__actions',
      width: 120,
      render: (_, r) => (
        <Button size="small" onClick={() => handleOpenAssignRole(r)}>
          Gán role
        </Button>
      ),
    },
  ]

  const roleColumns: ColumnsType<RoleItem> = [
    {
      title: 'Mã vai trò',
      dataIndex: 'roleCode',
      key: 'roleCode',
      width: 180,
      render: (code) => <SimpleTableText variant="code">{code}</SimpleTableText>,
    },
    {
      title: 'Tên vai trò',
      dataIndex: 'roleName',
      key: 'roleName',
      render: (name) => <SimpleTableText variant="strong">{name}</SimpleTableText>,
    },
    {
      title: 'Số quyền',
      key: 'count',
      align: 'center',
      className: 'simple-table__number',
      width: 110,
      render: (_, r) => r.permissionCodes?.length || 0,
    },
    {
      title: 'Danh sách quyền',
      key: 'codes',
      ellipsis: true,
      render: (_, r) => <SimpleTableText>{formatList(r.permissionCodes)}</SimpleTableText>,
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'right',
      className: 'simple-table__actions',
      width: 120,
      render: (_, r) => (
        <Button size="small" onClick={() => handleOpenRolePermDrawer(r)}>
          Phân quyền
        </Button>
      ),
    },
  ]

  const permColumns: ColumnsType<PermissionItem> = [
    {
      title: 'Mã quyền',
      dataIndex: 'code',
      key: 'code',
      width: 220,
      render: (code) => <SimpleTableText variant="code">{code}</SimpleTableText>,
    },
    {
      title: 'Tên quyền hạn',
      dataIndex: 'name',
      key: 'name',
      render: (name) => <SimpleTableText variant="strong">{name}</SimpleTableText>,
    },
    {
      title: 'Phân hệ / Module',
      dataIndex: 'module',
      key: 'module',
      width: 180,
      render: (module) => <SimpleTableText>{module}</SimpleTableText>,
    },
  ]

  const menuColumns: ColumnsType<MenuItemData & { parentName: string }> = [
    {
      title: 'Tên menu',
      key: 'label',
      width: 200,
      render: (_, r) => (
        <SimpleTableText variant={r.parentId ? 'default' : 'strong'}>
          {r.parentId ? `- ${r.label}` : r.label}
        </SimpleTableText>
      ),
    },
    {
      title: 'Mã menu',
      dataIndex: 'code',
      key: 'code',
      width: 150,
      render: (code) => <SimpleTableText variant="code">{code}</SimpleTableText>,
    },
    {
      title: 'Đường dẫn',
      dataIndex: 'path',
      key: 'path',
      width: 190,
      render: (path) => <SimpleTableText variant="path">{path}</SimpleTableText>,
    },
    {
      title: 'Menu cha',
      dataIndex: 'parentName',
      key: 'parentName',
      width: 160,
      render: (parentName) => <SimpleTableText>{parentName}</SimpleTableText>,
    },
    {
      title: 'Quyền yêu cầu',
      dataIndex: 'permissionCode',
      key: 'permissionCode',
      width: 170,
      render: (code) => <SimpleTableText variant="code">{code}</SimpleTableText>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'active',
      key: 'active',
      width: 120,
      render: (active) => (
        <SimpleTableText variant={active ? 'success' : 'inactive'}>
          {active ? 'Hiển thị' : 'Đang ẩn'}
        </SimpleTableText>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      align: 'right',
      className: 'simple-table__actions',
      width: 120,
      render: (_, r) => (
        <Space size="small">
          <Button size="small" onClick={() => handleOpenEditMenu(r)}>
            Sửa
          </Button>

          <Popconfirm
            title="Xác nhận xóa menu này?"
            onConfirm={() => handleDeleteMenu(r.id)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button size="small">Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  // Group permissions by module for the Permission Matrix Drawer
  const permsByModule = permissions.reduce((acc, p) => {
    const mod = p.module || 'KHÁC'
    if (!acc[mod]) acc[mod] = []
    acc[mod].push(p)
    return acc
  }, {} as Record<string, PermissionItem[]>)

  const renderActiveContent = () => {
    switch (activeTabKey) {
      case 'roles':
        return (
          <SimpleDataTable<RoleItem>
            columns={roleColumns}
            dataSource={filteredRoles}
            rowKey="id"
            loading={loading}
            title="Nhóm vai trò"
            totalCount={filteredRoles.length}
            searchPlaceholder="Tìm mã vai trò, tên vai trò..."
            searchValue={roleSearch}
            onSearch={setRoleSearch}
            onRefresh={loadData}
            refreshLoading={loading}
            primaryAction={{
              label: 'Thêm',
              onClick: () => setIsAddRoleModalOpen(true),
            }}
            pagination={{ pageSize: 20 }}
          />
        )

      case 'permissions':
        return (
          <SimpleDataTable<PermissionItem>
            columns={permColumns}
            dataSource={filteredPermissions}
            rowKey="id"
            loading={loading}
            title="Danh mục quyền"
            totalCount={filteredPermissions.length}
            searchPlaceholder="Tìm mã quyền, tên quyền..."
            searchValue={permSearch}
            onSearch={setPermSearch}
            onRefresh={loadData}
            refreshLoading={loading}
            primaryAction={{
              label: 'Thêm',
              onClick: () => setIsAddPermModalOpen(true),
            }}
            extraFilters={
              <Select
                value={permModuleFilter}
                onChange={setPermModuleFilter}
                style={{ width: 180 }}
              >
                <Option value="ALL">Tất cả Phân hệ</Option>
                {Array.from(new Set(permissions.map((p) => p.module))).map((mod) => (
                  <Option key={mod} value={mod}>
                    {mod}
                  </Option>
                ))}
              </Select>
            }
            pagination={{ pageSize: 20 }}
          />
        )

      case 'menus':
        return (
          <div>

            <SimpleDataTable<MenuItemData & { parentName: string }>
              columns={menuColumns}
              dataSource={filteredMenus}
              rowKey="id"
              loading={loading}
              title="Menu & URL"
              totalCount={filteredMenus.length}
              searchPlaceholder="Tìm tên menu, code, URL..."
              searchValue={menuSearch}
              onSearch={setMenuSearch}
              onRefresh={loadData}
              refreshLoading={loading}
              primaryAction={{
                label: 'Thêm',
                onClick: () => setIsAddMenuModalOpen(true),
              }}
              pagination={{ pageSize: 20 }}
            />
          </div>
        )

      case 'users':
      default:
        return (
          <SimpleDataTable<UserItem>
            columns={userColumns}
            dataSource={filteredUsers}
            rowKey="id"
            loading={loading}
            title="Tài khoản người dùng"
            totalCount={filteredUsers.length}
            searchPlaceholder="Tìm họ tên, username, email..."
            searchValue={userSearch}
            onSearch={setUserSearch}
            onRefresh={loadData}
            refreshLoading={loading}
            primaryAction={{
              label: 'Thêm',
              onClick: () => setIsAddUserModalOpen(true),
            }}
            extraFilters={
              <Select
                value={userTypeFilter}
                onChange={setUserTypeFilter}
                style={{ width: 170 }}
              >
                <Option value="ALL">Tất cả loại tài khoản</Option>
                <Option value="ADMIN">ADMIN</Option>
                <Option value="STAFF">STAFF (Cán bộ)</Option>
                <Option value="LECTURER">LECTURER (Giảng viên)</Option>
                <Option value="STUDENT">STUDENT (Sinh viên)</Option>
              </Select>
            }
            pagination={{ pageSize: 20 }}
          />
        )
    }
  }
  return (
    <PageContainer compact>
      <ContentCard>
        {renderActiveContent()}
      </ContentCard>
      {/* ================= MODAL: THÊM USER ================= */}
      <Modal
        title="Thêm Người dùng mới"
        open={isAddUserModalOpen}
        onCancel={() => setIsAddUserModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={userForm}
          layout="vertical"
          onFinish={handleCreateUser}
          initialValues={{ userType: 'LECTURER' }}
        >
          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
          >
            <Input placeholder="Ví dụ: TS. Lê Văn Thắng" />
          </Form.Item>

          <Form.Item
            name="username"
            label="Tên đăng nhập (Username)"
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
          >
            <Input placeholder="Ví dụ: thang.lv" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Địa chỉ Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không hợp lệ' },
            ]}
          >
            <Input placeholder="Ví dụ: thang.lv@university.edu.vn" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Nhập mật khẩu ban đầu" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="userType"
                label="Loại người dùng"
                rules={[{ required: true }]}
              >
                <Select>
                  <Option value="ADMIN">Quản trị viên (ADMIN)</Option>
                  <Option value="STAFF">Cán bộ Khoa (STAFF)</Option>
                  <Option value="LECTURER">Giảng viên (LECTURER)</Option>
                  <Option value="STUDENT">Sinh viên (STUDENT)</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="roleId"
                label="Gán Vai trò ban đầu"
                rules={[{ required: true }]}
              >
                <Select>
                  {roles.map((r) => (
                    <Option key={r.id} value={r.id}>
                      {r.roleName} ({r.roleCode})
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="departmentName" label="Đơn vị / Khoa">
            <Input placeholder="Ví dụ: Khoa Công nghệ Thông tin" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAddUserModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Tạo người dùng
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* ================= MODAL: GÁN ROLE CHO USER ================= */}
      <Modal
        title={`Gán Vai trò cho người dùng: ${selectedUserForRole?.fullName}`}
        open={isAssignRoleModalOpen}
        onCancel={() => setIsAssignRoleModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={assignRoleForm} layout="vertical" onFinish={handleAssignRoleSubmit}>
          <Form.Item
            name="roleId"
            label="Chọn Vai trò cần gán"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select size="large">
              {roles.map((r) => (
                <Option key={r.id} value={r.id}>
                  {r.roleName} ({r.roleCode}) - {r.permissionCodes?.length || 0} quyền
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAssignRoleModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Xác nhận gán vai trò
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* ================= MODAL: TẠO ROLE ================= */}
      <Modal
        title="Tạo Vai trò mới (Role)"
        open={isAddRoleModalOpen}
        onCancel={() => setIsAddRoleModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={roleForm} layout="vertical" onFinish={handleCreateRole}>
          <Form.Item
            name="roleCode"
            label="Mã vai trò (Role Code)"
            rules={[{ required: true, message: 'Vui lòng nhập mã vai trò' }]}
          >
            <Input placeholder="Ví dụ: DEPARTMENT_HEAD, LAB_ADMIN" style={{ textTransform: 'uppercase' }} />
          </Form.Item>

          <Form.Item
            name="roleName"
            label="Tên vai trò"
            rules={[{ required: true, message: 'Vui lòng nhập tên vai trò' }]}
          >
            <Input placeholder="Ví dụ: Trưởng Bộ môn, Quản trị Phòng Lab" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAddRoleModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Tạo vai trò
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* ================= DRAWER: PHÂN QUYỀN (PERMISSION MATRIX) ================= */}
      <Drawer
        title={
          <Space>
            <KeyOutlined style={{ color: '#0051d5' }} />
            <span>Phân quyền cho vai trò: <strong>{selectedRoleForPerm?.roleName}</strong> ({selectedRoleForPerm?.roleCode})</span>
          </Space>
        }
        width={640}
        open={isRolePermDrawerOpen}
        onClose={() => setIsRolePermDrawerOpen(false)}
        extra={
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={handleSaveRolePermissions}
            style={{ background: '#0051d5' }}
          >
            Lưu thay đổi phân quyền
          </Button>
        }
      >
        <div style={{ marginBottom: 16 }}>
          <Alert
            message={`Đã chọn ${selectedPermissionIds.length} / ${permissions.length} quyền`}
            type="info"
            showIcon
          />
        </div>

        {Object.entries(permsByModule).map(([moduleName, modulePerms]) => (
          <Card
            key={moduleName}
            title={
              <Space>
                <Tag color="blue">{moduleName}</Tag>
                <Text style={{ fontSize: 13 }}>({modulePerms.length} quyền)</Text>
              </Space>
            }
            size="small"
            style={{ marginBottom: 16, borderRadius: 8 }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {modulePerms.map((p) => {
                const checked = selectedPermissionIds.includes(p.id)
                return (
                  <Checkbox
                    key={p.id}
                    checked={checked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedPermissionIds((prev) => [...prev, p.id])
                      } else {
                        setSelectedPermissionIds((prev) => prev.filter((id) => id !== p.id))
                      }
                    }}
                  >
                    <Space>
                      <Tag color="purple" style={{ fontSize: 12 }}>{p.code}</Tag>
                      <Text style={{ fontSize: 13 }}>{p.name}</Text>
                    </Space>
                  </Checkbox>
                )
              })}
            </Space>
          </Card>
        ))}
      </Drawer>

      {/* ================= MODAL: THÊM PERMISSION ================= */}
      <Modal
        title="Thêm Quyền hạn mới (Permission)"
        open={isAddPermModalOpen}
        onCancel={() => setIsAddPermModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={permForm}
          layout="vertical"
          onFinish={handleCreatePermission}
          initialValues={{ module: 'VẬN HÀNH' }}
        >
          <Form.Item
            name="code"
            label="Mã quyền (Permission Code)"
            rules={[{ required: true, message: 'Vui lòng nhập mã quyền' }]}
          >
            <Input placeholder="Ví dụ: THESIS_CROSS_EVALUATE" style={{ textTransform: 'uppercase' }} />
          </Form.Item>

          <Form.Item
            name="name"
            label="Tên quyền hạn"
            rules={[{ required: true, message: 'Vui lòng nhập tên quyền hạn' }]}
          >
            <Input placeholder="Ví dụ: Đánh giá chấm chéo đồ án giữa các bộ môn" />
          </Form.Item>

          <Form.Item
            name="module"
            label="Phân hệ / Module"
            rules={[{ required: true, message: 'Vui lòng chọn hoặc nhập phân hệ' }]}
          >
            <Select>
              <Option value="TỔNG QUAN">TỔNG QUAN</Option>
              <Option value="VẬN HÀNH">VẬN HÀNH</Option>
              <Option value="HỒ SƠ & TIẾN ĐỘ">HỒ SƠ &amp; TIẾN ĐỘ</Option>
              <Option value="HỘI ĐỒNG">HỘI ĐỒNG</Option>
              <Option value="CẤU HÌNH">CẤU HÌNH</Option>
              <Option value="HỆ THỐNG">HỆ THỐNG</Option>
              <Option value="SINH VIÊN">SINH VIÊN</Option>
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAddPermModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Tạo quyền
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* ================= MODAL: THÊM MENU ================= */}
      <Modal
        title="Thêm Menu mới &amp; Gắn URL, Phân quyền"
        open={isAddMenuModalOpen}
        onCancel={() => setIsAddMenuModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={menuForm}
          layout="vertical"
          onFinish={handleCreateMenu}
          initialValues={{
            parentId: 'ROOT',
            permissionCode: 'NONE',
            sortOrder: 50,
          }}
        >
          <Form.Item
            name="parentId"
            label="Menu cha (Nhóm cha)"
          >
            <Select>
              <Option value="ROOT">-- Là Menu gốc (Cấp cao nhất) --</Option>
              {menus
                .filter((m) => !m.parentId)
                .map((m) => (
                  <Option key={m.id} value={m.id}>
                    📁 {m.label} ({m.code})
                  </Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="label"
            label="Tên hiển thị của Menu"
            rules={[{ required: true, message: 'Vui lòng nhập tên menu' }]}
          >
            <Input placeholder="Ví dụ: Chấm chéo đồ án" />
          </Form.Item>

          <Form.Item
            name="code"
            label="Mã định danh Menu (Code)"
            rules={[{ required: true, message: 'Vui lòng nhập mã menu' }]}
          >
            <Input placeholder="Ví dụ: cham-cheo-do-an" />
          </Form.Item>

          <Form.Item
            name="path"
            label="Đường dẫn URL / Path (FE sẽ bắt url này)"
            rules={[{ required: true, message: 'Vui lòng nhập đường dẫn URL' }]}
            extra="Ví dụ: /van-hanh/cham-cheo hoặc /cross-evaluation. Nếu route này chưa có màn hình giao diện, FE sẽ trỏ về trang 404 Not Found."
          >
            <Input prefix={<LinkOutlined />} placeholder="/van-hanh/cham-cheo" />
          </Form.Item>

          <Form.Item
            name="permissionCode"
            label="Gắn Mã quyền yêu cầu (Permission Code)"
            extra="Menu cha không cần gán quyền (chọn Không yêu cầu). Menu con nên gán quyền cụ thể."
          >
            <Select showSearch>
              <Option value="NONE">-- Không yêu cầu quyền (Công khai / Menu cha) --</Option>
              {permissions.map((p) => (
                <Option key={p.id} value={p.code}>
                  🔑 {p.code} - {p.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sortOrder" label="Thứ tự hiển thị">
                <Input type="number" placeholder="50" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="icon" label="Biểu tượng (Icon)" initialValue="FileTextOutlined">
                <Select>
                  <Option value="FileTextOutlined">FileTextOutlined</Option>
                  <Option value="CheckSquareOutlined">CheckSquareOutlined</Option>
                  <Option value="SafetyCertificateOutlined">SafetyCertificateOutlined</Option>
                  <Option value="BookOutlined">BookOutlined</Option>
                  <Option value="CalendarOutlined">CalendarOutlined</Option>
                  <Option value="BarChartOutlined">BarChartOutlined</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAddMenuModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Thêm Menu
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* ================= MODAL: SỬA MENU / ĐỔI PERMISSION ================= */}
      <Modal
        title={`Chỉnh sửa Menu: ${selectedMenuForEdit?.label}`}
        open={isEditMenuModalOpen}
        onCancel={() => setIsEditMenuModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={editMenuForm} layout="vertical" onFinish={handleSaveEditMenu}>
          <Form.Item
            name="label"
            label="Tên hiển thị"
            rules={[{ required: true, message: 'Vui lòng nhập tên menu' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="path"
            label="Đường dẫn URL / Path"
            rules={[{ required: true, message: 'Vui lòng nhập URL' }]}
          >
            <Input prefix={<LinkOutlined />} />
          </Form.Item>

          <Form.Item
            name="permissionCode"
            label="Gắn Mã Quyền (Permission Code)"
          >
            <Select showSearch>
              <Option value="NONE">-- Không yêu cầu quyền (Công khai / Menu cha) --</Option>
              {permissions.map((p) => (
                <Option key={p.id} value={p.code}>
                  🔑 {p.code} - {p.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sortOrder" label="Thứ tự hiển thị">
                <Input type="number" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="active" label="Trạng thái hiển thị">
                <Select>
                  <Option value={true}>Kích hoạt (Hiển thị)</Option>
                  <Option value={false}>Ẩn (Vô hiệu hóa)</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsEditMenuModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" style={{ background: '#0051d5' }}>
                Lưu thay đổi
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  )
}








