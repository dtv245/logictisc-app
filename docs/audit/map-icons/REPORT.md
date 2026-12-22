# Thay icon bản đồ bằng bộ Maki/Temaki — báo cáo

Nhánh `feat/map-icons`, tạo từ `main` tại `f3f1cf7`. Chưa push.

## Commit

| Bước | Commit | Nội dung |
| --- | --- | --- |
| 0 | `2001609` | Áp `map-icons.patch`: `mapIcons.ts`, `registerMapIcons.ts`, `@mapbox/maki@8.2.0`, `temaki@2.3.0` |
| 1 | `9b16718` | Nạp bộ icon khi tạo bản đồ (`useDispatchMapInstance`, `MapShell`), gỡ khi dọn dẹp; sửa 3 lỗi trong `installMapIcons` |
| 2 | `0c70bf1` | `VehicleLayer`: bỏ `createTruckIcon`, dùng `vehicleIconLayer` + `vehicleHeadingLayer` |
| 3 | `56125d5` | `DispatchMapLayers`: bỏ `createStopPin`, ghim A/B dùng `ceta-stop-*`, neo `bottom` |
| 4 | `2b74d8c` | Marker DOM (`dispatchMapMarkers.ts`, `MapboxDispatchMapCanvas.tsx`) |
| 5 | `851b575`, `3fda3c4` | Chú thích, cụm xe, chấm trạng thái trong thẻ thông tin |
| 6 | `8e76ff3` | Dashboard Leaflet (`NetworkRouteMap.tsx`) |

Mỗi commit đều chạy `detect_changes` trước khi commit, trừ bước 3: commit đó chạy `detect_changes` sau (kết quả MEDIUM, chỉ trong các luồng của `DispatchMapLayers`). Bước 2 cho kết quả HIGH vì `VehicleLayer` dùng chung cho 3 màn hình (điều phối, theo dõi trực tiếp, danh sách chuyến); test của cả 3 màn hình đều qua. Các bước còn lại cho kết quả LOW.

## File đã đổi và lý do

**Bộ icon (`src/lib/mapbox`)**
- `mapIcons.ts`, `mapIcons.test.ts`: lấy nguyên từ patch, không sửa.
- `registerMapIcons.ts`: giữ nguyên API công khai. Thêm một tham số tùy chọn `isCurrent` vào `registerMapIcons` (có giá trị mặc định nên lời gọi cũ không đổi). Sửa 3 lỗi:
  1. **Cảnh báo "image could not be loaded".** Layer được thêm trước khi ảnh giải mã xong, nên Mapbox báo thiếu ảnh. Cách sửa: bắt sự kiện `styleimagemissing` cho các id `ceta-` và thêm ngay một ảnh trong suốt đúng kích thước cuối, `pixelRatio: 2`, `sdf` riêng cho mũi tên. Khi ảnh thật giải mã xong thì `updateImage` thay vào; việc này hợp lệ vì kích thước bằng nhau.
  2. **Đua khi đổi theme sáng ↔ tối.** Nếu lần nạp theme cũ xong muộn hơn, nó ghi đè ảnh của theme mới. Cách sửa: dùng bộ đếm `generation`, chỉ lần nạp mới nhất được ghi.
  3. **Lỗi giả sau khi dọn dẹp.** Bản đồ đã `remove()` nhưng promise vẫn chạy tiếp và ghi log lỗi. Cách sửa: thêm cờ `disposed`.
- `registerMapIcons.test.ts`: test cho cả 3 lỗi trên.
- `dispatchMapMarkers.ts`:
  - Ghim điểm dừng và xe dựng bằng `buildMapIconSvg`.
  - Mũi tên hướng đi xoay trên phần tử con. Gốc marker do `mapboxgl.Marker` định vị bằng `transform`, nên gốc không có `transform`/`transition`.
  - Xe của lô đang chọn có vòng nhấn mảnh màu `MAP_ICON_PALETTE.available` và nhãn biển số phẳng.
  - `stopPinColor` lấy màu từ `MAP_ICON_PALETTE` (bỏ màu Google).
  - Bỏ `box-shadow` trên marker và trên nhãn khoảng cách giữa tuyến.
  - Giữ `aria-label`, `title`, `escapeHtml`, `data-testid`.
- `dispatchMapStyle.ts`:
  - Cụm xe màu `MAP_ICON_PALETTE.logistics.light`, viền halo 2px theo theme.
  - Xe ngoài cụm chuyển từ chấm tròn tô màu cứng sang `vehicleIconLayer` + `vehicleHeadingLayer`.

**Lớp bản đồ (`src/components/map`)**
- `VehicleLayer.tsx`, `vehicleLayer.types.ts`, `vehicleLayer.utils.ts`:
  - Feature có thêm `status` (đã chuẩn hóa), `heading` (bỏ hẳn khi không có), `plate`, `selected`.
  - Lớp mũi tên nằm ngay dưới lớp icon.
  - Giữ nguyên cụm xe, mô hình 3D, hoạt ảnh 1200 ms, halo chọn và click/`onSelect`.
  - Ảnh cũ `vehicle-truck-*` và lớp nhãn cũ được gỡ khi cài đặt và khi dọn dẹp, phòng trường hợp style còn giữ chúng.
- `DispatchMapLayers.tsx`:
  - Ghim A/B dùng `mapIconImageId("stop-pickup" | "stop-delivery")` với `icon-anchor: bottom`.
  - Giữ các lớp tuyến và `slot: "top"`.
  - Trạng thái điều phối (`signal_lost`, `maintenance`, `out_of_service`) được giữ nguyên thay vì gộp về moving/idle/unknown, nên mỗi xe có đúng màu của nó.
- `MapShell.tsx`: cài bộ icon cho cả bản đồ mới và bản đồ được tái sử dụng (parked map).
- `MapLegendIcons.tsx`: `LegendPin`/`LegendTruck` vẽ bằng chính SVG của icon bản đồ. Bỏ `#188038`/`#ea4335` và bóng đổ.

**Màn hình điều phối**
- `useDispatchMapInstance.ts`: cài/gỡ bộ icon; trả thêm `styleVersion`, tăng sau mỗi `style.load`.
- `MapboxDispatchMapCanvas.tsx`:
  - Lấy theme từ `detectMapTheme(map)`. Marker vẽ lại khi `styleVersion` đổi.
  - Marker xe đã có được vẽ lại tại chỗ, nên popup đang mở vẫn giữ. Trước đây marker cũ chỉ được dời vị trí, nên hướng, trạng thái và theme không bao giờ cập nhật.
- `TmsFlowMap.tsx`: chấm trạng thái xe trong thẻ thông tin dùng màu của icon.
- `src/utils/tms-flow/dispatchMapFeatures.ts`: `statusColors` lấy màu từ `MAP_ICON_PALETTE`. `buildVehiclesFeatureCollection` ghi thêm `status`/`plate`/`heading` cho lớp icon.

**Dashboard (bước 6)**
- `networkMapIcons.ts` (mới): dựng nội dung `divIcon` bằng `buildMapIconSvg`, kích thước theo `MAP_ICON_SIZE`. Ghim neo ở mũi, còn lại neo giữa, theo `MAP_ICON_ANCHOR`.
- `NetworkRouteMap.tsx`: chỉ thay nội dung `divIcon`; engine bản đồ giữ nguyên. Xe có ảnh tài xế vẫn giữ khung avatar tròn vì ảnh là nội dung, không phải icon.
- `NetworkRouteMap.scss`: thêm style `__icon`, bỏ style `__point` không còn dùng.

**Test:** sửa hoặc thêm test cạnh từng file trên. `registerMapIcons` được mock ở `useDispatchMapInstance.test.tsx`, `MapShell.test.tsx`, `TmsFlowMap.test.tsx`. Mock chỉ thay `installMapIcons` (jsdom không giải mã được ảnh) và giữ cấu hình layer thật.

## Quyết định

- **Offset ghim `[0, 0]`, popup offset theo từng hướng.** Ghim mới có mũi ở đáy khung nên neo `bottom` là đủ; offset cũ `[0, 5]` là dành cho chấm tròn 10px. Popup mở phía trên thì chừa đúng chiều cao ghim (35px), mở phía dưới thì bắt đầu từ mũi ghim.
- **Ảnh giữ chỗ trong suốt** thay vì chờ ảnh giải mã xong rồi mới thêm layer. Nhờ vậy thứ tự layer không đổi và không còn cảnh báo.
- **Không dùng `placeIconLayer` cho ghim A/B.** Layer đó tắt `allow-overlap` dưới zoom 13, nên ghim A/B có thể bị ẩn khi thu nhỏ bản đồ. Ghim A/B luôn phải hiện.
- **Bỏ lớp nhãn biển số trên `VehicleLayer`.** Theo yêu cầu bước 2, biển số chỉ còn trong properties. Ở trang điều phối, xe của lô đang chọn có nhãn biển số trên marker DOM.
- **`temaki@2.3.0` được giữ đúng như patch**, dù npm báo gói đã chuyển sang `@ideditor/temaki`.
- **Không đổi `#475569` / `#2563eb` ngoài bản đồ.** Grep của bước 5 tìm ra các màu này ở tài liệu, xe tải trang trí, form và theme antd. Chúng không mô tả màu icon trên bản đồ nên giữ nguyên, theo ràng buộc "không sửa file ngoài phạm vi bản đồ". Hai chỗ `#475569` còn lại trong `dispatchMapMarkers.ts` là màu chữ phụ trong popup, không phải màu trạng thái.
- Không thêm hay đổi key i18n nào.

## Kết quả kiểm tra (trên `3fda3c4`)

| Lệnh | Exit | Ghi chú |
| --- | --- | --- |
| `npm run typecheck` | 0 | |
| `npm run lint` | 0 | |
| `npm test` | 0 | 300 file, 1721 test đều qua |
| `npm run build` | 0 | Chỉ có cảnh báo chunk > 500 kB, đã có từ trước |
| `grep -rn "createTruckIcon\|createStopPin\|188038\|ea4335" src` | 1 | Không còn kết quả nào |
| `git diff --check f3f1cf7..HEAD` | 0 | |

## Kiểm tra bằng mắt

Không chạy được `npm run dev` để chụp bản đồ thật: app cần đăng nhập qua Lark. Thay vào đó, `icon-sheet.png` chụp bằng Chrome headless một trang tĩnh dựng từ chính các hàm trong code:
- Toàn bộ bộ icon ở theme sáng và tối.
- Marker DOM của trang điều phối: ghim A/B; xe ở các trạng thái, có và không có hướng; xe mất tín hiệu; xe được gán, có vòng nhấn và biển số.
- Icon dashboard Leaflet.
- Bảng màu.

Những gì đã xác nhận trên ảnh: ghim neo ở mũi; mũi tên chỉ đúng hướng (45°, 135°, 200°); xe mất tín hiệu không có mũi tên; không có bóng đổ. Lưu ý: trang tĩnh được dựng qua jsdom, mà jsdom làm rơi `background:transparent` khỏi `style.cssText` khi serialize. Trang chụp thêm lại đúng thuộc tính đó; trình duyệt thật vẫn giữ nó.

Chưa kiểm tra trên bản đồ thật:
- Đổi theme sáng ↔ tối khi đang mở bản đồ.
- Mô hình 3D ở zoom cao.
- Cụm xe.
- Vị trí popup trên Mapbox.

## Sửa sau khi người dùng kiểm tra

Người dùng báo không thấy chú thích đổi. Có hai nguyên nhân:
- Dev server của họ chạy nhánh `feat/tms-unified-navigation`, không phải `feat/map-icons`.
- Có style cũ đè lên chú thích mới mà grep của bước 5 không bắt được:
  - `MapShell.css` tô `.map-legend__pin` thành chấm tròn `#0284c7` / `#ea580c`, có bóng đổ, che SVG mới. Màn điều phối và theo dõi trực tiếp bị ảnh hưởng.
  - `.map-legend__line` có gradient đè màu tuyến.
  - Chú thích dưới bản đồ Leaflet ở chi tiết lô hàng (`TmsFlowMap`) vẫn dùng chấm CSS `tms-map__dot`.

Đã bỏ các style đó và đổi chú thích `TmsFlowMap` sang `LegendPin` / `LegendTruck`. Bài học: lệnh grep tìm theo mã màu không đủ; cần tìm theo tên class (`map-legend__`, `__dot`).

## Việc còn mở

1. **Xung đột khi merge với nhánh `fix/tms-map-flow-bugs`** (Phase 1, chưa commit). Nhánh đó sửa cùng các file: `VehicleLayer`, `DispatchMapLayers`, `MapShell`, `useDispatchMapInstance` (cũng thêm `styleVersion`) và `MapboxDispatchMapCanvas`. Nhánh nào merge sau sẽ phải tự gộp tay.
2. **Halo chọn trên `VehicleLayer`** vẫn dùng màu xanh cũ (`#3b82f6` / `#1d4ed8`). Yêu cầu là giữ halo, nên chưa đổi; có thể đổi sang `MAP_ICON_PALETTE.available` nếu muốn đồng nhất.
3. **Màu tuyến `#1a73e8`** (lớp tuyến, `LegendRouteLine`, `primaryColor`) chưa đổi, vì bước 3 yêu cầu giữ lớp tuyến.
4. **`temaki` đã bị npm đánh dấu deprecated**; cân nhắc chuyển sang `@ideditor/temaki` (chỉ cần đổi đường dẫn import trong `mapIcons.ts`).
5. Cần kiểm tra bằng mắt trên môi trường có đăng nhập: các mục ở phần "Chưa kiểm tra trên bản đồ thật".
