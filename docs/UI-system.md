# Bộ giao diện quản trị dùng chung

Tham khảo nguyên tắc hiển thị dữ liệu của Ant Design và bảng dữ liệu của Carbon:
- https://ant.design/docs/spec/data-display/
- https://v10.carbondesignsystem.com/components/data-table/usage/

## Thành phần

Import từ `@/components/ui`:

| Thành phần | Cách dùng |
| --- | --- |
| PageHeader | Tiêu đề trang, mô tả ngắn, ngữ cảnh và các nút cấp trang |
| EntityCell | Tên và thông tin phụ trong bảng, tùy chọn ảnh chữ cái |
| StatusBadge | Nhãn có chữ và dấu trạng thái: success, warning, danger, neutral |
| FormSection | Nhóm trường có tiêu đề và mô tả |
| FilterPanel / FilterField | Tìm kiếm, đặt lại và thu gọn; Enter thực hiện tìm kiếm |
| TableToolbar | Thanh thao tác và thông tin dòng đang chọn |
| SimpleDataTable | Bảng phẳng, trạng thái rỗng, chọn dòng, cuộn và phân trang |
| TreeDataTable | Bảng phân cấp và các chức năng tương tự bảng phẳng |
| FormModal | Biểu mẫu cuộn độc lập, nút Hủy / Lưu gắn bằng formId |

`TableToolbar.actions` nhận danh sách `{ key, content }` theo thứ tự hiển thị.
Có đường phân cách giữa các thao tác. `content` có thể là Button hoặc Popconfirm bọc Button.
`selectionLabel` mô tả dòng đang chọn. API onAdd/onEdit/onDelete/extraRight cũ vẫn được hỗ trợ.

## Quy ước

Roboto được tải từ gói nội bộ, gồm ký tự tiếng Việt. Chữ nội dung 14px, tiêu đề trang 26px (22px trên điện thoại).
Màu dùng token trong styles/tokens.css. Khoảng cách theo 8 / 12 / 16 / 24px.
Bảng dùng đường phân cách ngang, nền tiêu đề nhạt, dòng được chọn nền xanh nhạt.
Không thêm CSS riêng cho padding, màu tiêu đề hoặc phông chữ của mỗi bảng.
Giữ ngữ nghĩa chữ của trạng thái; không chỉ dùng màu.

Bảng quản trị chọn một dòng bằng radio. Thêm, chỉnh sửa, gán vai trò hoặc xóa nằm ở toolbar,
không đặt cột thao tác. Quyền và lựa chọn quyết định trạng thái disabled của nút.
Mỗi FormModal dùng formId riêng (React useId) trùng với id của Form.

## Phạm vi áp dụng và kiểm tra

Đã áp dụng trực tiếp cho Người dùng, Vai trò & Phân quyền, Cấu hình menu.
Theme và các thành phần dùng chung ảnh hưởng các màn hình đang sử dụng chúng.
Các màn hình nghiệp vụ chưa được chuyển toàn bộ bố cục sang mẫu mới.

Menu điều hướng chuyển thành bảng mở trên điện thoại (<=600px), có nút đóng và lớp nền;
chọn màn hình tự đóng menu. Bảng rộng cuộn ngang, không ép chữ vào cột quá nhỏ.
Màn hình phân quyền cuộn dọc, vùng ma trận có chiều cao tối thiểu để tránh bị ép chỉ còn một dòng.

Kiểm tra: bản dựng production, lint; kiểm tra trình duyệt chọn dòng và mở/hủy biểu mẫu,
điều hướng, bố cục máy tính và điện thoại. Không ghi dữ liệu trong kiểm tra giao diện.

## Phạm vi thiết kế lại

Giữ nguyên menu điều hướng hai cột và thanh header hiện có theo yêu cầu người dùng.
Chỉ thiết kế lại vùng nội dung từng màn hình. Bộ lọc của danh sách Người dùng và Cấu hình menu
được đặt cùng khung với toolbar và bảng. Biến thể `FilterPanel embedded` giữ nhãn truy cập
cho trình đọc màn hình nhưng thu gọn phần nhìn.

## Mẫu bảng nghiệp vụ theo ảnh tham khảo của người dùng

ManagementWorkspace là khung chuẩn cho ba màn hình RBAC. Breadcrumb nhỏ, toolbar cố định,
bộ lọc nền xanh #6097b4 có thể thu gọn, vùng bảng bên dưới tận dụng chiều cao còn lại.
Bảng có tiêu đề xám, đường kẻ cả hàng và cột, dòng được chọn xanh nhạt #b8e7fa,
chữ 12px và phân trang ở dưới bên trái. Menu điều hướng hiện có giữ nguyên.

Màn hình Vai trò & Phân quyền dùng hai bảng: chọn vai trò bên trái và ma trận quyền bên phải.
Nút Lưu phân quyền nằm trên toolbar; logic xác nhận, quyền xem tiên quyết, bảo vệ ADMIN
và cảnh báo dữ liệu cũ giữ nguyên. Bộ quyền nền tảng không thêm mô hình nhóm thứ hai.

Cách dùng: truyền title, filters (FilterField), actions ({key,content}), onSearch/onReset,
loading và nội dung bảng vào ManagementWorkspace. FormModal vẫn là biểu mẫu dùng chung.

## Cột danh sách Người dùng

Họ và tên, Tên đăng nhập, Thư điện tử, Vai trò, Trạng thái.
Loại hồ sơ chỉ có trong biểu mẫu tài khoản; không phải quyền RBAC và không cần ở danh sách.
Mỗi vai trò xuất hiện một lần dù được gán ở nhiều đợt. Phạm vi hiển thị khi trỏ vào vai trò,
và chi tiết từng lần gán vẫn có trong hộp Gán vai trò. Không thay đổi dữ liệu hay quyền.
Đã bỏ ô tìm kiếm chung trên header theo yêu cầu; bộ lọc của từng màn hình giữ nguyên.

## Kiểm tra khối trang dùng chung

Ba màn hình Người dùng, Vai trò & Phân quyền, Cấu hình menu dùng ManagementWorkspace
cho breadcrumb/tiêu đề, toolbar, bộ lọc tham số, nút tìm kiếm/đặt lại/thu gọn và trạng thái tải dữ liệu.
Breadcrumb cấu hình bằng prop breadcrumb để dùng cho các nhóm nghiệp vụ khác.

ManagementSplitPane và ManagementPanel dùng cho khối hai bảng, tiêu đề bảng phụ,
thông báo và nhóm quyền. SimpleDataTable / TreeDataTable dùng cùng SimpleTableHeader,
SimpleTableFooter, ScrollArea. Kiểu lưới/header/dòng chọn nằm trong ManagementWorkspace.module.scss.
Radio chọn dòng và bấm vào dòng dùng singleRowSelection, áp dụng cả bảng phẳng và bảng cây;
bấm nút mở nhánh, ô nhập hoặc điều khiển trong ô không làm chọn nhầm dòng.

Đã bỏ nút Mở rộng tất cả ở Cấu hình menu. Mở từng nhánh bằng nút của dòng; lọc vẫn tự mở
các nhánh chứa kết quả. Tên cột, trường tham số, API và quyền được giữ là cấu hình của trang.
Phạm vi chuyển đổi là ba màn hình RBAC; các màn hình nghiệp vụ khác chưa được chuyển hết.
