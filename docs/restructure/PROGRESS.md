# Tiến độ tái cấu trúc
Agent cập nhật cuối mỗi phiên. Mục [DUYỆT] do người dùng đánh dấu.

## Số liệu gốc (điền ở Phiên 1)
- Commit gốc: 7a54262   Nhánh: refactor/global-structure   Tag: pre-restructure
- build: PASS (exit 0)   lint: PASS (exit 0)   test: 1205 pass (177 test files, exit 0)

## Phiên
| Phiên | Trạng thái | Commit | Ghi chú |
|---|---|---|---|
| 1 Chuẩn bị | done | 7a54262 | Xác minh commit gốc, bộ kiểm tra xanh (1205 test pass), đặt tag pre-restructure |
| 2 Khung + mapping | done | HEAD | Lập docs/restructure/mapping.md đầy đủ các domain |
| 3 Domain thử nghiệm | done | HEAD | Domain accidents: 3 file (components, resources, types) + test |
| 4 Tiền lương | todo | | |
| 5 Vận hành | todo | | |
| 6 Điều phối + bản đồ | todo | | |
| 7 Vỏ ứng dụng | todo | | |
| 8 Quét hàm lặp | todo | | |
| 9 Gom utils | todo | | |
| 10 ESLint + dọn | todo | | |

## Domain
| Domain | Số file | Trạng thái |
|---|---|---|
| accidents | 3 | done |
| containers | 2 | done |

## Quyết định đã duyệt
- 2026-12-16 · D-02: ẩn route/menu luồng tài xế tự đăng nhập (`/profile/payslips`, `/profile/driver`), giữ code chờ chốt spec.
- 2026-12-16 · D-04: xóa hẳn tính năng Optimization, Executive report, Fleet report (route, menu, code, type, test). Số test gốc 1819 → 1648 (−171, toàn bộ là test của các tính năng đã xóa).
- 2026-12-16 · DEAD-01/DEAD-02: xóa 69 file production không chạy tới từ `main.tsx` (map, ai-dispatch cũ, dashboard tms-flow cũ, operations, bản sao formatters/calculations…) cùng test của chúng. Số test 1648 → 1563 (−85). Giữ lại có chủ ý: `ResourceCreateModal` (DUP-03), `utils/containerNumber`, `config/devProxyOffline` (vite.config dùng), `MyPayslipsPage` (D-02).
- 2026-12-16 · DEAD-03: gỡ 10 gói không còn import: deck.gl, @deck.gl/mapbox, maplibre-gl, react-map-gl, h3-js, @turf/turf, @mapbox/polyline, @types/mapbox__polyline, @refinedev/simple-rest, zustand.
- 2026-12-16 · BUG-02: form tạo hóa đơn không còn chọn trạng thái, luôn gửi `draft`.
- 2026-12-16 · TEST-02 + sửa lỗi: `notificationTriage` không còn gắn thông báo vào lô hàng/đề xuất AI bất kỳ theo vị trí (`pool[index % n]`) khi thông báo không nêu lô; bỏ tham số `index`. Snapshot chốt mức độ/nhóm hiện tại.
- 2026-12-16 · BIZ-03 + TEST-05: `utils/monthlyTrend.ts` — thiếu chi phí thì lợi nhuận/biên lãi = null (trước đây = doanh thu, biên 100%).
- 2026-12-16 · TEST-09: test `toWireDecimal`, `isLegacyDraftInvoice`.
- 2026-12-16 · BIZ-01 (D-05 mặc định): bỏ ô chọn trạng thái ở LoadForm và TripCreateModal (giữ trường ẩn; Trip mặc định `draft` thay `planned`).
- 2026-12-16 · CC-07: tổng tiền ở PayrollSettlementPicker định dạng theo tiền tệ.
- 2026-12-17 · TEST-01/03/04/06/08 xong; TEST-07 phủ qua TmsFlowMap.test + dispatchMapFeatures.test; TEST-10 đã có sẵn trong AppSider.test.
- 2026-12-17 · BIZ-04 (tạm): test hợp đồng khóa `SETTLEMENT_COMMAND_STATES` với `DriverPayEngine` backend.
- 2026-12-17 · BIZ-06 + DUP-09: TMS/AI đi qua client chính (token phiên, refresh 401, X-Request-Id, timeout); bỏ dò token trong localStorage.
- 2026-12-17 · BIZ-07: OSRM vào `api/routing/routing.api.ts`; `VITE_ROUTING_API_URL` khai trong render.yaml.
- 2026-12-17 · DUP-01 (một `formatDurationMinutes`), DUP-02 (đã một bản), DUP-05 (Load/Container = DTO), DUP-07 (`rolesCan` + `DRIVER_FULL_PROFILE_VIEW`).
- 2026-12-17 · MIG-01: `src/features/` đã xóa (23 domain, mỗi domain một commit). MIG-02: formatters→utils/formatters, forms→components/forms, table→components/table; ngoại lệ: router/, providers/, config/, styles/, assets/, tests/. MIG-03/04/06 xong. MIG-05: chỉ còn import `@/`, bỏ alias cũ và mọi barrel (trừ `locales/index.ts` là module i18n). MIG-07: 132 test về cạnh file; `src/tests/` còn test tích hợp/hợp đồng + fixture.
- 2026-12-17 · SPLIT-03 (navConfig tách khỏi AppSider 942→678 dòng), SPLIT-02 bước 1 (helper dữ liệu bản đồ ra utils).
- 2026-12-17 · CC-03 (`lib/logger`), CC-04 (0 TODO; enum là String tự do ở backend; BE-TRUCK-01/02), CC-05 (mọi eslint-disable có lý do).
- 2026-12-17 · Chủ dự án chốt: bỏ hẳn role SUPERADMIN/OWNER/MANAGER (backend không có). `normalizeJwtRoles` loại 3 tên này khỏi token. Số test 1623 → 1617 (hai test lặp theo `JWT_ROLES` bớt 3 lượt mỗi test).
- 2026-12-17 · Chủ dự án chốt: khối Hiệu quả kinh tế chỉ dùng VND; bỏ nút VND/USD và tỷ giá 24800 (kể cả 3 hàm xuất CSV).
- 2026-12-17 · SPLIT-01: `DispatchPage` 1121→515 dòng (queue, approvals thành hook; panel, danh sách quyết định, trợ lý, cảnh báo thành component). SPLIT-05/DUP-06: `LoadAiDispatchSection` 736→383 (thẻ ứng viên, modal duyệt/từ chối, `describeAiCandidate`). SPLIT-06: `ResourceFormFields` 78 dòng. SPLIT-07: `useDashboardData` 155 dòng, ghép từ `useReportQuery`/`useResourceCount`/`useMonthlyFinancialTrend`, có test chụp nguyên các request.
- 2026-12-17 · SPLIT-08: `useAbortableRequest` cho `DriverProfileSection` (15→8 `useState`); tìm kiếm/sắp xếp/thống kê tài liệu ra `utils/documents/documentLibrary`.
- 2026-12-18 · DUP-03: `useResourceCreateModal` dùng chung cho 8 modal tạo mới (−430 dòng). `LoadCreateModal` giữ khung riêng vì có cờ chống gửi trùng.
- 2026-12-18 · DUP-04: trang chi tiết khách hàng và xe tải chỉ trùng khung lỗi/đang tải, không dựng component chung. Thay vào đó SPLIT-09: `pages/trucks/show.tsx` 754→378 (4 panel ra `components/trucks/show/`). Chuyển CSS module vào `src/components` làm lộ 3 màu tương phản dưới 4.5:1, đã làm đậm.
- 2026-12-18 · SPLIT-02 bước 2: `MapboxDispatchMapCanvas` 924→530 (`lib/mapbox/dispatchMapStyle`, `lib/mapbox/dispatchMapMarkers`, `hooks/tms-flow/useDispatchMapInstance`).
- 2026-12-18 · DUP-06 xong: `DocumentStatsBar` (một `DocumentStatCard`), `useTmsQueries` (`utils/tms-flow/dispatchBoardPaging` + helper polling/fallback), `formatters/dateTime` (`formatLenient`). DUP-08: `utils/statusMatch` (`isStatus`, `statusOptionKey`) thay 9 chỗ tự đổi hoa/thường; chuẩn hóa ở tầng api vẫn chờ backend chốt enum.
- 2026-12-18 · SPLIT-09: `ShipmentDetailPage` 678→482 (4 panel ra `components/tms-flow/shipment/`), `pages/notifications/list.tsx` 666→478 (`NotificationKpiBar`, `NotificationIssuesSidebar`).
- 2026-12-22 · CLEAN_PLAN giai đoạn 0–5: mỗi component có một chỗ theo nơi dùng (`ui`, `forms`, `crud`, `map`, `layout` và thư mục từng màn), test nằm cạnh file, xóa lại `src/features/`. `eslint.boundaries.js` chặn import sai tầng, import chéo màn và import `../`. Thay cho `mapping.md` (đã xóa).
- 2026-12-22 · D-02 (thay quyết định 2026-12-16): bỏ hẳn luồng tài xế tự đăng nhập, gồm `/api/driver/me/*` ở frontend, quyền `DRIVER_PROFILE_SELF_VIEW` và chế độ gửi yêu cầu của `AttendanceAdjustmentModal`. Dữ liệu chấm công từ backend vẫn có thể mang `source: "DRIVER_SELF"`.
- 2026-12-22 · Xóa giao diện `employees` (không có route) và `ResourceCreateModal` (DUP-03 đã xong). Giữ resource và type của employees cho ô chọn nhân viên.
- 2026-12-22 · CLEAN_PLAN giai đoạn 6 (một phần): xóa 410 class CSS không còn nơi dùng; tách `integration/createModals.*` thành test cạnh từng popup, dùng chung `tests/fixtures/renderWithRefine`. Chưa làm: 32 file trên 400 dòng.
- 2026-12-22 · `scripts/generate-handoff-types.py` đọc OpenAPI từ backend đang chạy (`--source`, `--out`, `--check`). `handoff.generated.ts` chưa sinh lại; `--check` ngày 22/12 báo 212 schema mới, 12 schema backend không còn, 113 mục khác nội dung.
- 2026-12-22 · Sinh lại `handoff.generated.ts` theo backend có V68 và lưu bản chụp hợp đồng ở `src/tests/fixtures/handoff/openapi.json`. CI so type với bản chụp; `api-contract.yml` so bản chụp với backend trên Render mỗi ngày; `apiPaths.test.ts` chặn đường dẫn không có trong hợp đồng.
- 2026-12-22 · Bỏ màn xem trước và nút tải chứng từ: chúng tự vẽ nội dung, dấu xác thực và chữ ký vì backend chưa có API trả nội dung tệp. Nút tải để khóa đến khi có API đó. Bỏ cột số dư hóa đơn, ngày nghiệp vụ và loại nguồn quyết toán vì backend không trả.
- 2026-12-22 · Gỡ luồng duyệt yêu cầu chỉnh sửa công (backend CLEAN_PLAN_API mục 1.1): `AttendanceAdjustmentModal`, tab và cột chờ duyệt ở `DriverAttendancePage`, nhãn chờ duyệt ở tab chấm công, 3 hàm gọi `/api/drivers/attendance/adjustments`. Giữ danh sách lịch sử sửa ca trên timeline. Phải lên trước khi backend gỡ route. `handoff.generated.ts` và `openapi.json` sinh lại sau khi backend đã triển khai.
- 2026-12-23 · CLEAN_PLAN giai đoạn 6: tách `AppSider`, `DispatchMapLayers`, `ResourceDetailView`, `NotificationHeaderIcon` thành file nhỏ cạnh component, không đổi giao diện. Phần đặt focus của khung thông báo ở lại component cha: Popover giữ nguyên nội dung khi đóng nên effect bên trong không chạy lại ở lần mở sau (có test).
- 2026-12-23 · CLEAN_PLAN giai đoạn 6: tách tiếp 25 file trên 400 dòng, không đổi giao diện và hành vi. Hằng, type và hàm thuần sang file cạnh đó hoặc `types/`, `utils/`, `constants/`; khối JSX lớn thành component con; effect dài thành hook cạnh component. Kho dùng chung một bản đồ Mapbox nằm trong `components/map/useSharedMapInstance.ts`. Còn 2 file của màn chuyến xe, xem CLEAN_PLAN mục giai đoạn 6.
- 2026-12-24 · CLEAN_PLAN giai đoạn 6 xong: tách `TripOverviewPanel` (477 → 206 dòng) và `TripStopsTimeline` (606 → 334), HTML trước và sau giống nhau. Không còn file production nào trên 400 dòng (không tính locales và file sinh tự động).
- 2026-12-24 · Chuẩn hóa form (3 đợt): mỗi form một `*Form.tsx` dùng cho popup, trang tạo và trang sửa. Đơn vị km, kg, m³; tiền mặc định VND; ngày DD/MM/YYYY. `trucks.vehicleCapacity` lưu kg nên không quy đổi; đơn giá tài xế nhập theo km, gửi lên theo dặm (`utils/payRateUnits`).
- 2026-12-24 · Đơn hàng không còn ô chọn xe. Chuyến quyết định xe và trạng thái `ASSIGNED`/`DRAFT` của đơn (BR-LOAD-02). Cần backend nhánh `feat/load-trip-truck-rules` (V70, V71), backend lên trước.
- 2026-12-24 · Mở `CORE_VERSIONED_WRITES_RUNTIME_VERIFIED` sau khi thử PUT thật cho xe, đơn, chuyến. Nút Sửa ở danh sách chuyến mở trang sửa. Sửa đơn khóa lại bằng `LOAD_EDIT_ROUND_TRIP_SAFE` (PR 10) cho tới khi backend trả đủ field nguồn đơn.
- 2026-12-24 · Thanh nút dính đáy (`FormFooterBar`) từng gửi mỗi lần lưu hai lần, ví dụ tạo trùng khách hàng. Đã sửa ở component chung, có test.
- 2026-12-24 · PUT ghi đè cả bản ghi. `LoadView` của backend trả thêm nguồn đơn bên ngoài để sửa đơn không làm mất dữ liệu; `src/pages/loads/edit.save.test.tsx` kiểm mọi trường đã lưu.
- Số test hiện tại: 1892 (339 file).

## Vấn đề mở
- Khối Hiệu quả kinh tế (EconomicPerformanceSection): chủ dự án chốt 2026-12-18 dùng API thật. Đã nối `/reports/financials/monthly` (6 tháng, VND), `/reports/operations/on-time-delivery` theo tháng, `/reports/profitability/by-lane`, `/reports/drivers/ranking`; tách component (856 → 112 dòng). DISPATCHER không có quyền báo cáo tài chính nên thấy thông báo "không có quyền". Bỏ luôn dữ liệu mẫu của bản tin AI và lịch tài xế trên dashboard (chưa có API, hiện trạng thái trống).
- Chưa làm, cần backend: BIZ-02 (backend tính tổng hóa đơn), BIZ-05/SPLIT-04 (backend gửi `severity`/`eventType`), BIZ-04 bản cuối (`allowedActions`).
- Chưa làm, khối lượng lớn: CC-01 (1007 style inline), CC-02 (i18n 261 file), CC-06 (prettier, cần sửa `package.json`), CC-08 (`noUncheckedIndexedAccess`, 178 lỗi).
- CC-06 cần công cụ format (prettier chưa có trong package.json; thêm cần duyệt). CC-08 `noUncheckedIndexedAccess`: 178 lỗi nếu bật.
- BIZ-05: phân loại thông báo bằng từ khóa sai rõ (snapshot `notificationTriage.test.ts`: "Bảo trì định kỳ" → fleet_tracking/high; "chưa được phân công xe" → operations). Cần backend gửi `severity`/`eventType`.
