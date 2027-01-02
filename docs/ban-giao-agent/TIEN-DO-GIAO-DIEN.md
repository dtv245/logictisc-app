# Tiến độ đổi giao diện mới

Nguồn yêu cầu: `CHUYEN-GIAO-DIEN-MOI.md` ở thư mục gốc. Cập nhật sau mỗi việc. Mất ngữ cảnh thì đọc lại tệp này rồi làm tiếp.

Trạng thái: `chưa`, `đang làm`, `xong`, `kẹt` (kèm lý do).

## Các PR

Thứ tự gộp: 31, 32, 33, 34 (bốn PR form), rồi năm PR dưới đây theo đúng số.

| Số | Nhánh | Đặt trên | Link | Trạng thái |
|---|---|---|---|---|
| 1 | `feat/ui-nen-mau` | `feat/form-tai-chinh-luong` | https://github.com/dtv245/logictisc-app/pull/35 | xong |
| 2 | `feat/ui-khung-app` | `feat/ui-nen-mau` | https://github.com/dtv245/logictisc-app/pull/36 | xong |
| 3 | `feat/ui-danh-sach-va-form` | `feat/ui-khung-app` | https://github.com/dtv245/logictisc-app/pull/37 | xong |
| 4 | `feat/ui-dieu-phoi` | `feat/ui-danh-sach-va-form` | https://github.com/dtv245/logictisc-app/pull/38 | xong |
| 5 | `feat/ui-tong-quan-bao-cao` | `feat/ui-dieu-phoi` | https://github.com/dtv245/logictisc-app/pull/39 | xong |

## Việc

### PR 1, mục 3

| Mục | Việc | Trạng thái | Phần không làm và lý do |
|---|---|---|---|
| 3.1, 3.2 | Bảng màu tím, nền sáng và nền tối, theo bản vá | xong | |
| 3.3 | Phông Inter nằm trong app | xong | |
| 3.3 | Cỡ chữ tên trang, tiêu đề, bảng, số lớn; số thẳng cột | xong | |
| 3.3 | Quầng tím quanh ô đang nhập, viền đỏ của ô lỗi | xong | |
| 3.3 | Biểu tượng `lucide-react` ở phần chung | xong | Mũi tên của ô chọn, dấu sắp xếp của bảng và biểu tượng lịch vẫn của antd: antd không cho thay ở cấu hình chung |
| 3.4 | Viết lại 7 bài kiểm thử màu | xong | |
| 3.5 | Dấu xe, điểm A và B, tuyến đường, cụm xe | xong | |
| 3.5 | Khung thông tin, nút phóng to, khung thay bản đồ theo nền tối | xong | |
| 3.5 | Trang giới thiệu cho khách | xong | Ảnh nền `hero-containers.webp` trong repo là tệp rỗng 0 byte từ trước, cần ảnh thật |
| 3.5 | Thanh sức chứa màu tím, quá tải màu đỏ | xong | |
| 3.5 | Nhãn trạng thái bo tròn, có chấm, bỏ viền | xong | |

### PR 2, mục 4

| Mục | Việc | Trạng thái | Phần không làm và lý do |
|---|---|---|---|
| 4.1 | Cột biểu tượng rộng 64, mở rộng 220, nhớ lựa chọn | xong | |
| 4.1 | Thứ tự mục, bảng con khi bấm, mục đang mở màu tím | xong | Mục "Báo cáo" sẽ thêm ở PR 5 cùng route `/reports` để tránh liên kết 404 |
| 4.1 | Thông báo, cài đặt, tài khoản ở dưới cùng | xong | |
| 4.2 | Thanh ngữ cảnh 56: tên trang, tab, ô tìm, nút chính | xong | |
| 4.2 | Nhãn "Cập nhật HH:mm" | xong | |
| 4.2 | Vị trí thông báo góc | xong | |
| 4.3 | Màn hẹp dưới 992 | xong | |
| 4.3 | Khung trong Lark | xong | |
| 4.3 | Khóa chuyển trang | xong | |

### PR 3, mục 6

| Mục | Việc | Trạng thái | Phần không làm và lý do |
|---|---|---|---|
| 6.1 | Kiểu bảng chung, cột đứng yên | xong | |
| 6.1 | Tab trạng thái lên thanh, bộ lọc trong thẻ bảng | xong | Số đơn trên từng tab trạng thái chỉ hiện ở các màn có API trả số (tài xế, lợi nhuận); các danh sách khác thiếu API đếm theo trạng thái (mục 9) |
| 6.1 | Khung xám khi tải, màn trống, màn lỗi | xong | |
| 6.1 | Đơn hàng còn 8 cột | xong | |
| 6.1 | Các danh sách khác tối đa 8 cột ở 1440 | xong | Hóa đơn gộp 9 → 8 cột; mọi danh sách còn lại đều ≤ 8 cột |
| 6.2 | Ngăn xem nhanh 480 | xong | |
| 6.3 | Ngăn tạo và sửa đơn hàng 680 | xong | Dải "AI điền sẵn từ tin Zalo" chưa có backend (mục 9) |
| 6.3 | Ngăn tạo và sửa chuyến xe 680 | xong | |
| 6.3 | Sửa C-01, C-02 trong `CHUAN-FORM.md` | xong | |

### PR 4, mục 5

| Mục | Việc | Trạng thái | Phần không làm và lý do |
|---|---|---|---|
| 5.1 | Ba tab dùng chung một bản đồ, giữ mọi link cũ | xong | Bộ lọc ngày, kho, loại xe trên thanh: API hàng chờ chưa nhận (mục 9) |
| 5.1 | Tab Hàng chờ | xong | |
| 5.1 | Tab Theo dõi | xong | Cột trái vẫn là danh sách xe như trước, không phải danh sách chuyến, để còn thấy xe trống và xe ngừng |
| 5.1 | Tab Chờ duyệt | xong | Duyệt phụ phí, đổi xe, giảm giá: chưa có API (mục 9) |
| 5.1 | Màn 1280 và màn hẹp | xong | |
| 5.2 | Nội dung thẻ đơn, thẻ xe, thẻ tiến trình | xong | Chi phí tuyến và giờ lái liên tục: chưa có API (mục 9) |
| 5.3 | Đổi thứ tự điểm dừng, ba trạng thái | xong | Không có dòng chi phí, không nêu lý do kẹt xe, không tự gửi Zalo: chưa có API (mục 9) |

### PR 5, mục 7 và 8

| Mục | Việc | Trạng thái | Phần không làm và lý do |
|---|---|---|---|
| 7 | Sắp lại Tổng quan, giữ đủ thẻ | xong | "So với hôm qua", "so với tuần trước": API vận hành không có kỳ trước nên không ghi |
| 7 | Báo cáo thành trang `/reports` | xong | Chỉ có kỳ tháng; báo cáo tuần và quý chưa có API (mục 9) |
| 7 | Biểu đồ | xong | |
| 8 | Hóa đơn, phiếu thu, lợi nhuận | xong | |
| 8 | Quyết toán, bảng lương | xong | "Tải phiếu PDF" vẫn mờ: lệnh đang khóa, giữ nguyên |
| 8 | Khách hàng, kho bãi, chấm công, giấy tờ, tài liệu | xong | |
| 8 | Cài đặt, trang trong Lark | xong | |
| 8 | Trang tài xế trên điện thoại, trang khách hàng | xong | Gửi yêu cầu từ trang khách hàng mở thư soạn sẵn: chưa có API nhận yêu cầu. Ảnh `public/images/customer/hero-containers.webp` là tệp rỗng, cần ảnh thật |
| 10 | Đổi nốt biểu tượng cũ, xóa code không dùng | xong | |

## Tự quyết

- Phông Inter dùng bản 5.3.2 của gói, không lấy 6.0.1 vì bản đó mới ra một ngày.
- Dấu xe giữ năm màu trạng thái của app (trễ, đang chạy, sẵn sàng, bảo dưỡng, ngừng). Bản vẽ chỉ có ba, dùng ba thì mất thông tin người dùng đang đọc được.
- Dấu xe luôn đứng thẳng. Hướng đi là mũi tên nhỏ ngoài vòng tròn, trước đây là cả hình xe xoay.
- Tuyến đường luôn xanh dương phần còn phải đi, xám phần đã đi. Xe trễ báo bằng chấm đỏ, không tô đỏ cả tuyến nữa.
- Tiêu đề trong khung thông tin trên bản đồ dùng chữ xanh, đỏ đậm hơn màu ghim để đủ tương phản.
- Trang giới thiệu cho khách luôn nền tối như trước, đổi vàng và đen sang tím và các màu nền tối của app. Sửa luôn nút bị khung hỏi giá che và chữ trong logo bị cắt.
- PR 2: chưa thêm mục "Báo cáo" vào menu trái khi route `/reports` chưa tồn tại (sẽ thêm ở PR 5); nhấn `Escape` trên menu thu gọn đóng bảng con nổi và trả tiêu điểm về biểu tượng nhóm; ở dải 1200–1359px thu ô tìm nhanh còn 180px (ẩn chữ `Ctrl K`) để tên trang luôn nằm một dòng và tab không bị cắt.
- PR 3: gắn mã phiên nạp trang (`drawerSession`) vào `location.state` của ngăn 680px để mở trong app thì hiện ngăn trên nền danh sách (không tải lại bảng phía sau), còn F5 tải lại hoặc mở trực tiếp URL thì mở trang đầy đủ; giữ `ProfitTable` ở khung xám trong nhịp chờ `tenant` ban đầu thay vì chớp trạng thái rỗng; cột trạng thái Đơn hàng rộng 190px kèm biển số xe để không bị cắt chữ ở 1440 và 1280.
- PR 4, bố cục: từ 1281 đến 1439 chỉ mở một cột mỗi lúc; link có sẵn đơn hoặc xe thì mở cột phải; màn xếp dọc mà chưa chọn xe thì ẩn cột chi tiết; thẻ tiến trình chừa một dải dưới để logo và ghi công Mapbox luôn nhìn thấy.
- PR 4, nội dung: số trên tab Chờ duyệt là số đơn, không phải số đề xuất; phím mũi tên đổi đơn nhưng không đổi cột, bấm hoặc Enter mới đổi; ô dặn AI và nút chạy nằm ở cột phải; bảng lý do loại xe gộp vào thẻ xe; nút "Tạo đơn hàng" có cả ở Theo dõi; duyệt hoặc từ chối xong thì chuyển sang đơn kế tiếp; `/tms/approvals` vẫn dẫn về `/tms/dispatch`.
- PR 4, đổi thứ tự điểm dừng: nhãn là "Gợi ý" chứ không phải "AI gợi ý" vì đây là phép tính, không phải AI viết; nhãn trễ trên thẻ tính theo điểm cuối, giống thẻ tiến trình; viền đỏ khi điểm cuối đang trễ, tím khi không trễ, xanh lá khi đã áp dụng; bấm "Bỏ qua" hoặc "Hoàn tác" thì không đề xuất lại cho tới khi chuyến có thay đổi; thẻ giữ nguyên trong lúc gửi, tuyến mới vẽ xong mới báo đã đổi.
- PR 5, Tổng quan: bản đồ thấp lại còn 460px để hàng "Chuyến hôm nay" lộ ra ngay ở màn 1440x900; "Việc cần làm" hiện 7 việc đầu, phần còn lại vẫn mở được như cũ; "Sự cố" và "Giấy tờ" xếp chồng cạnh "Lịch xe" để không thừa khoảng trống; nút "Điều phối" trong thẻ "Đơn chưa có xe" thành nút thường vì nút tím đã có trên thanh.
- PR 5, Báo cáo: nút làm mới và "Xuất báo cáo" nằm trên thanh; "Chi phí theo loại" đổi từ xanh dương sang tím (một dãy một màu); link cũ `?tab=business` của người không có quyền vẫn ở lại Tổng quan.
- PR 5, các màn khác: tab của "Giấy tờ sắp hết hạn" và "Cài đặt AI" lên thanh trên; tab của "Lợi nhuận" và "Thông báo" ở lại trong thẻ vì các ô số phía trên dùng chung cho mọi tab. Trên điện thoại ẩn đường dẫn phía trên tên trang và cho tên trang xuống tối đa hai dòng; khi thanh chật, ô tìm nhanh co lại trước, tab co sau.
- PR 5, Chính sách lương: gộp còn sáu cột và dùng bảng chung; "Chỉ đọc" là chữ kèm lời giải thích, không còn là nút mờ; "Tạo phiên bản mới" trong bảng phiên bản chỉ hiện với người có quyền đó.
- PR 5, trang 403 và 404: bỏ hình minh họa của thư viện, dùng biểu tượng cùng bộ với app.
- PR 5, trang giới thiệu cho khách: nút của khung hỏi giá trước đây bấm không có gì xảy ra. Chưa có API nhận yêu cầu nên nút đổi thành "Gửi yêu cầu" và mở thư soạn sẵn tới địa chỉ liên hệ đã có trên trang.
- PR 5, dọn code: xóa `TripCreateModal` vì không màn nào mở nữa từ PR 3; bốn bài kiểm tra của nó chuyển nguyên sang ngăn tạo chuyến đang dùng (`src/pages/trips/create.test.tsx`), không bỏ bài nào. Gói `@ant-design/icons` vẫn nằm trong `package.json` vì antd cần, nhưng `src` không còn gọi trực tiếp.
- PR 5, sửa sau khi soát ảnh: thẻ tóm tắt ở form lập hóa đơn, ghi phiếu thu, tạo đơn và thêm tài xế thẳng hàng với thẻ bên trái; ô tìm của danh sách rộng 260px và trên điện thoại chiếm cả hàng; dòng mô tả của Chính sách lương viết ngắn lại để không bị cắt.
- PR 5, sửa hai lỗi có từ PR trước, thấy khi soát lại: trong ngăn tạo đơn và chuyến, dòng báo lỗi đè lên nhãn bên dưới (PR 3); ở menu thu gọn, nhấn Enter rồi Escape thật nhanh thì mất tiêu điểm bàn phím (PR 2). Cả hai có bài e2e canh.
