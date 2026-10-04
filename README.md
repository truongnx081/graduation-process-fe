# EduPortal DATN — Frontend

Yêu cầu Node.js 22.12+ (hoặc Node 24) và npm. Khởi tạo/chạy backend theo [README backend](../graduation-process-be/README.md) trước.

```powershell
npm ci
npm run dev
```

Mở `http://localhost:5173`. Username mặc định là `admin`; mật khẩu nằm trong `.local.properties` riêng của backend, được tạo bởi script setup. API mặc định `http://localhost:8080/api`; có thể đổi bằng `.env.local` với `VITE_API_URL`.

Phần Người dùng & Phân quyền gồm quản lý tài khoản, phân quyền năm role cố định và cấu hình menu. Chọn Sinh viên chỉ hiển thị quyền thuộc phạm vi Sinh viên; BE cũng kiểm tra cùng giới hạn. Đổi quyền xong F5 để cập nhật. Tạo tài khoản tự gán role nền; Giảng viên có thể thêm nhiệm vụ Khoa/Hội đồng. Không có role GVHD hoặc loại hồ sơ STAFF.

Kiểm tra: `npm run build`, `npm run lint`.

## Ghi chú công cụ frontend

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
