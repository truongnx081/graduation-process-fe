# Báo cáo kiểm thử Frontend

## 1. Công cụ sử dụng

- **Unit/Component test**: Vitest 5 + @testing-library/react (RTL) + jsdom. Cấu hình tại `vite.config.ts` (`test` block), setup tại `src/setupTests.ts`.
- **Coverage**: `@vitest/coverage-v8`, cấu hình ngưỡng `lines: 80` trong `vite.config.ts`.
- Scripts trong `package.json`: `test`, `test:coverage`, `test:ui`.

## 2. Kết quả Vitest

Chạy `npm run test:coverage`:

- **Test files**: 36 (35 pass, 1 fail)
- **Tests**: 230 tổng — **224 pass / 6 fail**
- Toàn bộ 6 test fail đều nằm trong `src/features/auth/pages/LoginPage/LoginPage.test.tsx`, ở kịch bản đăng ký tài khoản sinh viên (modal "Đăng ký"): lỗi `getByRole('button', { name: 'Đăng ký' })` không tìm thấy phần tử trong modal — có khả năng do nút gửi form đăng ký nằm ngoài vùng `dialog` mà test đang `within()`, hoặc nhãn nút đã đổi. Đây là lỗi test có sẵn từ trước (không phải do thay đổi trong lần làm việc này), cần người phụ trách phần Login xem lại.
- Các bộ test khác đã có sẵn (token/storage, `apiClient` — Bearer header + xử lý 401, phân quyền theo vai trò qua `PermissionContext`/`permissions.ts`/`menuConfig`, services, utils...) đều pass.

## 3. Coverage (tham khảo)

Do 1 file test fail, chạy coverage lần đầu không in được bảng tổng hợp (Vitest bỏ qua report khi có test fail ở chế độ mặc định). Chạy lại loại trừ file lỗi để lấy số liệu tham khảo:

```
Statements   : 7.55%  (797/10544)
Branches     : 4.77%  (462/9682)
Functions    : 8.6%   (188/2186)
Lines        : 9.66%  (553/5720)
```

Ngưỡng cấu hình (`lines: 80%`) **chưa đạt** — con số trên chỉ mang tính tham khảo vì nhiệm vụ không yêu cầu đạt ngưỡng coverage cụ thể, và bộ test hiện chỉ tập trung vào các phần lõi dễ test (utils, services, auth, permissions, một số UI component) chứ chưa phủ các màn hình nghiệp vụ lớn (workflow views, dashboard, admin...).

## 4. Playwright E2E (đã bỏ)

Trong lúc làm việc có thử nghiệm viết 1 kịch bản Playwright E2E cho luồng duyệt đồ án (SV nộp đề cương → Khoa duyệt → GVHD ký → Khoa duyệt cuối), chạy thật với backend + PostgreSQL đang sống. Quá trình thử nghiệm xác nhận được:

- **Nghiệp vụ backend đúng**: gọi thẳng API `/api/auth/register` và `/api/tasks/{id}/complete` xác nhận luồng đăng ký sinh viên mới, nộp đề cương, Khoa duyệt/từ chối đều hoạt động đúng khi gửi đúng định dạng dữ liệu.
- **Giao diện (trang đăng nhập, nộp đề cương) hoạt động đúng thực tế.**
- Tuy nhiên, việc tự động hoá thao tác trên các bảng danh sách tác vụ AntD (ô tìm kiếm tên đồ án, modal/drawer duyệt lồng nhau) chưa ổn định đủ để chạy lặp lại tin cậy trong thời gian cho phép — nhiều vòng sửa locator vẫn còn bị kẹt ở bước "tìm đúng dòng hồ sơ trong bảng tác vụ của Khoa".

Theo quyết định của người phụ trách, phần Playwright E2E đã được **gỡ bỏ khỏi commit này** để không đưa vào repo một E2E suite chưa ổn định. Có thể làm lại sau theo hướng lấy thẳng ID công việc qua API (thay vì gõ-tìm-kiếm trên giao diện) để tránh phụ thuộc vào thao tác bảng biểu dễ vỡ.

## 5. Bug/điểm bất thường phát hiện

- `LoginPage.test.tsx`: 6 test case liên quan luồng "Đăng ký tài khoản sinh viên" fail do không tìm thấy nút "Đăng ký" trong phạm vi `dialog` — cần kiểm tra lại cấu trúc modal đăng ký hoặc cập nhật lại test (không sửa trong phạm vi nhiệm vụ này vì yêu cầu không sửa code nghiệp vụ, và đây là test đã có sẵn từ trước).
- Chưa phát hiện thêm bug nghiệp vụ nào khác trong phạm vi thời gian/ngân sách của nhiệm vụ này (không khảo sát sâu do giới hạn ngân sách).

## 6. Khác

- `.gitignore` đã có sẵn `coverage/`, `playwright-report/`, `test-results/`.
- Đã cài thêm `@playwright/test` (devDependency) và trình duyệt Chromium cho Playwright trong môi trường làm việc.
