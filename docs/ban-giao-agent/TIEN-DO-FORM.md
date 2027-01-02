# Tiến độ chuẩn hóa và sửa lỗi Form

- Nhánh gốc: `main` (`f7083004`, PR #28, #29, #30 đã gộp)
- Cập nhật lần cuối: 2026-12-28

## 1. Các Pull Request (gộp theo thứ tự 1 → 4)

| # | Nhánh | Base | Phạm vi | Trạng thái | Link PR |
|---|---|---|---|---|---|
| 1 | `fix/form-loi-nang` | `main` | L-01..L-06, L-09, L-10 | đã mở | https://github.com/dtv245/logictisc-app/pull/31 |
| 2 | `feat/form-chuan-chung` | `fix/form-loi-nang` | C-01..C-16 dùng chung, `CHUAN-FORM.md`, bộ kiểm thử chung, L-11, L-13 | đã mở | https://github.com/dtv245/logictisc-app/pull/32 |
| 3 | `feat/form-doi-xe-van-hanh` | `feat/form-chuan-chung` | Khách hàng, kho bãi, xe, tài xế, đơn hàng, chuyến xe, điều phối, L-07, L-08, L-12, L-14 | đã mở | https://github.com/dtv245/logictisc-app/pull/33 |
| 4 | `feat/form-tai-chinh-luong` | `feat/form-doi-xe-van-hanh` | F-01, hóa đơn, phiếu thu, quyết toán, lương, xóa code form không dùng | đã mở | https://github.com/dtv245/logictisc-app/pull/34 |

## 2. Lỗi đã xác nhận (Mục 3)

| Mã | Mô tả | Nhánh | Trạng thái | Phần chưa làm / Ghi chú |
|---|---|---|---|---|
| L-01 | Hộp "Sửa dòng hàng" mở ra trống, bấm Lưu mất dòng hàng cũ | `fix/form-loi-nang` | xong | Commit riêng đầu tiên `c6c22868` (bỏ `preserve={false}` + kiểm thử StrictMode 2 dòng → thêm dòng 3 + Hủy mở lại) |
| L-02 | Bấm đúp nút Lưu tạo hai bản ghi (`useSubmitGuard`) | `fix/form-loi-nang` | xong | Đã tạo `src/hooks/forms/useSubmitGuard.ts` và gắn vào toàn bộ form trang và hộp thoại gọi API |
| L-03 | Nhấn Enter trong ô ngày gửi luôn cả form (`preventEnterSubmit`) | `fix/form-loi-nang` | xong | Đã tạo `src/utils/forms/preventEnterSubmit.ts` và gắn vào toàn bộ form tạo/sửa (không gắn vào tìm kiếm/lọc/đăng nhập) |
| L-04 | Hóa đơn trống vẫn lưu được | `fix/form-loi-nang` | xong | Bắt buộc chọn khách, trước thuế > 0, tổng sau giảm trừ >= 0, ô tiền để trống lúc đầu (`InvoiceForm.tsx`) |
| L-05 | Mở form sửa báo lỗi đỏ khi bản ghi thiếu liên kết (`GET /api/*/null`) | `fix/form-loi-nang` | xong | Chuẩn hóa `null` và `""` thành `undefined` ở cả 3 điểm trong `EntityPicker.tsx` |
| L-06 | Chuyến COMPLETED/CANCELLED vẫn sửa được | `fix/form-loi-nang` | xong | Dùng `lockedOf` khóa ở `pages/trips/edit.tsx`; nút Sửa đã ẩn ở chi tiết (`TripShow`) và xem nhanh (`TripQuickView`) khi chuyến đã đóng |
| L-07 | Không tạo được đơn khi chưa có bảng giá | `feat/form-doi-xe-van-hanh` | xong | Thông điệp rõ lý do và việc cần làm cho `RATE_RULE_NOT_FOUND`, `RATE_RULE_AMBIGUOUS`, `QUOTE_ROUTING_UNAVAILABLE`; giữ nháp đơn và nói rõ bản nháp chỉ ở trình duyệt này cho người có quyền mở tiếp cùng trình duyệt, không đổi quyền `RATE_OVERRIDE`. |
| L-08 | Sửa đơn đổi tuyến bị mất giá và kẹt | `feat/form-doi-xe-van-hanh` | xong | Giữ giá cũ trên màn kèm nhãn "Giá của tuyến cũ" + nút "Báo giá lại", mở nhập giá tay theo quyền `RATE_OVERRIDE` kèm ghi chú lý do chưa lưu trên `UpdateLoadRequest`, chặn lưu bằng giá tuyến cũ cho người không có quyền, tự cập nhật tên đơn tự sinh theo tuyến mới. |
| L-09 | Đơn cũ có nguồn lạ không sửa được (`ENUM_VALUE_INVALID`) | `fix/form-loi-nang` | xong | Tạo `EnumSelect` + `allowedEnumRule` cho mọi ô chọn mã enum (để trống + nhắc chọn lại + chặn lưu mã cũ), dịch rõ `ENUM_VALUE_INVALID` |
| L-10 | Gõ xong nhấn Tab bị đổi thành gợi ý đầu tiên | `fix/form-loi-nang` | xong | Đổi hạng bằng lái sang `Select` có tìm kiếm (giữ được hạng cũ ngoài danh sách); thêm `defaultActiveFirstOption={false}` cho 4 `AutoComplete` trong `AddressFields.tsx` |
| L-11 | Bỏ dở form mất dữ liệu, không có câu hỏi | `feat/form-chuan-chung` | xong | Đã tạo `useFormDiscardConfirm` (mọi hộp ngoài Refine), `UnsavedChangesGuard` trong `App.tsx` (modal AntD + `beforeunload`), bật `warnWhenUnsavedChanges` cho form trang, tắt ở `LoadCreate` (giữ nháp tự lưu). Lưu ý: nút Back cứng của trình duyệt (`popstate`) không chặn được bằng modal bất đồng bộ trên `BrowserRouter` (trình duyệt vẫn kích hoạt `beforeunload` khi đóng tab/tải lại). |
| L-12 | Gắn đơn vào chuyến liệt kê cả đơn không gắn được | `feat/form-doi-xe-van-hanh` | xong | Làm mờ đơn đang chạy / đã đóng / đã thuộc chuyến khác kèm lý do (`attachableLoad.ts` trong `TripForm` và `TripAttachLoadBar`); khi tạo chuyến xong mà gắn đơn hỏng báo rõ 2 phần kèm nút "Mở chuyến xe"; ô chọn xe hiện thêm trạng thái và tải trọng. |
| L-13 | Báo lỗi hai lần và lời báo khó hiểu | `feat/form-chuan-chung` | xong | Áp chuẩn C-08 một lỗi một chỗ ở trang (`EntityCreatePage`, `EntityEditPage`, `TripCreate`, `TripEdit`, `LoadEdit`) và hộp (`useResourceCreateModal` + `ResourceModalFrame` `errorAlert`), sửa thông báo dòng hàng `0,quantity` (`LoadItemsFields`), đổi thông báo thành công thành một câu có tên việc và bản ghi (`crudNotifications.ts`). |
| L-14 | Số bị đổi ngầm hoặc nhận giá trị vô lý | `feat/form-doi-xe-van-hanh` | xong | Bỏ `changeOnBlur` kẹp ngầm ở `NumberInput` và `min = 0` ở `MoneyInput`, bỏ `min`/`max` kẹp ngầm trên các ô số sang `rules` (`fieldValidators.ts`), yêu cầu quãng đường chuyến & tải trọng xe > 0, kiểm tra SĐT (8-15 số), MST VN (10/12/10-3 số), VIN 17 ký tự dạng `warningOnly`. |

## 3. Form dựng thêm (Mục 6) và Chuẩn chung (Mục 4)

| Mã | Hạng mục | Nhánh | Trạng thái | Phần chưa làm / Ghi chú |
|---|---|---|---|---|
| C-01..C-16 | Chuẩn chung + `docs/ban-giao-agent/CHUAN-FORM.md` + bộ kiểm thử dùng chung | `feat/form-chuan-chung` | xong | Đã viết `CHUAN-FORM.md`, cập nhật `EntityFormFrame`, `ResourceModalFrame` (520/860px + `errorAlert`), `EntityPicker` (C-11 dòng phụ + mục mờ kèm lý do), `useResourceEditContract` (C-13 `Giữ bản của tôi`), và dựng bộ kiểm thử dùng chung `src/tests/fixtures/formContractSuite.ts` (bài 2, 3, 4, 6). |
| F-01 | Mở kỳ lương (`POST /api/pay-periods`) + kiểm tra chuỗi quyết toán/lương | `feat/form-tai-chinh-luong` | xong | Nút "Mở kỳ lương" ở màn Quyết toán, trong lời báo chưa có kỳ của hộp Tính quyết toán và màn Bảng lương. Điền sẵn tháng kế tiếp, báo trùng ngày dưới ô ngày, trùng mã dưới ô mã. Thiếu chính sách thì có lối sang màn Chính sách lương. Đã thử cả chuỗi với backend chạy ở máy, xem mục 7. |

## 4. Từng form trong hệ thống (Mục 5)

### Khách hàng, kho bãi, đội xe
| Form | Tệp | Nhánh | Trạng thái | Phần chưa làm / Lý do |
|---|---|---|---|---|
| Khách hàng: trang tạo, trang sửa | `customers/CustomerForm` | `feat/form-doi-xe-van-hanh` | xong | Đã đủ C-01..C-16, gutter `[16, 0]`, L-02, L-03, L-11, L-13, L-14 (SĐT, MST VN, đọc được cả `VN` và `Việt Nam`). |
| Khách hàng: hộp tạo nhanh | `customers/CustomerCreateModal` | `feat/form-doi-xe-van-hanh` | xong | Qua bộ kiểm thử dùng chung (`sharedFormContract.test.tsx`), C-08 `errorAlert`, L-13, L-14. |
| Kho bãi: trang và hộp | `terminals/TerminalForm`, `TerminalCreateModal` | `feat/form-doi-xe-van-hanh` | xong | Gutter `[16, 0]`, báo lỗi mã tối đa 5 ký tự dưới ô, danh sách quốc gia chung đọc được `VN`/`Việt Nam`, nhãn địa chỉ "Phường, xã, thành phố" cho gõ tự do. |
| Xe: trang và hộp | `trucks/TruckForm`, `TruckCreateModal` | `feat/form-doi-xe-van-hanh` | xong | Gutter `[16, 0]`, L-02, L-05, L-13, L-14 (năm sản xuất không kẹp ngầm, tải trọng > 0, VIN `warningOnly`). |
| Thêm tài xế | `drivers/DriverCreateForm` | `feat/form-doi-xe-van-hanh` | xong | Gutter `[16, 0]`, L-10, L-11, L-14 (SĐT), chuẩn C-01..C-16. |
| Sửa tài xế | `drivers/DriverForm`, `SalaryFields` | `feat/form-doi-xe-van-hanh` | xong | Gộp thành 1 ô "Họ và tên" dùng chung `splitFullName`, gutter `[16, 0]`, L-14 (SĐT), không đổi hành vi xóa vai trò của backend. |
| Giấy tờ tài xế (11 nhóm) | `drivers/profile/DriverRecordDialog`, `DriverRecordFields` | `feat/form-doi-xe-van-hanh` | xong | Chuyển `RecordForm` sang `ResourceModalFrame` (520/860px), gutter `[16, 0]`, C-08 `errorAlert`, L-10, L-11, L-14. |
| Chấm công: thêm, sửa, hủy ca | `drivers/attendance/ShiftDialogs` | `feat/form-doi-xe-van-hanh` | xong | Chuyển `ShiftFormModal` (860px) và `VoidShiftModal` (520px) sang `ResourceModalFrame`, giờ ra > giờ vào, L-02, L-11, L-14. |

### Đơn hàng
| Form | Tệp | Nhánh | Trạng thái | Phần chưa làm / Lý do |
|---|---|---|---|---|
| Tạo đơn | `loads/form/*` | `feat/form-doi-xe-van-hanh` | xong | L-07, chỉ hiện 1 lỗi thiếu điểm lấy/giao khi địa chỉ chưa mở (không hiện lỗi vĩ độ/kinh độ thô), làm rõ đơn vị mỗi kiện trên bảng hàng. |
| Sửa đơn | `loads/form/*`, `pages/loads/edit.tsx` | `feat/form-doi-xe-van-hanh` | xong | L-08, L-09, L-11, L-13, C-01..C-16. |
| Dòng hàng | `loads/show/LoadItemsCard`, `loads/LoadItemsFields` | `feat/form-doi-xe-van-hanh` | xong | L-01, L-13, L-14; dùng chung bố cục bảng có tên cột với `LoadGoodsFields`, nút xóa không rớt dòng, ghi rõ "Khối lượng cả dòng (kg)", hộp dùng `ResourceModalFrame`. |
| Bổ sung thông tin thiếu | `loads/LoadMissingInfo` | `feat/form-doi-xe-van-hanh` | xong | Áp `applyBackendFieldErrors` map `distance`/`weightLbs`/`volumeCuft` xuống ô nhập và bỏ toast trùng (C-08). |
| Báo sự cố | `loads/show/LoadExceptionReportModal` | `feat/form-doi-xe-van-hanh` | xong | Đổi sang `ResourceModalFrame` (520px), áp `applyBackendFieldErrors`, C-08 `errorAlert`, L-11. |
| Xử lý xong sự cố | `loads/show/LoadExceptionsCard` | `feat/form-doi-xe-van-hanh` | xong | Đổi sang `ResourceModalFrame` (520px), áp `applyBackendFieldErrors`, thêm kiểm thử lưu `LoadExceptionsCard.test.tsx`. |
| Gắn đơn vào chuyến | `LoadAttachTrip`, hộp gắn đơn ở trang chuyến | `feat/form-doi-xe-van-hanh` | xong | L-12, làm mờ đơn không gắn được kèm lý do, L-02. |
| Tải tài liệu | `loads/show/DocumentUploadModal` | `feat/form-doi-xe-van-hanh` | xong | Đồng nhất sang `ResourceModalFrame`, `useSubmitGuard`, `useFormDiscardConfirm`; giữ khóa `DOCUMENT_UPLOAD_CONTRACT_CONFIRMED = false`. |
| Hóa đơn từ cước, phụ phí xăng dầu | `loads/finance/PrimaryInvoiceForm`, `FscPreview` | `feat/form-doi-xe-van-hanh` | xong | Đồng nhất `validateTrigger="onBlur"`, `scrollToFirstError`, L-14; giữ khóa `BILLING_COMMANDS_RUNTIME_VERIFIED = false`. |

### Chuyến và điều phối
| Form | Tệp | Nhánh | Trạng thái | Phần chưa làm / Lý do |
|---|---|---|---|---|
| Tạo, sửa chuyến | `trips/TripForm`, `pages/trips/create.tsx`, `edit.tsx` | `feat/form-doi-xe-van-hanh` | xong | Chuyển sang `EntityFormFrame` (C-01, bỏ `<Create>`/`<Edit>` Refine), gutter `[16, 0]`, L-02, L-05, L-06, L-12, L-14. |
| Hộp tạo chuyến | `trips/TripCreateModal` | `feat/form-doi-xe-van-hanh` | xong | L-12 (đơn mờ kèm lý do, xe hiện trạng thái & tải trọng, thông báo 2 phần + nút Mở chuyến), L-14. |
| Phân công tài xế | `trips/show/TripDriverAssignments` | `feat/form-doi-xe-van-hanh` | xong | Chuyển sang `ResourceModalFrame` (520px), nút "Phân công", bỏ toàn bộ chữ cứng sang i18n 3 ngôn ngữ, `NumberInput` + `DATE_TIME_DISPLAY_FORMAT`, lỗi theo ô (`applyBackendFieldErrors`). |
| Từ chối đề xuất xe | `tms-flow/RejectSuggestionModal` | `feat/form-doi-xe-van-hanh` | xong | Chuyển sang `ResourceModalFrame` (520px), lỗi theo ô (`applyBackendFieldErrors`), bỏ `preserve={false}`, thêm kiểm thử lưu `RejectSuggestionModal.test.tsx`. |
| Trang tài xế: báo sự cố, ảnh giao hàng | `driver-trip/IncidentForm`, `DriverProofPage` | `feat/form-doi-xe-van-hanh` | xong | Chuẩn ô nhập (`NumberInput`, `validateTrigger="onBlur"`, L-02, L-14), giữ nguyên cờ tắt. |

### Tài chính và lương
| Form | Tệp | Nhánh | Trạng thái | Phần chưa làm / Lý do |
|---|---|---|---|---|
| Hóa đơn: tạo, sửa | `invoices/InvoiceForm` | `feat/form-tai-chinh-luong` | xong | Lưu khi trống báo dưới ô, nút "Lưu hóa đơn" khi sửa. Đã lập và mở lại một hóa đơn nháp trên backend ở máy. |
| Phiếu thu | `payments/PaymentForm` | `feat/form-tai-chinh-luong` | xong | Lỗi một chỗ, lỗi địa chỉ người trả tự mở khối địa chỉ. Đã ghi một phiếu trên backend ở máy. |
| Ghi chú, hủy phiếu thu | `PaymentNoteForm`, `PaymentCancelModal` | `feat/form-tai-chinh-luong` | xong | Hủy bắt buộc có lý do, hỏi trước khi bỏ dở. Đã sửa ghi chú và hủy phiếu trên backend ở máy, lý do được lưu. |
| Chính sách trả tài xế | `settlements/DriverPayPolicyForm`, `DriverPayPolicyModal` | `feat/form-tai-chinh-luong` | xong | Nhắc trước khi lưu rằng chính sách không sửa được, lỗi nằm trong hộp. Đã tạo trên backend ở máy. |
| Mở kỳ lương (F-01) | `settlements/*` | `feat/form-tai-chinh-luong` | xong | `crud/PayPeriodCreateButton`, xem F-01. |
| Tính quyết toán | `settlements/CalculateSettlementModal` | `feat/form-tai-chinh-luong` | xong | Có nút mở kỳ khi chưa có kỳ, lối sang Chính sách lương khi `DRIVER_PAY_POLICY_UNAVAILABLE`. Đã tính trên backend ở máy. |
| Điều chỉnh, duyệt, khóa, mở lại quyết toán | `CreateAdjustmentModal`, `SettlementReasonModal` | `feat/form-tai-chinh-luong` | xong | Lỗi theo ô, một chỗ. Vai không đọc được đơn, chuyến thì không thấy hai ô chọn đó (trước đây bị từ chối 403). Đã gửi duyệt, duyệt, khóa, điều chỉnh trên backend ở máy. |
| Tính lương, hẹn trả, đối soát | `payroll/PayrollCalculateCard`, `RecentPayrolls`, `SchedulePayrollPaymentModal`, `ReconcilePayrollPaymentModal` | `feat/form-tai-chinh-luong` | xong | Bấm đúp không còn làm hộp xác nhận tự đóng. Sai số tiền, tiền tệ, người nhận hoặc mã giao dịch khi đối soát thì báo dưới đúng ô. Đã chạy tới "Đã chi trả xong", phần thuế dùng bộ tính giả (mục 7). |
| Xóa code form không dùng | `create.tsx`/`edit.tsx` của 9 resource 404, `ResourceCreatePage`, `ResourceEditPage`, kiểm tra `ResourceEditModal` & `resourceForms.ts` | `feat/form-tai-chinh-luong` | xong | Xóa 18 trang tạo, sửa không mở được, `ResourceCreatePage`, `ResourceEditPage`, `ResourceEditModal` và phần chỉ chúng dùng. Không danh sách nào còn mở hộp sửa cũ. Bấm Sửa ở danh sách thì mở trang sửa. Giữ `resourceFormDefinitions` vì bộ lọc và ngăn xem còn dùng. |

## 5. Việc của backend (chỉ ghi lại, không tự làm)

| Việc | Vì sao |
|---|---|
| Thêm `version` cho khách hàng, kho bãi, tài xế, hóa đơn | Hai người cùng sửa thì người sau đè mất của người trước mà không ai biết. Đã thử với khách hàng và tài xế |
| Lưu và trả về `originTerminalId`, `destinationTerminalId` của đơn | App có gửi nhưng backend bỏ qua, nên mở sửa thì ô điểm lấy, điểm giao trống, chỉ còn chữ địa chỉ |
| `GET` danh sách cho quy tắc giá và hợp đồng giá | Có `POST /api/rating/rules`, `/api/rating/contracts` nhưng không đọc lại được danh sách, nên chưa làm được màn Bảng giá |
| Cho ghi lý do sửa giá khi sửa đơn | Tạo đơn có (`pricing`), sửa đơn (`UpdateLoadRequest`) không có |
| Chặn sửa chuyến COMPLETED và CANCELLED | Đã thử với chuyến COMPLETED, hiện backend vẫn nhận |
| Chặn hai kỳ lương chồng ngày nhau | Hiện chỉ chặn trùng mã (`PAY_PERIOD_EXISTS`). Đã thử ở máy: chuyến đã tính ở kỳ này thì kỳ chồng ngày bị từ chối (`SETTLEMENT_SOURCE_ALREADY_USED`), nên không trả hai lần, nhưng vẫn mở được kỳ thừa |
| Không bắt buộc email tài xế, không bắt buộc mã bưu chính của kho bãi và đơn | Nhiều tài xế không có email, địa chỉ ở Việt Nam thường không ghi mã bưu chính |
| Đọc và lưu cấu hình lương | Có lệnh ghi trong `/api/payroll/configuration`, chưa có lệnh đọc |
| Thêm bộ tính thuế và bảo hiểm (`PayrollTaxAdapter`) | Backend chưa có bộ nào, nên mọi bảng lương dừng ở "Cần kiểm tra" và không duyệt, khóa, chi trả được |
| Nối ngân hàng hoặc cổng chi trả lương | Bấm "Gửi lệnh chi trả" luôn bị từ chối vì chưa có nhà cung cấp nào được cấu hình |
| Kiểm tra định dạng điện thoại, mã số thuế | Hiện backend nhận mọi chữ |
| Bật dịch vụ tính đường đi (`ROUTE_OPTIMIZATION_OSRM_BASE_URL`) | Thiếu thì báo giá trả 503 và không tạo được đơn nếu không có quyền nhập giá tay |

Ghi chú địa chỉ Việt Nam: từ 01/07/2025 Việt Nam còn 34 tỉnh, thành và bỏ cấp huyện. Đợt này chỉ đổi nhãn thành "Phường, xã, thành phố" và cho gõ tự do; không đổi dữ liệu cũ và không thay danh mục 63 tỉnh (để người dùng quyết vì ảnh hưởng tra tọa độ và mã bưu chính).

## 6. Tự quyết

- Bắt đầu từ `main` (`f7083004`) vì PR #28, PR #29 và PR #30 đã gộp vào `main`.
- Đường dẫn dùng chung sau PR #30 đã chuyển sang `src/hooks/crud/`, `src/hooks/ui/`, `src/utils/http/apiErrorText.ts`; giữ nguyên cấu trúc thư mục hiện tại, đặt `useSubmitGuard` ở `src/hooks/forms/useSubmitGuard.ts` và `preventEnterSubmit` ở `src/utils/forms/preventEnterSubmit.ts`.
- L-14 mã số thuế khách hàng: khi `addressCountry` còn để trống (do khối Địa chỉ thu gọn trên hộp tạo nhanh) hoặc chọn Việt Nam (`VN`/`Việt Nam`), áp dụng kiểm tra MST Việt Nam (10 số, 12 số hoặc 10-3 số); chỉ bỏ qua khi người dùng chọn rõ quốc gia ngoài Việt Nam.
- Kỳ lương điền sẵn bắt đầu ngay sau kỳ cuối cùng, tới hết tháng đó. Chưa có kỳ nào thì lấy tháng sau. Mã đã có thì thêm số thứ tự.
- Không đọc được danh sách kỳ thì khóa nút "Mở kỳ lương", vì không kiểm tra được trùng ngày.
- Lệnh xác nhận rồi chạy (duyệt, khóa, gửi chi trả) hỏng thì đóng hộp xác nhận và hiện lỗi ở trang, để chỉ báo một chỗ.
- Khung hộp form dùng chung tự đặt tên hộp theo tiêu đề, vì antd chỉ đặt tên khi tiêu đề nằm ở prop `title`.
- Bấm ra ngoài không đóng hộp xác nhận: lần bấm thứ hai của một cú bấm đúp rơi vào nền và đóng luôn hộp vừa mở.
- Không giới hạn độ dài ghi chú hóa đơn, mã giao dịch và diễn giải phiếu thu, vì backend không giới hạn.
- Kiểm thử của trang tạo, sửa dựng sẵn được chuyển sang form đang dùng (sửa chuyến, thêm khách, form xe). Bài chỉ kiểm tra thành phần đã xóa thì xóa cùng thành phần đó.

## 7. Đã thử với backend chạy ở máy

Backend `main` (`4d77c81`), PostgreSQL 16, dữ liệu mẫu, cơ sở dữ liệu riêng có chữ "demo".

| Bước | Kết quả |
|---|---|
| Tạo chính sách lương 3.000 đ/km | Được. Bấm đúp chỉ gửi một yêu cầu, Enter ở ô ngày không gửi |
| Mở kỳ lương 10/2026 từ hộp Tính quyết toán | Được, kỳ mới tự được chọn. Trùng ngày và trùng mã báo dưới ô |
| Tính quyết toán, gửi duyệt, duyệt, khóa | Được. 51 km thành 153.879 đ |
| Tạo bản điều chỉnh | Được, trừ 50.000 đ |
| Tính lương | Chạy, nhưng dừng ở "Cần kiểm tra" vì backend chưa có bộ tính thuế |
| Gửi duyệt, duyệt, khóa sổ, hẹn chi trả | Được, sau khi thêm bộ tính thuế giả vào bản sao backend ở máy |
| Gửi lệnh chi trả | Backend từ chối vì chưa nối ngân hàng. App hiện đúng lý do |
| Đối soát | Được. Dòng cần đối soát được tạo thẳng trong cơ sở dữ liệu demo vì chưa có ngân hàng báo về |
| Ghi phiếu thu, sửa ghi chú, hủy phiếu, lập hóa đơn nháp | Được |
