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
- Số test hiện tại: 1596.

## Vấn đề mở
- BIZ-05: phân loại thông báo bằng từ khóa sai rõ (snapshot `notificationTriage.test.ts`: "Bảo trì định kỳ" → fleet_tracking/high; "chưa được phân công xe" → operations). Cần backend gửi `severity`/`eventType`.
- SUPERADMIN/OWNER/MANAGER không phải role backend; menu trống với 3 role này — chưa đổi.
