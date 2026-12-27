# Tiến độ dựng giao diện

Nguồn việc: `XAY-TAT-CA-CAC-MAN.md`. Trạng thái: `chưa làm`, `đang làm`, `xong`, `kẹt`.

| Số | Nhóm | Màn | Trạng thái | Nhánh | Chưa làm và lý do |
|---|---|---|---|---|---|
| 1 | A | M-02 Đơn hàng /loads | xong | feat/ui-van-hanh | Số đếm trên tab, tab Thiếu POD, tab Tin của khách: backend chưa có API |
| 2 | A | M-06 Chuyến xe /trips | xong | feat/ui-van-hanh | Cột tài xế, điểm xong, điểm kế tiếp, giờ dự kiến, hàng trên bảng: danh sách chuyến của backend chưa trả. Tab Trễ, Báo khách, Chi phí, Vì sao trễ: chưa có API |
| 3 | A | M-07 Chi tiết chuyến /trips/show/:id | xong | feat/ui-van-hanh | Phát lệnh, hoàn thành chuyến, hủy chuyến, POD, link Zalo, Đủ điều kiện chạy, giờ lái, cước và chi phí của chuyến, in giấy vận tải: chưa có API |
| 4 | A | M-04 Chi tiết đơn /loads/show/:id | xong | feat/ui-van-hanh | Tải và xác nhận POD, AI đọc ảnh POD, mã và trạng thái từng kiện, in tem QR, bảng kê của khách: chưa có API. Nhật ký đơn đã nối API nhưng backend chưa ghi sự kiện nào |
| 5 | A | M-03 Tạo đơn /loads/create | xong | feat/ui-van-hanh | Điền nhanh từ tin nhắn, mã kiện và tem, dài × rộng × cao mỗi kiện, khung giờ lấy giao, giá trị khai báo, yêu cầu giữ lạnh / không chồng / bửng nâng, hạn mức nợ: chưa có API nên không hiện |
| 6 | A | M-05 Điều phối /tms/dispatch | xong | feat/ui-van-hanh | Ba bước chọn đơn, lộ trình, chọn xe; kiểm 10 điều kiện; tab Đề xuất trước đây; link cũ tự chuyển |
| 7 | A | M-15 Bản đồ xe /tms/live-tracking | xong | feat/ui-van-hanh | Danh sách, bản đồ, thẻ xe; giao diện tối; điện thoại; lỗi, trống, không quyền, không có khóa Mapbox |
| 8 | A | M-01 Tổng quan /tms | xong | feat/ui-van-hanh | Tab vận hành và tab kinh doanh. KPI, bản đồ, việc cần làm, chuyến, lịch xe, tài xế, sự cố, giấy tờ; báo cáo tháng và nút xuất. |
| 9 | B | M-08 Xe /trucks | xong | feat/ui-doi-xe | Danh sách, ngăn xem nhanh có bản đồ, hồ sơ, thêm và sửa xe. Cột Tháng này, Bảo dưỡng tới, Giấy tờ gần hết hạn nhất, lọc tải trọng và thể tích thùng: backend chưa có |
| 10 | B | M-08 Tài xế /drivers | xong | feat/ui-doi-xe | Danh sách có tab đếm số người, ngăn xem nhanh có bản đồ, giấy tờ và điều kiện nhận chuyến. Lái liên tục, giờ lái tuần, km tháng, phép còn trên bảng, lọc hạng bằng và giấy tờ: backend chưa có |
| 11 | B | M-08 Hồ sơ tài xế /drivers/:id | xong | feat/ui-doi-xe | Bảy tab. Bỏ mã nhân viên, giờ lái, xem ảnh giấy tờ, tạm ứng, phiếu lương và yêu cầu đổi tài khoản vì chưa có API |
| 12 | B | M-08 Thêm tài xế /drivers/create | xong | feat/ui-doi-xe | Form một trang, danh sách điều kiện nhận chuyến, lưu từng phần và lưu lại phần lỗi. Chưa có tải ảnh, đọc bằng lái từ ảnh (thiếu API). |
| 13 | B | M-08 Khách hàng /customers | xong | feat/ui-doi-xe | Danh sách, ngăn xem nhanh, trang khách và form theo khung chung; mở đơn, hóa đơn từ trang khách thì chọn sẵn khách |
| 14 | B | M-08 Kho bãi /terminals | xong | feat/ui-doi-xe | Bảng địa điểm cạnh bản đồ đánh số, ngăn chi tiết, trang địa điểm có container, form ba ngôn ngữ; form đơn hàng nhắc khi hẹn ngoài giờ kho mở cửa |
| 15 | B | M-08 Chấm công /drivers/attendance | xong | feat/ui-doi-xe | Bảng công theo tuần, tháng; nhắc ca thiếu giờ ra kèm giờ kết thúc chuyến cuối; thêm, sửa, hủy ca; xuất Excel |
| 16 | B | M-09 Giấy tờ đến hạn /drivers/expiring | xong | feat/ui-doi-xe | Giấy tờ tài xế theo mốc 30, 7, 90 ngày, lọc theo loại, mở đúng phần giấy tờ, xuất Excel; chưa có giấy quá hạn và giấy tờ xe vì thiếu API |
| 17 | B | M-14 Tài liệu /documents | xong | feat/ui-doi-xe | Danh sách theo tám loại, lọc theo đơn hàng và xe, ngăn xem, mở hồ sơ gốc, xóa; chưa tải lên, xem trước, tải về vì thiếu API |
| 18 | C | M-10 Hóa đơn /invoices | xong | feat/ui-tai-chinh | Bốn ô số, tab theo trạng thái, việc làm tiếp trên từng dòng, ngăn xem có các khoản và lịch sử thu, xuất Excel. Tìm theo số hóa đơn, lọc theo kỳ, tab Quá hạn, cột Còn phải thu, số đếm trên tab, đơn chưa vào hóa đơn, soạn lời nhắc nợ: backend chưa có |
| 19 | C | M-10 Lập hóa đơn /invoices/create | xong | feat/ui-tai-chinh | Một hóa đơn gắn một đơn; gộp nhiều đơn chờ backend |
| 20 | C | M-11 Thanh toán /payments | xong | feat/ui-tai-chinh | Bỏ phần đọc sao kê và gợi ý ghép tiền vì chưa có API |
| 21 | C | M-11 Lợi nhuận /finance/profitability | xong | feat/ui-tai-chinh | Theo đơn thay cho theo chuyến; bỏ tab theo khách và ô chọn ngày vì chưa có API |
| 22 | C | M-12 Quyết toán /settlements | xong | feat/ui-tai-chinh | Danh sách, trang bốn bước, cảnh báo lệch km từ 10%, bảng in A4 cho tài xế ký. Chưa có: nút Chấp nhận km và Tính theo km kế hoạch, tiền điểm giao, ghi chú của tài xế, tên người lập và người duyệt vì thiếu API |
| 23 | C | M-13 Bảng lương /payroll | xong | feat/ui-tai-chinh | Lập bảng lương từ quyết toán đã khóa, năm bước duyệt, bảng lương từng tài xế có dòng cộng và Xuất Excel, phiếu lương và chi trả trong ngăn bên, đối soát chi trả. Chưa có: danh sách bảng lương, nút Trả lại để sửa, cột Lương cơ bản và Phụ cấp, tên người lập và người duyệt (xem API cần backend làm); lệnh "không phải trả" cho tài xế có thực nhận bằng 0 |
| 24 | D | LK-01 Đăng nhập /login | xong | feat/ui-man-moi | Giao diện theo bản vẽ, luồng đăng nhập giữ nguyên. Chưa có: tự đăng nhập khi mở trong Lark, tên người quản lý khi tài khoản chưa được cấp quyền, vì thiếu API |
| 25 | D | CD-01 Cài đặt AI /settings | xong | feat/ui-man-moi | 4 tab, chỉ xem, đọc từ ba API. Đã bỏ hộp cũ và xóa khóa lưu trong trình duyệt. Chưa có: tab Kết quả 30 ngày, lưu cài đặt, vì thiếu API |
| 26 | D | LK-05 Kết nối Lark /settings | xong | feat/ui-man-moi | Sau cờ larkSettings, mặc định tắt. Đủ thao tác và tình trạng trên dữ liệu mẫu trong e2e; app thật báo chưa kết nối vì chưa có API |
| 27 | D | LK-02 App trong Lark, máy tính | xong | feat/ui-man-moi | Sau cờ larkShell, mặc định tắt. Bỏ đầu trang của app, menu còn biểu tượng. Tự đăng nhập chưa có vì thiếu API |
| 28 | D | LK-03 App trong Lark, điện thoại | xong | feat/ui-man-moi | Sau cờ larkShell, mặc định tắt. Bốn con số, việc của tôi, thanh chuyển mục ở đáy. Số đơn thiếu POD để trống vì chưa có API |
| 29 | D | TX-01 Chuyến hôm nay /t/:token | xong | feat/ui-man-moi | Sau cờ driverTripLink, mặc định tắt. Đủ tình trạng, giữ thao tác khi mất sóng; app thật báo chưa kết nối vì chưa có API |
| 30 | D | TX-02 Điểm dừng /t/:token | xong | feat/ui-man-moi | Sau cờ driverTripLink. Từng bước một nút lớn, đứng xa hơn 500 m thì hỏi lại, mất sóng giữ giờ bấm. Chưa có API |
| 31 | D | TX-03 Chụp biên bản /t/:token | xong | feat/ui-man-moi | Sau cờ driverTripLink. Đủ ảnh, chữ ký, kiện hỏng, không ký. Chưa có API nhận và đọc ảnh |
| 32 | D | TX-04 Báo sự cố /t/:token | xong | feat/ui-man-moi | Sau cờ driverTripLink. Sáu loại, hai câu hỏi, ảnh, vị trí, theo dõi xử lý. Chưa có API |

## Pull request

| Nhóm | PR | CI |
|---|---|---|
| A Vận hành | https://github.com/dtv245/logictisc-app/pull/26 | xanh; dtv245 đã gộp vào main ngày 27/12/2026 |
| B Đội xe và khách hàng | https://github.com/dtv245/logictisc-app/pull/27 | xanh; dtv245 đã gộp vào main ngày 27/12/2026 |
| C Tài chính và lương | https://github.com/dtv245/logictisc-app/pull/28 | xanh (cả hai việc) |
| D Màn còn thiếu | https://github.com/dtv245/logictisc-app/pull/29 | xanh (cả hai việc) |

## API cần backend làm

- Đếm đơn theo trạng thái: `GET /api/loads/counts?search&customerId` trả `{ "status": số đơn }`, để ghi số trên tab (M-02)
- Lọc đơn thiếu POD: thêm `missingPod=true` cho `GET /api/loads` (M-02)
- Tin của khách: `GET /api/customer-messages?page&pageSize` trả nguồn (Zalo, email, Lark), nội dung, kết luận của AI (đơn mới, trùng đơn, hỏi giá), các trường đọc được; `POST /api/customer-messages/{id}/dismiss` (M-02, M-03)
- Luật thiếu trọng lượng trong GapRuleEngine, mức Chặn, để đơn thiếu kg không xếp xe được (M-02)
- Bảng chuyến xe: thêm `driverName, stopsDone, stopsTotal, nextStop { type, city, eta, appointmentEnd, lateMinutes }, weightLbs, itemCount` vào `TripView` của `GET /api/trips`; thêm lọc `late=true`, `driverId`, `from`, `to` (M-06)
- Báo khách khi trễ: `POST /api/trips/{id}/delay-notices` gửi `{ loadId, etaFrom, etaTo, message }`, trả tin đã gửi (M-06)
- Chi phí chuyến có ảnh hóa đơn: `GET /api/trips/{id}/expenses`, tải và đọc ảnh, duyệt (M-06)
- Lệnh của chuyến: `POST /api/trips/{id}/dispatch`, `/complete`, `/cancel` (gửi `{ version, reason? }`, trả `TripView`). Khi điểm cuối đã rời thì chuyến không còn đứng ở trạng thái cũ (M-07)
- Kiểm tra đủ điều kiện chạy: `GET /api/trips/{id}/readiness` trả 11 mục `{ code, passed, detail }` (M-07)
- Biên bản giao hàng (POD): `POST /api/trip-stops/{id}/pod` nhận ảnh, người ký; `POST /api/trip-stops/{id}/pod/confirm` (M-07, TX-03)
- Sửa mốc giờ của điểm dừng: `PUT /api/trip-stops/{id}/times` kèm lý do (M-07)
- Ghi nhật ký đơn: `GET /api/loads/{id}/timeline` đã có nhưng không có chỗ nào ghi vào bảng `load_events`. Cần ghi khi tạo đơn, gán chuyến, phát lệnh, lấy hàng, giao hàng, hủy; trả thêm `actorName` (M-04)
- Lọc hóa đơn theo đơn: thêm `loadId` cho `GET /api/invoices`, trả trạng thái thu tiền, để có bước Lập hóa đơn và Thu tiền trên trang đơn (M-04)
- Ngày tạo và người tạo đơn: thêm `createdAt, createdByName` vào `LoadView` (M-04)
- AI đọc ảnh biên bản: `GET /api/loads/{id}/pod` trả ảnh, bốn mục so khớp (số đơn, số kiện, giờ ký, chữ ký) với kết quả khớp hay lệch; xác nhận gửi `{ receiverName, receivedQuantity }` và khóa biên bản (M-04)
- Từng kiện hàng: `GET /api/loads/{id}/packages` trả mã kiện, kg, giờ lên xe, giờ xuống xe, trạng thái (M-04)
- Đọc tin của khách để điền đơn (M-03): `POST /api/ai/loads/extract`, gửi `{ text?, fileId? }`, trả các trường của đơn kèm câu gốc và độ chắc chắn từng trường; che số điện thoại và thông tin cá nhân trước khi gửi cho AI
- Kiện hàng của đơn (M-03): `LoadItem` thêm `lengthCm`, `widthCm`, `heightCm`, `stackable`, `needsCold`; mã từng kiện để in tem QR: `GET /api/loads/{id}/packages` trả `[{ code, itemId, index }]`
- Khung giờ lấy và giao (M-03): `pickupWindowStart/End`, `deliveryWindowStart/End` trên đơn; hiện chỉ có một mốc giờ mỗi đầu
- Giá trị hàng khai báo và yêu cầu xe có bửng nâng (M-03): `declaredValueAmount`, `declaredValueCurrency`, `needsLiftgate` trên đơn
- Bản nháp đơn thiếu thông tin lưu trên máy chủ (M-03): `POST /api/loads/drafts` nhận đơn chưa đủ trường bắt buộc; hiện bản nháp chỉ nằm trên trình duyệt
- Hạn mức nợ của khách khi tạo đơn (M-03): `GET /api/customers/{id}/credit` trả `{ limit, used, overdue }`
- M-05 | POST /api/ai/dispatch/runs nhận loadIds (nhiều đơn một lần) và trả đề xuất ghép chuyến.
- M-05 | GET /api/ai/dispatch/decisions?status&loadId&truckId&q&page: danh sách đề xuất kèm số đơn, người quyết định, lúc quyết định, lý do từ chối, lý do không duyệt được, hạn dùng (expiresAt).
- M-05 | Trong từng đề xuất: điểm từng tiêu chí, lãi dự kiến, danh sách điều kiện đã kiểm kèm kết quả; danh sách xe bị loại kèm lý do và cách gỡ (hiện chỉ có câu chữ).
- M-05 | loadId và số đơn trong GET /api/ai/dispatch/sessions; lưu notes khi duyệt; lọc tải trọng ngay lúc chấm xe.
- M-05 | Thể tích thùng xe và hạn giấy tờ xe trong GET /api/trucks/{id}; GET /api/loads?number= để tìm đơn theo số.
- M-05 | Xếp thử cả ngày mai: POST /api/ai/dispatch/plan gửi ngày, trả các chuyến đề xuất.
- Xe (GET /api/trucks): thêm locationUpdatedAt (giờ ghi nhận vị trí), currentLocationName (tên nơi đang đứng), speedKmh, heading. Thiếu thì Bản đồ xe không biết xe nào mất tín hiệu và không ghi được “Trống, ở …”.
- Chuyến: thêm số km thực đi và số giờ lái liên tục của tài xế, để Bản đồ xe ghi được km thật và cảnh báo sắp hết giờ lái.
- Chuyến: một lời gọi trả điểm dừng và giờ dự kiến của nhiều chuyến (ví dụ GET /api/trips/tracking?status=IN_PROGRESS). Hiện mỗi chuyến phải gọi hai lần nên chỉ theo dõi tối đa 30 chuyến.
- Việc cần làm gộp sẵn: GET /api/operations/tasks, trả danh sách {kind, severity, title, recordId, dueAt}
- Giấy tờ đã quá hạn và giấy tờ của xe trong GET /api/drivers/expiring (thêm includeExpired, ownerType)
- Đếm đơn theo trạng thái trong kỳ: GET /api/loads/status-counts?from&to, trả {status, count}[]
- Giờ lái liên tục, giờ lái tuần, phép còn của từng tài xế: GET /api/drivers/hours-summary?date
- GET /api/reports/profitability/by-lane nhận thêm from và to
- Danh sách sự cố đang mở toàn đội xe: GET /api/loads/exceptions?status=OPEN
- Danh sách đơn đã giao thiếu POD: GET /api/loads?missingPod=true
- Hỏi đáp AI chỉ đọc số liệu: POST /api/ai/ask, gửi {question}, trả {answer, sources}
- Xe: giấy tờ có hạn (đăng kiểm, bảo hiểm, phù hiệu) nằm ngay trong GET /api/trucks: nearestExpiry { type, date, status }, để bảng xe ghi được cột giấy tờ (M-08)
- Xe: đăng kiểm mới, POST /api/trucks/{id}/inspections gửi { inspectedAt, expiryDate, fileId }, trả giấy tờ mới; hiện chỉ xem được giấy tờ đã gắn với xe ở Tài liệu (M-08)
- Xe: thể tích thùng (volumeM3), lịch bảo dưỡng (nextServiceKm, odometerKm), số chuyến và km trong tháng trong TruckView; lọc theo tải trọng và tìm theo tên tài xế trong GET /api/trucks (M-08)
- Danh sách tài xế (GET /api/drivers): thêm availability, currentTruck, currentTrip, licenseClass, licenseExpiry, nearestExpiry { type, date }, leaveBalanceDays, monthTrips, monthKm cho từng dòng; hiện app phải gọi thêm 6 lượt để biết tình trạng (M-08)
- Danh sách tài xế: tìm theo số điện thoại và cả họ tên ("Nguyễn Văn An"); hiện backend chỉ tìm trong họ, tên hoặc email riêng lẻ; lọc theo hạng bằng và theo giấy sắp hết hạn (M-08)
- Tình trạng tài xế (Đang chạy, Sẵn sàng) tự đổi theo chuyến và ca làm; hiện chỉ đổi khi có người nhập tay (M-08)
- Danh sách chuyến theo tài xế: GET /api/trips?driverId=…, trả thêm điểm giao cuối, giao đúng hẹn hay trễ, đã có ảnh ký nhận chưa và tiền chuyến. Hiện màn phải lấy chuyến theo xe tài xế đang giữ.
- Giờ lái liên tục và giờ lái trong tuần của tài xế: GET /api/drivers/{id}/driving-hours, trả số phút lái liên tục, trong ngày, trong tuần. Hiện chỉ có giờ làm từ chấm công.
- Mã nhân viên của tài xế: thêm trường employeeCode vào GET /api/drivers và /api/drivers/{id}.
- Yêu cầu đổi tài khoản nhận lương: POST /api/drivers/{id}/bank-account-requests (ngân hàng, số tài khoản, chủ tài khoản, lý do), người khác duyệt bằng /approve hoặc /reject; tài khoản trả thêm cờ đã xác minh.
- Xem ảnh giấy tờ của tài xế: GET /api/documents/{id}/content trả tệp hoặc đường dẫn tạm. Hiện chỉ có tên tệp.
- Vi phạm của tài xế: thêm nơi xảy ra và số chuyến vào GET /api/drivers/{id}/violations; tai nạn thêm số chuyến.
- Tạm ứng và phiếu lương theo tài xế: GET /api/trip-advances?driverId=… và GET /api/payslips?driverId=….
- Số bằng lái khi sửa: PUT /api/drivers/{id}/licenses/{licenseId} nên từ chối chuỗi đã che dạng ****4821 như các số khác; hiện nó ghi đè số thật bằng chuỗi che.
- Tài xế: tải ảnh giấy tờ (bằng lái hai mặt, giấy khám, CCCD) khi đang thêm tài xế, và đọc bằng lái từ ảnh. Đề xuất `POST /api/drivers/{id}/documents` (ảnh, loại giấy) và `POST /api/ai/license-ocr` (ảnh) trả hạng, số, ngày cấp, ngày hết hạn.
- Tài xế: lưu cả hồ sơ trong một lần. Đề xuất `POST /api/drivers/intake` nhận tài xế kèm bằng lái, giấy khám, hợp đồng, tài khoản, liên hệ; lỗi thì không tạo gì. Hiện màn phải gửi từng phần.
- Tài xế: báo trùng số điện thoại hoặc CCCD ngay khi nhập. Đề xuất `GET /api/drivers/check?phone=&nationalId=` trả có trùng hay không. Email nên cho phép để trống, vì nhiều tài xế không dùng email.
- Khách hàng: danh sách bảng giá đang áp dụng của một khách. Đề xuất `GET /api/rating/contracts?customerId={id}&status=ACTIVE`, trả `[{ id, version, origin, destination, truckType, rateAmount, currency, effectiveFrom, effectiveTo }]`. Hiện chỉ tạo được và đọc theo id, phiên bản.
- Khách hàng: nhiều người liên hệ. Đề xuất `GET/POST/PUT/DELETE /api/customers/{id}/contacts`, dữ liệu `{ name, role, phone, email }`. Hiện mỗi khách chỉ có một người liên hệ.
- Khách hàng: hạn mức nợ, cách gộp hóa đơn và yêu cầu POD. Đề xuất thêm vào `CustomerView` và lệnh sửa các trường `creditLimitAmount`, `invoiceSchedule`, `podRequirement`.
- Khách hàng: số liệu tổng hợp theo khách. Đề xuất `GET /api/customers/{id}/summary?from=&to=`, trả `{ loadCount, deliveredNotInvoicedAmount, onTimePercent, currency }`. Hiện web tự tính từ 100 đơn gần nhất.
- Khách hàng: địa điểm hay dùng kèm giờ nhận hàng và xe nâng. Đề xuất `GET /api/customers/{id}/locations`, trả `[{ terminalId, name, address, openFrom, openTo, hasForklift }]`.
- Hóa đơn: ngày khách trả tiền và kỳ lập hóa đơn. Đề xuất thêm `paidAt`, `periodFrom`, `periodTo` vào `InvoiceView`.
- Kho bãi: loại xe vào được, người phụ trách và thời gian xếp dỡ trung bình. Đề xuất thêm vào `TerminalView` và lệnh tạo, sửa các trường `maxTruckType`, `contactName`, `contactPhone`, `averageLoadingMinutes`.
- Kho bãi: địa điểm thuộc khách nào. Đề xuất thêm trường `customerId` và tham số lọc `GET /api/terminals?customerId=`.
- Kho bãi: số xe đang đỗ. Đề xuất `GET /api/terminals/{id}/trucks`, trả `[{ truckId, licensePlate, arrivedAt }]`. Hiện web tự tính từ vị trí mới nhất của xe.
- Chấm công: ghi giờ ra cho ca còn mở. Đề xuất `POST /api/drivers/{driverId}/attendance/shifts/{shiftId}/close`, gửi `{ checkOutAt, breakMinutes, reason, expectedVersion }`, trả `AttendanceShiftView`. Hiện web phải hủy ca cũ rồi ghi ca mới bằng hai lệnh.
- Chấm công: ca làm của cả đội trong một lần gọi. Đề xuất `GET /api/drivers/attendance/shifts?from=&to=&page=&pageSize=`, trả từng tài xế kèm `shifts`. Hiện web gọi riêng cho từng tài xế.
- Chấm công: giờ lái trong tuần, tách khỏi giờ làm. Đề xuất thêm `totalDrivingMinutes` vào `DriverAttendanceOverviewRowView`.
- Chấm công: chặn sửa ca trong kỳ lương đã khóa. Đề xuất ba lệnh ghi, sửa, hủy ca trả 409 `PAY_PERIOD_LOCKED`. Hiện backend chưa kiểm tra.
- Giấy tờ đến hạn: giấy đã quá hạn. Đề xuất thêm tham số `includeExpired=true` cho `GET /api/drivers/expiring`, trả cả dòng có `daysUntilExpiry` âm. Hiện backend chỉ trả giấy từ hôm nay trở đi, nên màn này chưa có tab Quá hạn.
- Giấy tờ đến hạn: giấy tờ xe và bảng giá khách hàng. Đề xuất `GET /api/expiring-documents?days=&ownerType=DRIVER|TRUCK|CUSTOMER&page=&pageSize=`, trả thêm `ownerType`, `ownerId`, `ownerName`.
- Giấy tờ đến hạn: lịch nhắc 30 và 7 ngày. Đề xuất `GET, PUT /api/settings/expiry-reminders`, dữ liệu `{ daysBefore: [30, 7] }`.
- Tài liệu: tải lên, xem trước và tải về. Đề xuất `POST /api/documents` (multipart: file, type, loadId, truckId, employeeId, description), `GET /api/documents/{id}/content` trả nội dung tệp.
- Tài liệu: tên hồ sơ gốc và ngày tải lên. Đề xuất `DocumentView` trả thêm `ownerLabel` (số đơn, biển số, tên tài xế) và `createdAt`; hiện app phải đọc từng đơn, xe, tài xế để lấy tên.
- Tài liệu: tìm theo tên tệp, lọc theo người tải lên và đếm theo loại. Đề xuất thêm `search`, `uploadedById` cho `GET /api/documents` và `GET /api/documents/counts` trả `{ loại: số tệp }`.
- Tài liệu: POD đã xác nhận. Đề xuất `DocumentView` trả thêm `podConfirmedAt`; backend từ chối xóa POD đã xác nhận.
- M-10 Hóa đơn: `GET /api/invoices` nhận thêm `search` (số hóa đơn, tên khách), `from`, `to`, `overdue=true` và nhiều `status`; mỗi dòng trả thêm `outstandingAmount`, `paidAmount`, `issuedAt`.
- M-10 Hóa đơn: `GET /api/invoices/counts` trả số hóa đơn theo từng trạng thái và số đơn đã giao chưa vào hóa đơn `{ byStatus: { DRAFT: 1 }, uninvoicedLoads: { withPod, missingPod } }`.
- M-10 Nhắc nợ: `POST /api/invoices/{id}/reminders` gửi `{ channel, message }`, trả lần nhắc vừa ghi; `GET /api/invoices/{id}/reminders` trả lịch sử; `POST /api/invoices/{id}/reminders/draft` trả `{ message }` do AI soạn.
- M-11 Phiếu thu: `POST /api/payments/{id}/settle` gửi `{ settledAt, bankReference }` để chuyển phiếu từ PENDING sang COMPLETED và cập nhật hóa đơn thành Thu một phần hoặc Đã thu đủ. Hiện không lệnh nào làm việc này nên phiếu thu luôn ở trạng thái chờ.
- POST /api/invoices/statements: gộp nhiều đơn của một khách thành bảng kê. Gửi customerId, từ ngày, đến ngày, danh sách loadId, hạn trả; trả hóa đơn nháp kèm từng dòng đơn. Màn Lập hóa đơn
- POST /api/invoices/{id}/send-statement và POST /api/invoices/{id}/customer-confirmation: gửi khách xác nhận bảng kê và ghi lại câu trả lời. Màn Lập hóa đơn
- Trường hasPod trong danh sách GET /api/loads, để màn Lập hóa đơn khỏi hỏi tài liệu của từng đơn
- POST /api/payments/statements: nhận tệp sao kê, trả từng khoản tiền kèm hóa đơn gợi ý và lý do; POST /api/payments/{id}/settle: xác nhận phiếu đã đối chiếu. Hiện không có lệnh nào đưa phiếu sang Đã đối chiếu nên nợ của khách không giảm. Màn Thanh toán
- GET /api/payments: thêm số phiếu, tên khách, cách trả; lọc theo khách và theo ngày; trả tổng tiền của kết quả lọc. Màn Thanh toán
- GET /api/reports/receivables/aging: thêm bảng theo từng khách. Màn Thanh toán mới có số của cả công ty
- GET /api/reports/profitability/by-trip: thu, từng khoản chi, lãi, km chạy rỗng của mỗi chuyến. Màn Lợi nhuận
- GET /api/reports/profitability/by-customer: thu, từng khoản chi, lãi của mỗi khách. Màn Lợi nhuận đang thiếu tab Theo khách
- Ba báo cáo /api/reports/profitability/*: nhận from, to để tính theo khoảng thời gian. Hiện số liệu là của mọi đơn từ trước tới nay
- Đổi số km tính tiền của một chuyến (M-12): `POST /api/driver-settlements/{id}/lines/{lineId}/paid-miles` gửi `{ miles, reason }`, tính lại quyết toán và trả `DriverSettlementView`; cần cho hai nút Chấp nhận km thực tế và Tính theo km kế hoạch
- Tiền điểm giao (M-12): thêm dòng `STOP` vào quyết toán theo `stopPayRate` của chính sách lương
- Dòng quyết toán (M-12): thêm `tripNumber, tripName, completedAt, plannedMiles, actualMiles, driverNote` vào `SettlementLineView`. Hiện app phải đọc riêng từng chuyến, và vai kế toán, lương không đọc được chuyến nên không thấy km kế hoạch
- Km thực tế của tài xế (M-12): chưa có chỗ nào ghi `trip_driver_assignments.actual_miles`, nên cảnh báo lệch km chỉ hiện khi backend ghi số này
- Người lập và người duyệt quyết toán (M-12): thêm `calculatedByName, approvedByName, lockedByName`; chặn người lập tự duyệt ở máy chủ, app không tự biết ai là người lập
- Danh sách tài xế để chọn cho vai kế toán và lương (M-12): `GET /api/drivers/options` trả `[{ id, name }]`; hiện hai vai này không đọc được `GET /api/drivers`
- Danh sách bảng lương (M-13): `GET /api/payroll/runs?payPeriodId&status&page&pageSize` trả từng trang `[{ id, runNumber, payPeriodId, status, currency, driverCount, netTotal, calculatedAt }]`; hiện chỉ đọc được từng bảng khi biết mã
- Trả bảng lương lại để sửa (M-13): `POST /api/payroll/runs/{id}/return` gửi `{ reason }`, đưa bảng đang chờ duyệt về đã tính và trả `PayrollRunView`
- Tên và người làm trong bảng lương (M-13): thêm `driverName` cho từng phần lương, `reviewedAt, calculatedByName, reviewedByName, approvedByName, lockedByName` cho bảng lương; chặn người lập tự duyệt ở máy chủ
- Lương cơ bản và phụ cấp (M-13): thêm `baseSalaryAmount, allowanceAmount` cho từng phần lương; hiện chỉ có tổng công chuyến
- Quyết toán đã nằm trong bảng lương (M-13): thêm `payrollRunId` vào `DriverSettlementView`, để app không cho chọn lại thay vì báo lỗi sau khi gửi
- Tự đăng nhập khi mở app từ trong Lark (LK-01, LK-02): `POST /api/auth/lark/in-app` gửi `{ code }` lấy từ Lark JS SDK (`tt.requestAuthCode`), trả token như `/api/auth/lark/callback`; thêm `GET /api/auth/lark/jsapi-ticket?url` trả `{ appId, timestamp, nonceStr, signature }` để mở SDK
- Báo "Tài khoản chưa được cấp quyền" kèm tên người quản lý (LK-01): khi tài khoản Lark chưa có trong app, `/api/auth/lark/callback` trả mã lỗi `LARK_ACCOUNT_NOT_LINKED` và `{ adminNames }`
- Lưu cài đặt AI (CD-01): `PUT /api/ai/features` gửi `{ gapDetection, dispatchOptimization, version }`, trả cài đặt mới; chỉ vai ADMIN. Hiện chỉ có đọc
- Thông tin còn thiếu của cài đặt AI (CD-01): thêm vào `GET /api/ai/features` các trường `debounceSeconds, providerTimeoutSeconds, decisionLifetimeHours, dataSent[], dataNeverSent[]`, và `GET /api/ai/rules` trả `[{ code, severity, dismissible }]`, `GET /api/ai/scoring` trả `[{ key, weight }]` kèm số phiên bản; hiện app phải chép các mục này từ mã backend
- Kết quả 30 ngày (CD-01): `GET /api/ai/outcomes?from&to` trả `{ proposed, approvedAsIs, changedTruck, rejected, expired, reasons: [{ code, count }], overrides: [{ sessionNumber, loadId, suggestedTruck, chosenTruck, reason }] }`
- Nhật ký AI (CD-01): thêm `calledByName, dataSent, providerCalled` vào từng dòng của `GET /api/ai/runs`, và lọc theo ngày, số đơn; hiện lần xếp theo công thức không rõ đã gọi dịch vụ hay chưa
- Đọc kết nối Lark (LK-05): `GET /api/lark/settings` trả `{ signIn: { appName, maskedAppId, callbackUrl, isEnabled, isAutomatic }, base: { environment, tables: [{ key, lastSyncedAt, rows, conflicts: [{ id, record, field, appValue, larkValue }] }] }, bot: { groupName, isEnabled, rules: [{ kind, severity, toGroup, toPerson, isGroupLocked }], windows: { CRITICAL, HIGH, MEDIUM, INFO } }, employees: [{ id, name, title, isLinked }] }`; chỉ ADMIN, không trả khóa bí mật
- Đổi kết nối Lark (LK-05): `PATCH /api/lark/settings` gửi một trong `{ automaticSignIn }`, `{ botEnabled }`, `{ rule: { kind, channel, enabled } }`; máy chủ phải từ chối gửi tin lương và báo cáo vào nhóm
- Kiểm tra kết nối Lark (LK-05): `POST /api/lark/settings/check` trả `[{ part: credentials|permissions|callback|bot|base, isOk, detail }]`; `POST /api/lark/bot/test` gửi thẻ mẫu
- Đồng bộ Lark Base (LK-05): `POST /api/lark/base/sync` đẩy mọi bảng; `POST /api/lark/base/conflicts/{id}` gửi `{ keep: app|lark }`. Hiện chỉ có đồng bộ từng đơn, từng tài xế và một chiều
- Liên kết nhân viên với Lark (LK-05): `GET /api/lark/people?query` trả `[{ id, name, email }]`; `PUT /api/employees/{id}/lark-account` gửi `{ personId }`; `DELETE /api/employees/{id}/lark-account`
- 9 loại thông báo mới cho bot (LK-05): `LOAD_WITHOUT_TRUCK, DRIVING_LIMIT_NEAR, TRUCK_SIGNAL_LOST, LOAD_DELIVERED, DISPATCH_PROPOSAL_READY, TRUCK_DOCUMENT_EXPIRED, POD_MISSING, INVOICE_OVERDUE, PAYMENT_UNMATCHED`; và giờ gửi theo mức, vì bot hiện gửi ngay mọi tin
- Số đơn đã giao mà thiếu biên bản (LK-03, và thẻ ở Tổng quan): `GET /api/loads/pod-summary` trả `{ missing }`; màn đang ghi "Chưa có số liệu"
- Trang tài xế, cách mở (TX-01 đến TX-04): mọi API dưới đây nằm ở `/api/driver-trip/{token}`, không cần đăng nhập; mã trong link chỉ mở đúng một chuyến và hết hạn sau khi xong chuyến. Mã sai hoặc hết hạn trả 404. Mỗi lần gửi có `at` là giờ tài xế bấm (có thể sớm hơn giờ máy chủ nhận vì mất sóng); gửi lại cùng một việc thì giữ giờ đầu tiên, không ghi thêm
- Xem chuyến (TX-01): `GET /api/driver-trip/{token}` trả `{ number, origin, destination, startsAt, finishAt, truckPlate, driverName, dispatcher: { name, phone }, acceptBefore, acceptedAt, distanceKm, toNextStopKm, packages, weightKg, advance: { amount, currency }, route: [[lng, lat]], position: { label, point }, waybillUrl, incident, stops: [{ id, kind: pickup|delivery|rest, place, area, address, customer, contact: { name, phone }, loadNumber, etaAt, dueAt, restMinutes, packages, weightKg, note, point, isChanged, refusalReason, times: { arrived, started, counted, signed, departed } }] }`. `driverName`, `dispatcher.name`, `contact.name` là cách gọi sẵn ("anh An", "chị Lan")
- Nhận chuyến (TX-01): `POST /api/driver-trip/{token}/accept` gửi `{ at }`; quá `acceptBefore` mà chưa nhận thì báo điều phối viên
- Giấy vận tải điện tử (TX-01): `waybillUrl` là địa chỉ mở được trên điện thoại tài xế không cần đăng nhập, để trống khi chưa phát hành
- Ghi mốc giờ ở điểm dừng (TX-02): `POST /api/driver-trip/{token}/stops/{stopId}/steps` gửi `{ step: arrived|started|counted|departed, at, position: [lng, lat] | null }`; chỉ sửa được điểm của đúng chuyến đó. Backend đã có lệnh đến, xong, rời điểm nhưng phải đăng nhập; cần thêm mốc bắt đầu bốc, dỡ và đếm đủ kiện
- Vị trí xe và giờ dự kiến trên link (TX-02): `position`, `toNextStopKm`, `etaAt` trong `GET /api/driver-trip/{token}` phải tính lại theo vị trí mới nhất, trang đọc lại mỗi 30 giây
- Đọc thử ảnh biên bản (TX-03): `POST /api/driver-trip/{token}/stops/{stopId}/proof/check` gửi tệp ảnh, trả `{ isReadable, hasSignature }` trong vài giây, để tài xế kịp chụp lại tại chỗ
- Gửi biên bản (TX-03): `POST /api/driver-trip/{token}/stops/{stopId}/proof` dạng multipart gồm `photos[]` (ảnh đầu là biên bản, các ảnh sau là kiện hỏng) và `{ at, position, signerName | refusalReason, received, damaged }`; lưu ảnh vào tài liệu của đơn, chờ văn phòng xác nhận POD. Có chữ ký thì ghi luôn giờ rời điểm; không ký thì báo điều phối viên và chưa rời điểm. Cần nhận ảnh chụp thẳng từ điện thoại (thường 5 đến 12 MB)
- Báo sự cố từ link (TX-04): `POST /api/driver-trip/{token}/incidents` dạng multipart gồm `photos[]` và `{ at, type: BREAKDOWN|ACCIDENT|DELAY|DAMAGE|SHORTAGE|REFUSED, canDrive, hasInjury, description, position }`; tạo sự cố cho các đơn trên chuyến và gửi thông báo đỏ `LOAD_EXCEPTION`. `description` có thể để trống, backend hiện bắt buộc `reason`
- Tiến độ xử lý sự cố (TX-04): `incident` trong `GET /api/driver-trip/{token}` trả `{ type, description, sentAt, progress: [{ at, title, detail, state: done|doing|todo }] }`; văn phòng cần chỗ ghi từng bước xử lý, hiện chưa có
- Chạy tiếp sau sự cố (TX-04): `POST /api/driver-trip/{token}/incidents/resume` gửi `{ at }`; đóng sự cố, tính lại giờ đến và báo khách

## Tự quyết

- M-02: tab trạng thái theo đúng các trạng thái backend có, thay cho nhóm Chờ xe, Đang chạy trong bản vẽ, vì API chỉ lọc được một trạng thái mỗi lần.
- M-02: thiếu trọng lượng ghi là Nhắc, không phải Chặn như bản vẽ, vì backend chưa có luật chặn. Vẫn nhập được ngay trong ngăn.
- M-02: giá cước, địa chỉ, tọa độ, hàng nguy hiểm sửa ở form đầy đủ, không nhập trong ngăn, vì các ô đó kéo theo tính giá và bản đồ.
- Tên gọi: đổi "Chuyến hàng" thành "Đơn hàng", "Chuyến đi" thành "Chuyến xe", "Bến bãi" thành "Kho bãi", "Xe tải" thành "Xe" trong thông báo và popup cho trùng với menu.
- M-06: các cột cần điểm dừng chỉ có trong ngăn xem nhanh, không gọi thêm API cho từng dòng của bảng, vì giờ dự kiến phải tính lại đường đi cho mỗi chuyến.
- M-07: bỏ ba tab, đưa hết về một trang như bản vẽ. Phân công tài xế mở trong ngăn bên phải. Mốc giờ bấm nhầm chưa sửa được nên màn nói rõ điều đó trước khi bấm.
- M-04: bỏ tám tab, đưa về một trang như bản vẽ. Thanh bước có năm bước (tạo, gán chuyến, lấy, giao, hoàn tất) vì ba bước POD, hóa đơn, thu tiền chưa có API. Link cũ dạng `?tab=` vẫn mở đúng phần.
- M-04: xếp lại điểm dừng và phân công tài xế chỉ còn ở trang chuyến xe, để mỗi việc có một chỗ làm.
- M-04: sửa lỗi cũ, thẻ Lark Base luôn trống trạng thái vì app đọc nhầm lớp bọc của câu trả lời.
- M-03: bỏ ba bước, tạo và sửa đơn dùng chung một form trên một trang; phần tóm tắt nằm cột phải
- M-03: cột kích thước kiện đổi thành "m³ mỗi kiện" và ngày giờ gộp một ô, vì backend chỉ nhận thể tích và một mốc giờ
- M-03: tên đơn để trống thì app đặt theo tuyến (ví dụ "Dĩ An → Cái Răng"), vì backend bắt buộc có tên mà bản vẽ không có ô này
- M-03: nút "Lưu và điều phối ngay" chỉ mở khi đủ 5 điều kiện: khách và hai điểm, giờ (giờ giao không sớm hơn giờ xe tới được), hàng, trọng lượng, cước
- M-03: trang Điều phối dùng nút sang trang tạo đơn thay cho popup; popup báo tạo thành công đổi thành dải báo trên đầu trang như bản vẽ
- M-05: mỗi lần xếp cho một đơn, vì backend chỉ nhận một đơn cho mỗi đề xuất; ô chọn nhiều đơn trong bản vẽ thành nút tròn.
- M-05: chỉ liệt kê các điều kiện app đối chiếu được (10 dòng). Quá tải, thiếu biển báo hàng nguy hiểm, xe không trống thì khóa nút duyệt; giấy tờ tài xế sắp hết hạn, hết hạn hoặc thiếu thì phải tích "đã đọc" mới duyệt được.
- M-05: nút duyệt là "Duyệt, xếp vào chuyến" vì backend tự đưa đơn vào chuyến nháp của xe hoặc tạo chuyến mới; duyệt xong mở chuyến đó.
- M-05: khung tím "AI viết" chỉ hiện khi backend nói lời giải thích do AI viết; không hỏi lý do khi chọn xe hạng 2 vì backend không lưu ghi chú lúc duyệt.
- M-05: bỏ duyệt hàng loạt, bỏ bảng AI thứ hai nằm trong chi tiết đơn; mọi việc duyệt nằm ở Điều phối. Bộ lọc cũ ?filter= không còn tác dụng, ?q=số đơn thì chọn đúng đơn đó hoặc báo đơn không còn chờ xe.
- M-05: tab Đề xuất trước đây chưa có lọc theo tình trạng, tìm kiếm, cột người duyệt; chưa làm tab "Cả ngày mai".
- Bản đồ xe: tóm tắt ghi “N xe, tải lúc HH:mm” vì backend chưa trả giờ ghi nhận vị trí; bỏ mục “Mất tín hiệu” khỏi chú thích.
- Bản đồ xe: số km còn lại tính theo đường bộ (OSRM) từ chỗ xe đang đứng; xe ở xa đường đi quá 5 km, hoặc chưa lấy được đường bộ, thì không ghi km.
- Bản đồ xe: chuyến đã phát lệnh (ACTIVE) tính vào nhóm “Chạy”; xe trống ghi “Chưa có chuyến”; xe ngừng có nút “Mở hồ sơ xe” vì chưa có dữ liệu giấy tờ theo xe.
- Bản đồ xe: gỡ các bảng trượt, dòng thời gian và bản đồ nghiêng 45° của màn cũ; địa chỉ cũ có vehicleFilter=moving, risk, available vẫn mở đúng nhóm.
- M-01: ô "Đơn thiếu POD" thay bằng "Sự cố đang mở" vì backend chưa có danh sách đơn thiếu POD.
- M-01: bỏ cột lái liên tục, lái tuần và phép còn vì chưa có API; bảng tài xế ghi giờ làm hôm nay từ chấm công.
- M-01: "Đơn theo trạng thái" tính trên mọi đơn, không theo tháng, vì API đơn chưa lọc theo tháng.
- M-01: thẻ nào vai trò không được đọc thì ẩn (kế toán không thấy chuyến, tài xế, giấy tờ); thẻ cùng hàng giãn ra.
- M-01: chưa có chi phí được duyệt thì lãi gộp để trống, không coi là lãi trọn doanh thu.
- M-01: tuyến có lãi nhất tính trên mọi đơn từ trước tới nay vì báo cáo theo tuyến chưa nhận khoảng ngày; màn ghi rõ.
- M-01: chưa làm "Hỏi AI". Bỏ mục in trang của màn cũ, giữ xuất Excel và CSV.
- M-08 Xe: vị trí ghi theo kho gần nhất tính từ tọa độ ("Gần Bãi xe Sóng Thần", "Cách Kho Cát Lái 51 km") vì backend chưa trả địa chỉ và giờ ghi nhận.
- M-08 Xe: giấy tờ của xe lấy từ Tài liệu đã gắn với xe. Dải đỏ báo giấy tờ quá hạn; dải vàng báo xe bị chặn theo tình trạng của xe, vì backend chặn xếp chuyến theo tình trạng chứ chưa theo đăng kiểm.
- M-08 Xe: nút chính của ngăn là Mở hồ sơ xe, thay cho Cập nhật đăng kiểm mới chưa có API. Không có nút xóa xe, đúng bản vẽ.
- M-08 Xe: form thêm xe bắt buộc nhập tải trọng, không điền sẵn 20.000 kg như trước, để xe không mang số liệu không ai nhập.
- M-08 Tài xế: cột Vị trí ghi chỗ của xe người đó đang giữ, vì danh sách chưa trả vị trí tài xế. Ngăn xem nhanh ghi vị trí điện thoại tài xế báo gần nhất nếu có.
- M-08 Tài xế: thay cột Lái liên tục, Tháng, Phép bằng cột Hôm nay (giờ vào ca, giờ đã làm) lấy từ chấm công.
- M-08 Tài xế: nút Xếp chuyến khóa khi bằng lái hoặc giấy khám sức khỏe quá hạn, đang nghỉ phép, tạm ngưng; thiếu giấy trong hồ sơ thì chỉ nhắc. Nút mở Điều phối, chưa chọn sẵn tài xế vì đề xuất xếp theo đơn.
- Hồ sơ tài xế, tab Chuyến: lấy chuyến của xe tài xế đang giữ và ghi rõ điều đó dưới bảng, vì backend chưa lọc chuyến theo tài xế.
- Khám sức khỏe kết luận không đạt chỉ hiện đỏ ở điều kiện nhận chuyến, không khóa thêm nút Xếp chuyến, để không đổi quy tắc nghiệp vụ. Khóa nút vẫn theo quy tắc cũ: giấy quá hạn, nghỉ phép, tạm dừng.
- Giấy tờ, liên hệ, tài khoản đã ngưng dùng vẫn hiện, kèm nhãn Ngưng dùng và xếp cuối, để còn tra lại.
- Chấm công: ca đang mở quá 16 giờ ghi là thiếu giờ ra; làm đủ giờ ca chuẩn thì ghi Đủ công, ngắn hơn ghi Đã xong ca.
- Sửa bằng lái mà không đổi số thì gửi trống ô số bằng để backend giữ số đang lưu; trước đây gửi lại chuỗi đã che làm mất số thật.
- Mở lại được trang hồ sơ nhân sự /driver-profiles/:driverId từ bảng lương: trước đây bản chạy thật bỏ sót đường dẫn này nên liên kết ra 404. Quyền xem giữ nguyên. Ai xem được hồ sơ đầy đủ thì chuyển thẳng tới tab Lương.
- Thêm tài xế: không tự lưu bản nháp trong trình duyệt, vì form có số CCCD và số tài khoản.
- Thêm tài xế: họ tên nhập một ô, chữ cuối là tên. Lưu thiếu giấy tờ thì ghi tình trạng Hết ca; đủ hết mới cho ghi Sẵn sàng.
- Thêm tài xế: không hỏi cách tính tiền chuyến, vì phần này do chính sách trả công quyết định. Hợp đồng và tài khoản ngân hàng chỉ hiện với người có quyền xem hồ sơ lương.
- Thêm tài xế: hạng bằng được so với tải trọng của xe thường lái (B đến 3.500 kg, C1 đến 7.500 kg, trên nữa là C). Trang sửa chỉ gồm thông tin gốc, giấy tờ sửa ở tab của hồ sơ.
- Khách hàng: không vẽ thẻ Bảng giá, cột Kỳ, hạn mức nợ, yêu cầu POD vì backend chưa có; thay cảnh báo hạn mức nợ bằng cảnh báo hóa đơn quá hạn trả.
- Khách hàng: đơn trong tháng, chưa phát hành hóa đơn và tỷ lệ đúng hẹn tính từ tối đa 100 đơn gần nhất của khách; khách có nhiều đơn hơn thì ô số ghi rõ điều đó.
- Khách hàng: địa điểm hay dùng suy ra từ địa chỉ lấy, giao của các đơn gần đây, chỉ ghi số lần.
- Khách hàng: nút "Lập bảng kê" đổi thành "Lập hóa đơn" vì backend lập từng hóa đơn, chưa gộp bảng kê theo kỳ.
- Khách hàng: người điều phối không có quyền xem công nợ và hóa đơn nên không thấy hai ô tiền và thẻ hóa đơn; quyền giữ nguyên như trước.
- Khách hàng: bản vẽ chỉ có trang một khách; danh sách và form làm theo khung chung của các màn khác.
- Kho bãi: xe đang đỗ là xe không chạy chuyến và cách địa điểm không quá 3 km, cùng cách tính với cột vị trí ở màn Xe.
- Kho bãi: bỏ ô lọc Khách hàng và các dòng xe tối đa, người phụ trách, thời gian xếp hàng vì backend chưa có; ô lọc Quốc gia cũ cũng bỏ theo bản vẽ.
- Kho bãi: giữ mã UN/LOCODE 5 chữ cái vì backend bắt buộc, không dùng mã kiểu ST-01 như bản vẽ.
- Kho bãi: giữ trang riêng của địa điểm để xem container đang nằm ở đó, vì bản vẽ chỉ có ngăn chi tiết.
- Kho bãi: bỏ dữ liệu minh họa mở bằng `?preview=mock` vì dữ liệu mẫu chỉ được nằm trong e2e/fixtures.
- Tạo đơn: giờ hẹn ngoài giờ mở cửa của kho thì chỉ nhắc dưới ô giờ, không chặn lưu.
- Chấm công: cột cuối là giờ làm trong tuần, không phải giờ lái, vì backend chưa có giờ lái.
- Chấm công: nút "Ghi giờ ra 16:40" mở form điền sẵn giờ và lý do thay vì ghi ngay, vì lệnh này hủy ca cũ và không hoàn tác được.
- Chấm công: bỏ câu "quá 48 giờ một tuần là làm thêm" vì backend tính làm thêm theo từng ca; bỏ nhãn "Xe ngừng chạy" và "Trực bãi" vì ca làm không lưu loại, ngày không có ca ghi "Không có ca".
- Chấm công: tuần có cả Chủ nhật; xem theo tháng thì hiện số tổng mỗi tài xế thay vì 31 cột ngày.
- Giấy tờ đến hạn: thay tab Quá hạn, Xe, Tài xế, Khách hàng bằng mốc 30, 7 và 90 ngày vì backend mới có giấy tờ tài xế còn hạn; lọc loại giấy nằm trên cột Giấy tờ.
- Giấy tờ đến hạn: bỏ câu "App nhắc trước 30 và 7 ngày" vì chưa có lịch nhắc; khung đỏ ghi thêm giấy đã quá hạn xem ở hồ sơ tài xế.
- Tổng quan: giấy tờ còn 0 ngày ghi "hết hạn hôm nay" thay vì "đã hết hạn", vì hôm đó giấy vẫn dùng được.
- Tài liệu: tab theo tám loại backend đang lưu; không có tab Hợp đồng vì chưa có loại này. Ô tìm và người tải lên thay bằng lọc theo đơn hàng và theo xe.
- Tài liệu: POD nào cũng không có nút Xóa, vì backend chưa cho biết POD đã xác nhận hay chưa mà xóa nhầm thì mất bằng chứng giao hàng.
- Tài liệu: chỗ xem trước ghi rõ app chưa mở được nội dung tệp. Địa chỉ /documents/show/:id mở danh sách kèm ngăn xem của tài liệu đó.
- Sửa lỗi chung gặp khi làm: ô lọc theo xe ở Đơn hàng và Chuyến xe hiện mã dài thay vì biển số; chọn nhiều bộ lọc trên điện thoại chỉ giữ bộ lọc cuối.
- Hóa đơn: tab theo đúng trạng thái backend lọc được (Nháp, Đã phát hành, Đã gửi khách, Thu một phần, Đã thu đủ, Đã hủy) thay cho Chờ thu, Quá hạn; quá hạn hiện bằng nhãn đỏ trên dòng.
- Hóa đơn: ô số thứ tư là hóa đơn đang nợ mà chưa đặt hạn trả, thay cho đơn đã giao chưa vào hóa đơn chưa có API.
- Hóa đơn: Còn phải thu chỉ trừ tiền đã đối chiếu, phiếu đang chờ ghi dòng riêng, cùng cách tính với báo cáo tuổi nợ của backend. Chỉ hiện trong ngăn xem vì danh sách chưa trả số này.
- Hóa đơn: bản nháp lập từ bảng cước không có nút phát hành ở đây, chỉ có nút Mở đơn hàng, vì phát hành vẫn đi theo luồng cũ ở trang đơn.
- Hóa đơn: không có trang chi tiết riêng, /invoices/show/:id mở danh sách kèm ngăn xem; bỏ các mã kỹ thuật (bản tính cước, chuỗi hóa đơn).
- Lập hóa đơn: mỗi hóa đơn chọn một đơn vì backend chưa gộp. Bỏ ô Kỳ, bước khách xác nhận và nút Phát hành hóa đơn điện tử vì chưa có API
- Lập hóa đơn: đơn thiếu POD không chọn được, đúng phiếu. Ai không được xem tài liệu thì vẫn chọn được vì app không biết đơn có POD hay chưa. Ô Khách hàng vẫn không bắt buộc như trước
- Lập hóa đơn: thuế điền sẵn 8% theo bản vẽ, đổi mức khác hoặc tự nhập được. Từ 01/01/2027 kế toán cần xác nhận mức mới
- Thanh toán: bỏ thẻ Tiền vừa về và nút Tải sao kê vì chưa có API. Phiếu thu không có số nên dùng ngày giờ ghi làm đường mở phiếu
- Ghi phiếu thu: số tiền điền sẵn bằng số còn ghi được, đã trừ cả phiếu đang chờ đúng cách backend tính. Backend bắt buộc địa chỉ người trả nên lấy sẵn từ hồ sơ khách, thiếu thì mở ô để điền
- Phiếu thu mở trong ngăn bên phải, địa chỉ cũ /payments/show/:id chuyển về danh sách kèm ngăn xem
- Lợi nhuận: tab đầu là Theo đơn vì chưa có lãi theo chuyến; ô thứ tư đếm tuyến lỗ vì báo cáo theo tuyến gồm mọi đơn, còn báo cáo theo đơn chỉ trả từng trang
- Lợi nhuận: ghi Tạm tính khi đơn chưa có tiền dầu, chưa có tiền tài xế, có khoản chưa phân loại hoặc chi phí chuyến chưa chia. Chưa có hóa đơn hoặc chưa có chi phí thì không ghi lãi
- Lợi nhuận: câu Vì sao lỗ do app dựng từ số liệu nên không gắn nhãn AI. Nút Tìm đơn chiều về mở Điều phối và lọc đơn lấy hàng ở tỉnh vừa giao, chỉ trong các đơn đã tải
- Lợi nhuận: bỏ ô lọc bằng mã đơn dài; xem lãi một đơn thì bấm vào dòng hoặc mở đơn đó. Chỉ số mỗi dặm trong trang đơn đổi thành mỗi km
- Quyết toán: lệch km từ 10% chỉ cảnh báo và nhắc lại ở hộp xác nhận, không khóa nút Gửi duyệt, vì backend không có luật này. Muốn giữ lại thì bấm Ghi cần kiểm tra, khi đó Gửi duyệt bị khóa tới lúc bấm Đã kiểm tra xong
- Quyết toán: câu về người duyệt ghi là "nên khác người lập" vì backend chưa chặn, app không hứa điều máy chủ chưa làm
- Quyết toán: bỏ ô tìm trong danh sách vì backend không có tìm kiếm, ô cũ chỉ tìm trong các dòng đã tải; thay bằng lọc theo kỳ, tài xế, loại trên máy chủ. Mã quyết toán dài chỉ còn ở bảng in
- Quyết toán: thêm trang in khổ A4 /settlements/:id/print, dùng chung kiểu tờ giấy với phiếu xác nhận vận chuyển
- Quyết toán: vai kế toán, lương chọn tài xế từ bảng chấm công, không có quyền đó thì từ các quyết toán đã lập, và được báo trước trong hộp thoại
- M-13: trang `/payroll` để lập bảng lương và mở lại các bảng đã mở trên máy này, vì backend chưa có danh sách. Trình duyệt chỉ nhớ mã bảng lương theo công ty và người dùng, không nhớ tên hay số tiền
- M-13: cột Công chuyến lấy đúng tổng của backend, cột Khấu trừ là bảo hiểm, thuế và khoản khác cộng lại. Bỏ cột Lương cơ bản và Phụ cấp vì chưa có số. Thuế chưa tính được thì ghi gạch ngang, không ghi 0, và dòng cộng cũng để trống
- M-13: "người duyệt nên khác người lập" chỉ là lời nhắc trong hộp xác nhận, app không biết ai lập
- M-13: chi trả nằm trong ngăn phiếu lương của từng tài xế; phiếu PDF chỉ tải được sau khi khóa sổ, là lúc backend phát hành phiếu
- M-13: ngày tính thuế và bảo hiểm điền sẵn ngày trả lương của kỳ, kỳ chưa có ngày trả thì lấy ngày cuối kỳ
- LK-01: bản vẽ ghi "Mở app từ trong Lark thì vào thẳng" nhưng backend chưa có tự đăng nhập, nên màn ghi "Đang mở app trong Lark thì bấm Đăng nhập bằng Lark, không cần nhập mật khẩu"
- LK-01: tên app lấy từ cấu hình (`VITE_APP_NAME`) như đầu trang, không ghi cứng "LogisticsX"
- CD-01: bỏ hộp cài đặt AI cũ cùng mọi tệp của nó. Mỗi lần mở app, khóa API mà hộp cũ lưu trong trình duyệt bị xóa (`logistics_ai_dispatch_settings`)
- CD-01: nội dung màn theo đúng việc backend đang làm, có chỗ khác bản vẽ: chấm điểm gồm quãng đường 40%, thời gian 30%, tiền công 30%; AI xếp lại thứ tự xe chứ không chỉ giải thích; ghi chú của điều phối viên được gửi đi sau khi che số điện thoại và email, tên người gõ trong đó thì không che được nên màn nhắc đừng ghi
- CD-01: không dựng tab "Kết quả 30 ngày", thẻ "Người duyệt" và các công tắc của việc AI chưa làm, vì không có số liệu. Mục "Chạy thử" bỏ vì backend trả giá trị nhưng không dùng tới
- CD-01: chỉ quản trị viên vào được, theo bản vẽ. Backend hiện cho cả điều phối viên đọc, app siết hẹp hơn chứ không nới
- Menu Cài đặt thành nhóm, gồm "Giao diện và ngôn ngữ" (trang `/settings` cũ, ai cũng vào được) và "AI"
- Cờ tính năng `larkSettings`, `larkShell`, `driverTripLink` không khai trong runtime config thì coi là tắt. Cờ tắt thì route không tồn tại, nên địa chỉ ra đúng trang 404 chung
- LK-05: khi chưa có API, màn chỉ hiện câu "chưa kết nối với máy chủ", không vẽ thẻ rỗng, để không ai tưởng Lark đang tắt
- LK-05: giờ gửi của từng mức (ngoài giờ, trong ca, gộp) lấy từ dữ liệu, không ghi cứng, vì backend hiện gửi ngay mọi tin
- LK-05: "Xem từng loại" dẫn tới trang Thông báo, nơi có chú giải bốn mức
- LK-02: nhận ra app đang mở trong Lark qua tên trình duyệt (`Lark/` hoặc `Feishu/`), vì chưa có SDK của Lark trong app
- LK-02: khung ngoài của Lark (thanh trái, đầu trang của Lark) là của Lark nên không vẽ lại; app chỉ bỏ đầu trang của mình và thu menu còn biểu tượng, bấm vẫn mở rộng được
- Kiểm thử e2e: đặt giờ cố định 10:00 sáng hôm nay cho mọi bài, vì chạy lúc khuya thì dữ liệu mẫu rơi sang ngày khác và bài của màn Tổng quan bị hỏng
- LK-03: màn "Việc cần làm" nằm ở `/tms`, thay cho Tổng quan khi mở trong Lark trên điện thoại; cùng nguồn việc và cùng chữ với thẻ "Việc cần làm" ở Tổng quan
- LK-03: "Báo khách" ở bản vẽ chưa có API, nên việc chuyến trễ dẫn tới chuyến ("Xem chuyến")
- LK-03: "Thêm" mở menu đầy đủ của app; mục nào vai trò không được xem thì không có trong thanh dưới
- TX-01 đến TX-04: bốn màn nằm dưới cùng một link: `/t/:token`, `/t/:token/stops/:stopId`, `/t/:token/stops/:stopId/proof`, `/t/:token/incident`, để nút quay lại của điện thoại chạy đúng
- TX-01 đến TX-04: bấm gì thì màn đổi ngay và giữ giờ bấm trên điện thoại; mất sóng thì tự gửi lại khi có mạng, đóng trình duyệt vẫn còn. Riêng việc có ảnh chỉ giữ khi trang còn mở, màn nhắc điều này
- TX-01: "Chào anh An", "Gọi chị Lan" dùng cách gọi văn phòng ghi sẵn trong dữ liệu; app không tự đoán anh hay chị
- TX-01: giấy vận tải mở ở tab mới theo địa chỉ backend trả; chưa có thì nút Mở bị khóa và ghi "Văn phòng chưa phát hành"
- TX-01: bản đồ nhỏ chỉ để nhìn, không nhận cú vuốt, để tay lướt trang không bị kẹt
- TX-01: quá giờ nhận chuyến thì hiện dòng nhắc, bản vẽ không có hình cho tình trạng này
- TX-02: chỉ mở được điểm đang tới lượt; điểm khác, hoặc chuyến chưa nhận, thì quay về màn chuyến
- TX-02: điểm lấy hàng có bốn bước (đến, bốc hàng, đếm đủ, rời đi), không chụp biên bản; điểm nghỉ có hai bước (đến, rời đi). Bản vẽ chỉ có hình điểm giao
- TX-02: điện thoại không cho định vị thì vẫn ghi giờ đến, không hỏi lại, vì không đo được khoảng cách
- TX-02: "Chỉ đường" mở Google Maps với tọa độ của điểm, không gửi thông tin nào khác
- TX-03: nút "Chụp biên bản giao hàng" ở TX-02 mở camera ngay, chụp xong mới sang màn này; tải lại trang thì ảnh mất và màn có nút "Mở camera"
- TX-03: máy không đọc được ảnh, hoặc mất sóng, thì vẫn gửi được, màn ghi "văn phòng sẽ xem lại"; bản vẽ chỉ có hình lúc ảnh đạt
- TX-03: không điền sẵn tên người ký, để không ai gửi nhầm tên người khác; số kiện nhận điền sẵn bằng số kiện của đơn vì tài xế vừa bấm "Đã dỡ đủ"
- TX-03: "Không ký" là ô chọn dưới tên người ký; chọn thì đổi thành ô lý do và hiện nút gọi điều phối viên. Gửi xong vẫn ở lại điểm dừng, tài xế gọi văn phòng rồi mới bấm "Rời đi"
- Bản đồ dùng chung: sửa lỗi có từ trước, chuyển nhanh giữa hai màn có bản đồ thì tuyến và điểm dừng không hiện
- TX-04: không chọn sẵn loại sự cố và hai câu trả lời như bản vẽ, tài xế phải tự chọn, để không báo nhầm "không ai bị thương"
- TX-04: có người bị thương thì nút "Gọi cấp cứu 115" nằm đầu hàng nút ở đáy, luôn thấy dù đang cuộn tới đâu
- TX-04: điện thoại không cho định vị thì gửi vị trí gần nhất của xe và ghi rõ; không có cả hai thì nhắc ghi chỗ đỗ vào phần mô tả
- TX-04: chỉ ghi "Văn phòng đã nhận" khi máy chủ đã nhận; còn nằm trên điện thoại thì ghi "Đang gửi cho văn phòng"
- TX-04: nút "Sửa xong, chạy tiếp" chỉ dùng cho xe hỏng, năm loại còn lại ghi "Xử lý xong, chạy tiếp"
- TX-01 đến TX-04: việc bị văn phòng từ chối (ví dụ chuyến đã giao xe khác) thì có nút "Bỏ việc này" cạnh nút gửi lại, để không chặn các việc bấm sau đó
- TX-03, TX-04: còn ảnh chưa gửi mà đóng trang thì trình duyệt hỏi lại, vì ảnh không lưu lại được trên điện thoại
