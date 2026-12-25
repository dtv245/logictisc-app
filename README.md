# LogisticsX Frontend

Giao diện web quản lý vận tải (TMS): điều phối, đơn hàng, chuyến, đội xe, tài xế, hóa đơn và lương.

React 18, TypeScript, Vite, Refine v4, React Router 6, Ant Design 5, TanStack Query 4, Axios.
Backend là Spring Boot, nằm ở repo [logictics_api](https://github.com/dtv245/logictics_api).

## Chạy ở máy

Cần Node.js 22 (`.nvmrc`) và một backend đang chạy.

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

Đăng nhập bằng Lark SSO hoặc OIDC (Authorization Code + PKCE).

### Cấu hình

| Nơi đặt | Dùng cho |
|---|---|
| `.env` | Biến `VITE_*`. Danh sách đầy đủ và giá trị mặc định nằm trong `.env.example` |
| `public/runtime-config.json` | Tên app, OAuth, ngôn ngữ mặc định, feature flag. Đổi được mà không cần build lại |

Cả hai đều công khai với người dùng trình duyệt. **Không đặt mật khẩu hay khóa bí mật ở đây.**

`VITE_API_BASE_URL` là nơi duy nhất đặt địa chỉ backend; có hay không có `/api` ở cuối đều được.

| Backend | Giá trị |
|---|---|
| Docker Compose (mặc định trong `.env.example`) | `http://localhost:8080` |
| IntelliJ, profile `local` | `http://localhost:18080` |
| Render | `https://logictics-api.onrender.com` |

- `npm run dev`: Vite chuyển tiếp `/api/**` tới địa chỉ này nên không vướng CORS.
- Bản build: trình duyệt gọi thẳng backend, nên `CORS_ALLOWED_ORIGINS` của backend phải có tên miền của frontend.

Bản đồ cần `VITE_MAPBOX_ACCESS_TOKEN` (loại công khai, bắt đầu bằng `pk.`). Để trống thì bản đồ hiện trạng thái chưa cấu hình.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy môi trường phát triển |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | ESLint, gồm cả luật import giữa các thư mục |
| `npm test` | Unit test và integration test (Vitest) |
| `npm run test:e2e` | Test trên trình duyệt (Playwright); API được giả lập, không cần backend |
| `npm run build` | Kiểm tra kiểu rồi build ra `dist/` |

Lần đầu chạy Playwright cần `npx playwright install chromium`. Muốn dùng Chrome có sẵn trên máy:

```bash
E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --workers=1
```

## Cấu trúc thư mục

Thư mục chia theo loại file, không theo tính năng. `src/features/` đã bị xóa và ESLint chặn import từ đó.

```
src/
├── api/          # hàm gọi API: api/<domain>/<domain>.api.ts
├── components/   # component chung và component riêng từng màn (xem bên dưới)
├── hooks/        # mọi hook: hooks/<domain>/use*.ts
├── pages/        # mỗi màn hình một file: pages/<domain>/
├── resources/    # resource Refine; apiResources.ts là hợp đồng API của resource
├── providers/    # data, auth, access-control, i18n, notification provider của Refine
├── router/       # route, chặn quyền, chuyển hướng
├── types/        # chỉ type thuần: types/<domain>/*.types.ts
├── utils/        # hàm thuần dùng chung, chia theo chủ đề
├── lib/          # axios client, lỗi HTTP, logger, mapbox, crud
├── config/       # đọc biến môi trường và runtime config
├── constants/    # routes, enum
├── styles/       # SCSS toàn cục
├── locales/      # chuỗi hiển thị: vi, en, ja
├── assets/
├── tests/        # test đi qua nhiều file và fixture
├── App.tsx
└── main.tsx
```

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
├── tms-flow/  # màn Điều phối
└── <tên màn>/ # trùng tên với pages/<tên màn>/; tối đa một cấp con
```

### Đặt component ở đâu

| Câu hỏi | Đặt ở |
|---|---|
| Không biết gì về nghiệp vụ, màn nào cũng dùng được? | `ui/`, `forms/`, `crud/`, `map/` hoặc `layout/` |
| Chỉ một màn dùng? | `components/<tên màn>/`, trùng tên với `pages/<tên màn>/` |
| Là component nghiệp vụ nhưng màn khác cũng cần? | Ở lại thư mục của màn sở hữu, khai báo import chéo trong `eslint.boundaries.js` |

- Xếp theo nơi dùng, không theo tên. `DocumentUploadModal` chỉ có màn chi tiết Load dùng, nên thuộc `loads/show/`.
- Thư mục con đặt tên theo màn con hoặc tab (`form`, `show`, `finance`). Không dùng `redesign`, `new`, `v2`.
- Component chung không import component của màn, trừ các ngoại lệ khai báo trong `eslint.boundaries.js`. `forms` được dùng `ui`; `crud` được dùng `ui` và `forms`; `map` và `layout` chỉ dùng `ui`.
- File `.ts` phụ trợ chỉ một component dùng thì nằm cạnh component đó. Từ nơi thứ hai trở đi thì chuyển vào `utils/`, `lib/` hoặc `hooks/`.

`npm run lint` kiểm tra các quy tắc import này theo `eslint.boundaries.js`.

### Đặt test ở đâu

| Loại test | Đặt ở | Tên |
|---|---|---|
| Kiểm tra một file | Cạnh file đó | `LoadForm.test.tsx` |
| Cùng file nhưng tách theo chủ đề | Cạnh file đó | `LoadForm.route.test.tsx` |
| Đi qua nhiều component hoặc màn | `src/tests/integration/` | theo hành vi: `crudDiscardConfirm.test.tsx` |
| Khớp hợp đồng backend | `src/tests/contracts/` | `trip.contract.test.ts` |
| Chạy trên trình duyệt | `e2e/` | `*.spec.ts` |

Không đặt tên theo đợt (`Batch1`), theo ticket hay theo `new`.

### Nguyên tắc kiến trúc

1. **Loại file quyết định thư mục**: hook -> `hooks/`, API -> `api/`, type -> `types/`.
2. **Phụ thuộc một chiều**: `App`/`resources` -> `pages` -> `components` -> `hooks` -> `api` -> `types`/`utils`/`lib`/`constants`. Tầng dưới không import tầng trên.
3. **`types/` chỉ chứa type thuần**: không resource config, không endpoint, không hằng số.
4. **Import bằng đường dẫn đầy đủ qua alias `@/`**: không dùng `../`, không tạo `index.ts` gom export.
5. **Page mỏng**: chỉ ghép component và hook; logic ở hooks, gọi API ở api.
6. **`utils/` là hàm thuần**: không hook React, không gọi API.

## Hợp đồng API với backend

- `src/types/handoff.generated.ts` sinh từ OpenAPI của backend. **Không sửa tay.**
- `src/tests/fixtures/handoff/openapi.json` là bản chụp đường dẫn và schema tại lần sinh gần nhất.
- `src/resources/apiResources.ts` khai báo endpoint, bộ lọc, cách sắp xếp và field được ghi của từng resource.
- `src/providers/data-provider/` gọi API và bóc lớp vỏ response.

Khi backend đổi API, chạy backend ở máy rồi:

```bash
python3 scripts/generate-handoff-types.py --check   # xem lệch gì
python3 scripts/generate-handoff-types.py           # cập nhật type và bản chụp
npm run typecheck && npm test
```

Thêm `--source <URL hoặc file>` để so với backend khác.

Ba lớp chặn lệch:

1. CI so type với bản chụp.
2. `apiPaths.test.ts` báo lỗi khi code gọi đường dẫn không có trong bản chụp.
3. Workflow `api-contract.yml` so bản chụp với backend trên Render mỗi ngày.

Quy ước: access token chỉ giữ trong bộ nhớ và gửi dạng Bearer. Tenant do token quyết định; trình duyệt không gửi header chọn tenant.

### Chức năng đang khóa

Khóa bằng hằng số trong code. Chỉ mở sau khi đã thử với backend thật.

| Chức năng | Hằng số | Lý do |
|---|---|---|
| Sửa đơn | `LOAD_EDIT_ROUND_TRIP_SAFE` | `PUT /api/loads/{id}` ghi đè cả bản ghi nhưng API đọc không trả `externalSourceProvider`, `externalSourceId`, `externalBrokerReference` nên mỗi lần sửa sẽ xóa chúng; đơn có ngày lấy hàng nghiệp vụ bị từ chối (400) |
| Phát hành hóa đơn từ bảng giá | `BILLING_COMMANDS_RUNTIME_VERIFIED` | Rời màn hình trước khi phát hành thì không màn nào phát hành được hóa đơn nháp đó, và tạo lại bị từ chối (409) |
| Tải chứng từ lên | `DOCUMENT_UPLOAD_CONTRACT_CONFIRMED` | Backend chưa có API |
| Xem và tải chứng từ về | Nút tải bị khóa | Backend chưa có API trả nội dung tệp |

## CI và deploy

- `.github/workflows/main.yml` chạy khi có pull request hoặc push vào `main`: lint, so type với bản chụp, test, build và Playwright.
- `render.yaml` cấu hình Render tự build và deploy nhánh `main` thành trang tĩnh. `VITE_MAPBOX_ACCESS_TOKEN` nhập trong trang quản trị Render.
- Deploy backend trước nếu frontend cần API mới.

## Tài liệu khác

- `docs/restructure/PROGRESS.md`: quyết định và tiến độ sắp xếp lại code.
- `docs/UI_UX_IMPLEMENTATION_PROGRESS.md`: tiến độ giao diện.
