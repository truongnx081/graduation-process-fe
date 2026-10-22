## Bố cục nội dung ngắn và nộp đề cương

- ContentColumns dành cho các khối liên quan: tiến độ/thông tin đăng ký, phản hồi/chỉnh sửa đề cương. Hai cột trên màn rộng, một cột dưới 1100px, chiều cao theo nội dung.
- FormGrid chia các trường đăng ký thành hai cột, về một cột dưới 700px. Vùng nhập đề cương dùng toàn bộ chiều rộng thay cho giới hạn 700px.
- Bảng dữ liệu vẫn lấp đầy vùng còn lại; biểu mẫu và card không bị ép giãn theo bảng.

## Điều chỉnh bố cục theo phản hồi

- Giữ tên trang ở bên trái toolbar của ManagementWorkspace, cùng hàng các nút thao tác. Không hiển thị mô tả dài bên dưới.
- FilterPanel là khối tham số lọc dùng chung, chứa các FilterField độc lập, nhãn luôn hiện, tìm kiếm/đặt lại và thu gọn. Trường đơn không kéo dài hết màn.
- Bảng danh sách trong workspace dùng chiều cao còn lại thay cho giới hạn 440px; màn có nội dung phụ vẫn cuộn.
- Tiêu đề cột bảng căn trái; nội dung dữ liệu căn trái. Radio/checkbox chọn dòng giữ vị trí giữa cột.

# Chuẩn UI dùng chung — 23/10/2026

Phần này là chuẩn hiện hành; ghi chép bên dưới là lịch sử, không dùng các kích thước hoặc màu cũ để triển khai màn mới.

- Nguồn token duy nhất: src/components/ui/UIProvider/tokens.ts. Theme Ant Design đọc cùng token; UIProvider cài biến CSS lên :root để cả portal popup kế thừa. tokens.css giữ phần tương thích dark mode.
- Chữ nội dung 14px, bảng 13px; control thường 38px, small 34px. Roboto hỗ trợ tiếng Việt. Màu chính xanh học thuật; nền sáng; thông báo và StatusBadge dùng màu ngữ nghĩa.
- Mọi control runtime trong features/layout đi qua @/components/ui. Type vẫn được phép import trực tiếp từ vendor. RichTextEditor, ProposalReader và SignaturePad dùng cùng Button/Popup.
- ManagementWorkspace hiển thị PageHeader, toolbar, bộ lọc có nhãn, vùng dữ liệu cuộn. Màn ngoài workspace cuộn ở vùng nội dung AppLayout.
- SimpleDataTable và TreeDataTable dùng chung TableStyles/_grid.scss. Header xanh đậm, chữ trắng, dữ liệu 13px, nền chọn dòng xanh nhạt. AppTable là bảng nền; alias Table được cung cấp để tương thích.
- Input/Input.TextArea/Input.Password nhận theme chung. FormModal dùng nút submit liên kết formId. Popup/Modal dùng vùng cuộn, footer cố định, không đóng bằng nền theo mặc định.
- Popup variant="workspace" dành cho tài liệu; không kế thừa padding của form. ReviewLayout gom vùng thông tin, tài liệu, phản hồi và tự xếp dọc ở màn <=900px. ReportReviewModal áp dụng mẫu này.
- DeadlineIndicator hiển thị ngày giờ và nhãn sắp đến hạn/quá hạn, độc lập với trạng thái duyệt. Đã dùng trong tác vụ, hồ sơ trễ hạn và chi tiết xét duyệt báo cáo.
- Preview độc lập: /ui-preview.html, dữ liệu minh họa không gọi API. Có bảng, form, popup chi tiết, vùng xét duyệt và hạn xử lý.
- Kiểm tra tự động: npm run build, npm run lint, npm run check:ui. Không tạo control mới trực tiếp trong feature.

## Phạm vi xác minh

Đã kiểm tra preview trên trình duyệt: mở popup, báo lỗi trường bắt buộc, submit hợp lệ không ghi dữ liệu; kiểm tra bố cục màn nhỏ và desktop. Các kiểm tra này không thay thế kiểm thử API và toàn bộ luồng theo tài khoản thực tế.

## Ghi chép các đợt trước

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
bộ lọc nền xanh nhạt #f0f6fc có thể thu gọn, vùng bảng bên dưới tận dụng chiều cao còn lại.
Bảng có tiêu đề xám, đường kẻ cả hàng và cột, dòng được chọn xanh nhạt #e8f2ff,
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

## Chuẩn common hiện tại (06/10/2026)

- Mọi control runtime trong features/layout import từ `@/components/ui`; chỉ type có thể import trực tiếp từ Ant Design.
- `UIProvider` cung cấp theme, tiếng Việt và context thông báo. Theme ở `src/components/ui/UIProvider/theme.ts`; kiểu popup ở `ui.scss`. Không thêm ghi đè global cho padding input, chiều cao nút hay modal.
- `Button` và `Input` sử dụng Ant Design, giữ tương thích props trang đăng nhập. `InputText` là alias của `Input`; có `Input.Password`, `Input.TextArea`, `Input.Search`, `Input.OTP`. Label tự sinh ID duy nhất; lỗi nối với trường qua aria-describedby.
- `Select`, `DatePicker`, `InputNumber`, `Checkbox`, `Radio`, `Switch`, `Upload` và các control chuẩn khác giữ đầy đủ API gốc, nhận theme từ UIProvider. Không cần wrapper trống cho từng control.
- `Popup` (alias `Modal`) dùng cho chi tiết hoặc popup tự cấu hình. `FormModal` dùng cho form có nút Lưu gắn với formId; các form cũ dùng `Modal` cũng đi qua cùng Popup. Popup có vùng nội dung cuộn, nút cuối cố định và không đóng khi bấm nền theo mặc định.
- `Popconfirm` có nhãn tiếng Việt. Xác nhận bằng code dùng `App.useApp().modal` để kế thừa provider.
- `ErrorState`, `EmptyState`, `LoadingState`, `AccessDenied` là các trạng thái tái sử dụng. `Alert`, `Toast` dùng cùng màu và kiểu thông báo.
- `AppTable` là lớp nền của các bảng. `SimpleDataTable` cho danh sách quản trị, `TreeDataTable` cho phân cấp. `DataTable`/`CustomTable` giữ để tương thích các bố cục hiện có; không tạo thêm bảng độc lập cho màn hình mới.
- Input/nút tiêu chuẩn cao 38px; toolbar quản trị dùng 34px. Bộ lọc có nền nhẹ, nhãn tối dễ đọc; popup bo góc 14px và khoảng cách đồng nhất.
- Xem bộ common tại `/ui-preview.html` khi chạy dev. Đây là trang riêng dùng dữ liệu minh họa, không gọi API và không nằm trong entry bản dựng production.
- Chạy `npm run check:ui` để phát hiện import runtime trực tiếp từ Ant Design hoặc control HTML riêng trong features/layout. Kiểm tra này cũng được chạy cùng `npm run lint`.

### Xác minh đợt chuyển đổi

- Build production và kiểm tra TypeScript đạt; lint không có lỗi, còn cảnh báo React ở mã cũ.
- `check:ui` đạt: features/layout không còn import control runtime trực tiếp từ Ant Design hoặc tự khai báo button/input/select/textarea/table HTML.
- Đã thử trên trình duyệt: đăng nhập và popup đăng ký; popup minh họa trên viewport 1280×900 và 390×844; lỗi trường bắt buộc và submit hợp lệ; tìm kiếm, đặt lại, chọn dòng, thu gọn bộ lọc; popup xác nhận; bật/tắt mật khẩu bằng bàn phím.
- Các thao tác submit chỉ thực hiện trên trang minh họa không có API. Chưa kiểm thử toàn bộ nghiệp vụ sau đăng nhập hoặc lưu dữ liệu thật.
`Button action="add|edit|save|cancel|view|…"` chọn icon theo chức năng từ registry dùng chung; `icon`/`leftIcon` tường minh được ưu tiên. Popup và hộp xác nhận có icon ở cả nút xác nhận và hủy. Không suy đoán icon từ nội dung nhãn khi chạy ứng dụng.

Header cột dùng nền xanh đậm `--ds-table-header-bg`, chữ trắng và đường phân cách rõ. Header, thân bảng và footer nằm trong một khung viền bo góc chung. Footer dùng `--ds-table-footer-bg`, hiển thị khoảng bản ghi và trang hiện tại nền xanh. Quy tắc nút phân trang nằm tại `TableStyles/_pagination.scss`, dùng chung cho bảng phẳng, cây, AppTable và CustomTable. Đã kiểm tra chuyển trang và bố cục điện thoại.

## Năm học & Học kỳ

Trang `/rounds/academic-years` hiển thị hai bảng dùng common: năm học và học kỳ thuộc năm đang chọn. Cả hai dùng `pagination={false}`. Đường dẫn `/rounds/semesters` cũ cũng mở trang này. Chọn năm khác xóa lựa chọn học kỳ cũ. Thêm/sửa dùng FormModal; mã năm học tự sinh từ năm bắt đầu. Quyền ghi chỉ dành cho ADMIN, tương ứng với API backend.

Giao diện sinh viên đã bỏ khối chào hỏi, hướng dẫn theo dõi đăng ký và dòng mô tả đăng ký nhóm phía trên bộ lọc; thông tin đợt, trạng thái đăng ký và hồ sơ vẫn giữ nguyên.
