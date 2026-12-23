# Phương án clean: component chung, component riêng từng màn, file test

Repo: `dtv245/logictisc-app`, commit `e998905` (22/12/2026). Thay cho `docs/restructure/mapping.md`, vốn mô tả việc chuyển `src/features/` đã xong.

Phương án giữ quyết định cũ: chia thư mục theo loại file, không quay lại `src/features/`. Chỉ sắp lại bên trong `src/components/`, `src/tests/` và vài file đang nằm sai tầng.

## 1. Hiện trạng

| Vấn đề | Số liệu |
|---|---|
| `src/components/` trộn component chung với khung app | 27 component nằm thẳng ở gốc, cạnh 36 thư mục con |
| Thư mục không ứng với màn nào | `accessorials`, `rates`, `shipment-costs`, `lark-base`: chỉ phục vụ màn Load; `ai` cũng vậy, trừ một panel dùng thêm ở màn Điều phối. `ai-dispatch`: chỉ phục vụ màn Settings |
| Tên thư mục không nói lên nội dung | `loads/redesign`, `trips/redesign`, `resources`, `navigation` |
| Test đặt hai kiểu | 260 file nằm cạnh code, 58 file nằm trong `src/tests/` |
| Tên test theo đợt làm việc | `Batch1CreateModals`, `Batch2CreateModals`, `Batch3CreateModalsCleanup`, `newApiErrorCodes`, `utils.test.ts` |
| `src/features/` quay lại | Xóa ngày 17/12, có lại ngày 20/12 (`features/reports`, 3 file) vì không có gì chặn |
| Import ngược tầng | 6 component import CSS từ `pages/`, 3 hook và 1 file `config/` import từ `components/` |
| Code chết | 21 file không chạy tới từ `main.tsx` |

## 2. Cây thư mục đích

```
src/components/
├── ui/        # hiển thị thuần: StatusTag, EmptyState, ErrorStates, PageHeader, BaseTable…
├── forms/     # ô nhập dùng lại: AddressFields, EntityPicker, FormSection, FormGrid…
├── crud/      # khung CRUD Refine: ResourceListPage, ResourceEditModal, FilterBar, ActionButtons…
├── map/       # bản đồ: MapShell, VehicleLayer, TerminalLayer, TmsFlowMap…
├── layout/    # khung app: AppLayout, AppSider, navConfig, CommandPalette, TmsContextBar…
│
├── loads/     # component riêng của màn Load
│   ├── form/      # tạo và sửa đơn
│   ├── show/      # chi tiết đơn
│   ├── finance/   # tab tài chính
│   └── ai/        # tab AI
├── trips/     # + show/
├── trucks/    # + show/
├── drivers/   # + profile/, attendance/
├── dashboard/ # + economic/, primitives/
├── tms-flow/  # màn Điều phối
├── settings/  # AiConfigModal
└── accidents, containers, customers, documents, dvir, employees, hos-eld,
    invoices, load-board, maintenance, notifications, payments, payroll,
    payslips, products, profitability, settlements, terminals

src/tests/
├── contracts/       # khớp hợp đồng API
├── integration/     # test đi qua nhiều component hoặc nhiều màn
├── locales/
├── accessibility/
├── fixtures/
└── setup.ts, testLocale.ts
```

Từ 36 thư mục con xuống 30, và không còn component nào nằm thẳng ở gốc `src/components/`.

## 3. Quy tắc đặt file

### Component

| Câu hỏi | Đặt ở |
|---|---|
| Không biết gì về nghiệp vụ, màn nào cũng dùng được? | `ui/`, `forms/`, `crud/`, `map/` hoặc `layout/` |
| Chỉ một màn dùng? | `components/<tên màn>/`, trùng tên với `pages/<tên màn>/` |
| Là component nghiệp vụ nhưng màn khác cũng cần? | Ở lại thư mục của màn sở hữu, khai báo import chéo trong `eslint.boundaries.js` |

- **Xếp theo nơi dùng, không theo tên.** `DocumentUploadModal` chỉ có màn chi tiết Load dùng, nên thuộc `loads/show/`. Khi màn thứ hai cần thì mới chuyển.
- **Tối đa một cấp con trong mỗi màn**, đặt tên theo màn con hoặc tab (`form`, `show`, `finance`). Không dùng `redesign`, `new`, `v2`.
- **Chiều import giữa component chung:** `ui` ← `forms` ← `crud`; `map` và `layout` chỉ dùng `ui`. Component chung không import component của màn.
- **File `.ts` phụ trợ** chỉ một component dùng thì nằm cạnh component đó. Từ nơi thứ hai trở đi thì chuyển vào `utils/`, `lib/` hoặc `hooks/`.

Import chéo giữa các màn hiện chỉ còn 8 chỗ, tất cả đều hợp lý:

| Nơi dùng | Component |
|---|---|
| `forms/AddressFields`, `loads/form/LoadFormSections` | `terminals/TerminalSelect` |
| `loads/form/LoadFormSections` | `customers/CustomerQuickCreateLink` |
| `loads/finance/LoadFinancialSummary` | `profitability/ProfitabilitySummary` |
| `loads/show/LoadDispatchTab` | `trips/show/TripDriverAssignments` |
| `loads/show/LoadTripStopsTable` | `trips/show/TripStopActions` |
| `tms-flow/DispatchSuggestionEmpty` | `loads/ai/LoadAiGapPanel` |
| `pages/tms-flow/DispatchPage` | `loads/form/LoadCreateModal` |

### Test

| Loại test | Đặt ở | Tên |
|---|---|---|
| Kiểm tra một file | Cạnh file đó | `LoadForm.test.tsx` |
| Cùng file nhưng tách theo chủ đề | Cạnh file đó | `LoadForm.route.test.tsx` |
| Đi qua nhiều component hoặc màn | `src/tests/integration/` | theo hành vi: `crudDiscardConfirm.test.tsx` |
| Khớp hợp đồng backend | `src/tests/contracts/` | `*.contract.test.ts` |
| Chạy trên trình duyệt | `e2e/` | `*.spec.ts` |

Không đặt tên theo đợt (`Batch1`), theo ticket hay theo `new`.

## 4. Các giai đoạn

`scripts/move-files.mjs` làm phần di chuyển file và sửa import; danh sách từng file nằm trong script. Thêm `--dry` để xem trước. **Phải chạy đúng thứ tự 1 → 4**, và chỉ sang giai đoạn sau khi giai đoạn trước đã đạt:

```bash
npm run typecheck && npm run lint && npm test
```

### Giai đoạn 0: xóa code chết

- [ ] Xóa 11 file không nơi nào import, kèm 2 file test của chúng:
  - `components/{customers,documents,notifications,trucks}/columns.tsx`, `customers/columns.test.tsx`, `documents/columns.test.tsx`
  - `components/loads/LoadTripPanel.tsx`
  - `components/dashboard/primitives/{KeyValueRow,RelativeTime,SectionLabel,StatBlock}.tsx`
  - `types/deckgl.d.ts` (gói deck.gl đã gỡ), `utils/auth/loginParams.ts`
- [ ] `tests/components/tableColumnsUpgrade.test.tsx`: bỏ khối `truckColumns` (2 test) và các import thừa.
- [ ] `resources/registry.ts` dòng 152–153: `loadsResource` bị khai báo hai lần, bỏ một.
- [ ] Xóa `ResourceCreateModal.tsx` và test của nó. Lý do giữ lại (DUP-03) đã hết từ 18/12. Bốn test đang dùng nó cần bỏ phần tương ứng: `resourceFormBackendErrors`, `resourceModalDiscardConfirm`, `resourceModalLayouts`, `tableCrudUx`.

### Giai đoạn 1: đưa test về đúng chỗ (52 file)

- [ ] `node scripts/move-files.mjs --phase 1`
- [ ] Tách `tests/utils/utils.test.ts` thành `asyncStateModel.test.ts`, `singleFlight.test.ts`, `uuid.test.ts` đặt cạnh file gốc trong `utils/`.
- [ ] `vite.config.ts`: rút `test.include` còn `['src/**/*.test.{ts,tsx}']`.

34 file về cạnh code, 18 file xếp lại trong `src/tests/`. Giai đoạn này không đụng code chạy thật.

### Giai đoạn 2: gom component chung (79 file)

- [ ] `node scripts/move-files.mjs --phase 2`

| Đích | Lấy từ |
|---|---|
| `ui/` | gốc `components/`, `table/`, `tms-flow/FlowPanel` |
| `forms/` | thêm `EntityPicker` |
| `crud/` | gốc `components/`, `resources/`, `resources/form/` |
| `map/` | thêm `TmsFlowMap`, `MapboxDispatchMapCanvas` từ `tms-flow/` |
| `layout/` | gốc `components/`, `CommandPalette/`, `navigation/`, `config/AppBootstrap`, `config/BootstrapStateView`, `TmsContextBar`, `TmsContextNav`, chuông thông báo |

### Giai đoạn 3: gom component riêng từng màn (77 file)

- [ ] `node scripts/move-files.mjs --phase 3`

| Đích | Lấy từ |
|---|---|
| `loads/form/` | `loads/` (form, popup tạo, báo giá), `styles/load-summary.scss` |
| `loads/show/` | `loads/` (tài liệu, sự cố, timeline), `lark-base/`, `documents/DocumentUploadModal` |
| `loads/finance/` | `accessorials/`, `rates/`, `shipment-costs/`, `invoices/{PrimaryInvoiceForm,InvoiceIssuedModal}` |
| `loads/ai/` | `ai/` |
| `trips/show/` | `trips/redesign/` và các panel chi tiết chuyến |
| `settings/` | `ai-dispatch/AiConfigModal` và style |
| `drivers/profile/` | `pages/drivers/DriverDetailPage.module.css`, `loads/redesign/ShipmentDetail.scss` |
| `pages/dashboard/` | `pages/tms-flow/OperationsDashboardPage` |
| `router/` | `pages/tms-flow/{TmsFlowRoot,ShipmentRedirectPage}` (chỉ là route, không phải màn) |

Sửa tay, nếu không `contrastAudit.test.ts` sẽ đỏ:

- [ ] `scripts/audit-ux-contrast-scope.mjs`: xóa dòng `"src/components/loads/redesign"`.
- [ ] `DriverDetailPage.module.css` vào `components/` thì bị quét tương phản, lộ 5 màu chữ dưới 4.5:1. Đổi như sau (màu đậm hơn một chút trên màn chi tiết tài xế):

| Class | Cũ | Mới |
|---|---|---|
| `.kpiIconGreen` | `#059669` | `#047857` |
| `.kpiIconAmber` | `#d97706` | `#b45309` |
| `.kpiIconRed`, `.tabCountDanger` | `#dc2626` | `#b91c1c` |
| `.kpiIconNeutral` | `#64748b` | `#475569` |

### Giai đoạn 4: file không phải UI (21 file)

- [ ] `node scripts/move-files.mjs --phase 4`

| Đích | Lấy từ |
|---|---|
| `lib/crud/` | `components/resources/{resourceForms,resourceFilterControls,resourceMutation}.ts` |
| `hooks/resources/` | `components/resources/useResourceEditContract.tsx` |
| `hooks/`, `types/`, `utils/` nhánh `dashboard/` | `features/reports/` (xóa hết `src/features/`), `utils/{monthlyTrend,calculations}.ts` |
| `utils/loads/` | `utils/{loadPricing,loadSchedule,loadUnits}.ts` |
| `lib/mapbox/` | `utils/mapboxContext.ts` |
| `types/ai/` | `api/ai/ai.types.ts` |
| `resources/apiResources.ts` | `pages/resourceRegistry.ts` |

Còn lại một import ngược tầng: `hooks/useLocalizedColumns` dùng `ui/StatusTag`. Hook này trả về cột bảng có JSX nên chấp nhận.

### Giai đoạn 5: chặn tái phát

- [ ] Thêm `eslint.boundaries.js` ở gốc repo (mục 6). Trong `eslint.config.js`, import `boundaries` rồi thêm `...boundaries` vào cuối mảng. CI đã chạy `npm run lint` nên import sai sẽ bị chặn ngay ở PR.
- [ ] `README.md`: thay cây thư mục bằng mục 2, chép quy tắc mục 3. `AGENTS.md` đang nằm trong `.gitignore`, nên agent chạy từ bản clone mới chỉ đọc được README.
- [ ] `README.md`: bỏ 2 link tới `docs/adr/001-…` và `docs/foundation-integration-contract.md` (đã xóa), sửa `src/providers/api/` thành `src/providers/data-provider/`.
- [ ] Xóa `docs/restructure/mapping.md`.

### Giai đoạn 6: việc tiếp theo, làm riêng

Không nằm trong đợt di chuyển vì có sửa nội dung:

- [x] `ShipmentDetail.scss`: 716 dòng nhưng chỉ còn class `.shipment-tabs-modern` được dùng, ở màn chi tiết tài xế. Giữ khối đó, xóa phần còn lại.
- [x] `styles/tms-flow.scss` (3.242 dòng): khoảng 190/301 class không thấy trong code. `_utilities.scss`: khoảng 109/113. Đây là ước lượng theo tên class; cần xem lại trên màn trước khi xóa.
- [x] Tách ba file `integration/createModals.*` thành test cạnh từng popup (`CustomerCreateModal.test.tsx`…).
- [x] Tách 4 file lớn: `AppSider` (712 → 259 dòng), `DispatchMapLayers` (616 → 109), `ResourceDetailView` (606 → 119), `NotificationHeaderIcon` (598 → 86).
- [x] Tách tiếp 25 trong 27 file còn trên 400 dòng (không tính test, locales và file sinh tự động).
- [ ] `pages/trips/show.tsx` và `components/trips/show/TripOverviewPanel.tsx`: chờ phần gắn đơn hàng và sắp xếp điểm dừng của màn chuyến xe được commit, rồi mới tách. Phần đó cũng đang đưa `TripStopsTimeline.tsx` lên trên 400 dòng.

## 5. Cần bạn chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Màn `employees` (4 page, popup tạo, cột bảng) không có route nên không ai mở được. Xóa hay mở lại? | Xóa 6 file giao diện và test. Giữ `employees.resource.ts` vì ô chọn nhân viên trong form Load còn dùng. |
| 2 | Luồng tài xế tự đăng nhập (D-02) đang ẩn: `MyPayslipsPage`, `DriverSelfProfilePage`, `DriverSelfAttendancePanel`, `useMyDriverAttendance`. Giữ hay bỏ? | Bỏ, vì tài xế chỉ là dữ liệu, không đăng nhập. |
| 3 | `scripts/audit-handoff.py`, `generate-handoff-types.py` và `audit-ux-contrast.mjs` không chạy được nữa: tài liệu đầu vào đã bị xóa ở commit `c64744d`. | Xóa hai script audit này (giữ `audit-ux-contrast-scope.mjs`, test đang dùng). Trỏ script sinh type sang file OpenAPI mới của backend, nếu không `handoff.generated.ts` (705 dòng) sẽ không cập nhật được. |

Chưa chốt thì vẫn làm được giai đoạn 0 đến 5.

## 6. `eslint.boundaries.js`

```js
import { readdirSync } from 'node:fs'

// Component chung: tầng nào được import tầng nào.
const SHARED = { ui: [], forms: ['ui'], map: ['ui'], crud: ['ui', 'forms'], layout: ['ui'] }
// Import chéo giữa các màn đang có. Muốn thêm thì phải sửa ở đây, để reviewer thấy.
const CROSS = {
  forms: ['terminals'], // AddressFields -> TerminalSelect
  loads: ['customers', 'profitability', 'terminals', 'trips'],
  'tms-flow': ['loads'], // LoadCreateModal, LoadAiGapPanel
}

const folders = readdirSync('src/components')
const pages = readdirSync('src/pages')
const screens = [...new Set([...folders, ...pages])].filter((name) => !(name in SHARED))
const NO_FEATURES = {
  group: ['@/features/**'],
  message: 'Không dùng src/features. Đặt file theo loại: components/, hooks/, utils/, types/.',
}

const boundary = (name, blocked) => ({
  files: [`src/components/${name}/**/*.{ts,tsx}`, `src/pages/${name}/**/*.{ts,tsx}`],
  ignores: ['**/*.test.{ts,tsx}'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [NO_FEATURES, ...(blocked.length ? [{
        group: blocked.map((other) => `@/components/${other}/**`),
        message: `"${name}" không được import component riêng của màn khác. Dùng chung thì chuyển vào ui/forms/crud/map/layout.`,
      }] : [])],
    }],
  },
})

export const boundaries = [
  { files: ['src/**/*.{ts,tsx}'], rules: { 'no-restricted-imports': ['error', { patterns: [NO_FEATURES] }] } },
  ...screens.map((name) =>
    boundary(name, screens.filter((other) => other !== name && !CROSS[name]?.includes(other)))),
  ...Object.entries(SHARED).map(([name, allowed]) =>
    boundary(name, [...screens, ...Object.keys(SHARED)].filter(
      (other) => other !== name && !allowed.includes(other) && !CROSS[name]?.includes(other)))),
]
```

## 7. Kết quả chạy thử

Chạy trên bản sao của commit `e998905`, chưa đẩy gì lên repo.

| Kiểm tra | Trước | Sau giai đoạn 0–5 |
|---|---|---|
| `tsc` | đạt | đạt (kiểm tra sau từng giai đoạn 1–4) |
| `eslint` | 0 lỗi, 1 cảnh báo | 0 lỗi, cùng 1 cảnh báo đó (đã bật luật chặn mới) |
| Vitest | 1.830 test, 318 file, đạt hết | 1.815 test, 316 file, đạt hết. Bớt 15 test của các file cột đã xóa |
| `vite build` | CSS 362.762 byte | CSS và JS không đổi dung lượng (đo sau giai đoạn 4, trước khi xóa code chết và đổi màu) |
| Playwright | 53 đạt, 3 hỏng, 1 bỏ qua | Không có test hỏng mới. Trong 3 test hỏng sẵn, 2 test vẫn hỏng, 1 test lúc đạt lúc hỏng |

Ba test Playwright hỏng sẵn trên code hiện tại, có thể do môi trường chạy thử (Chromium khác phiên bản, không có Internet): `dashboard-keyboard` (focus-visible, lúc đạt lúc hỏng), `keyboard-focus-overlays` (menu tài chính), `tms-pages-review` (một canvas bản đồ).

Chưa chạy thử: xóa `ResourceCreateModal`, bỏ `loadsResource` trùng, tách `utils.test.ts`, sửa `vite.config.ts` và README. Playwright chạy trước khi xóa code chết và đổi màu.
