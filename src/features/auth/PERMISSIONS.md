# Quyền theo màn hình

Mỗi màn hình khai báo mã quyền trong file `*.permissions.ts` cạnh feature (ví dụ `workflow/Department.permissions.ts`, `admin/pages/RbacManagement/UserManagement.permissions.ts`). Mã phải trùng danh mục backend.

```tsx
const can = usePermissions()
<Button permission={departmentPermissions.create}>Thêm</Button>
<FormModal saveDisabled={!can(departmentPermissions.update)} />
```

Dùng cùng quyền cho nút, modal xác nhận và thao tác lưu. Không dùng tên role để quyết định quyền CRUD. Vai trò/loại hồ sơ vẫn có thể dùng để hiển thị nhãn, chọn dashboard hoặc bộ lọc nghiệp vụ; quyền xử lý và phạm vi tài nguyên cuối cùng do backend kiểm tra.

PermissionContext nhận quyền hiệu lực từ `/auth/me`, gồm quyền role sau khi trừ giới hạn user. ADMIN cũng dùng danh sách quyền BE trả về; FE không tự bỏ qua kiểm tra menu theo tên role. Quyền được cập nhật khi focus, theo chu kỳ 30 giây, sau chỉnh sửa RBAC và khi API trả 403.
