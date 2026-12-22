# Logistics frontend

React 18 + TypeScript + Vite application using Refine v4, React Router 6,
Ant Design 5, Axios, and TanStack Query 4.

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
├── locales/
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
- Component chung không import component của màn. `forms` được dùng `ui`; `crud` được dùng `ui` và `forms`; `map` và `layout` chỉ dùng `ui`.
- File `.ts` phụ trợ chỉ một component dùng thì nằm cạnh component đó. Từ nơi thứ hai trở đi thì chuyển vào `utils/`, `lib/` hoặc `hooks/`.

`npm run lint` kiểm tra các quy tắc import này theo `eslint.boundaries.js`.

### Đặt test ở đâu

| Loại test | Đặt ở | Tên |
|---|---|---|
| Kiểm tra một file | Cạnh file đó | `LoadForm.test.tsx` |
| Cùng file nhưng tách theo chủ đề | Cạnh file đó | `LoadForm.route.test.tsx` |
| Đi qua nhiều component hoặc màn | `src/tests/integration/` | theo hành vi: `crudDiscardConfirm.test.tsx` |
| Khớp hợp đồng backend | `src/tests/contracts/` | `*.contract.test.ts` |
| Chạy trên trình duyệt | `e2e/` | `*.spec.ts` |

Không đặt tên theo đợt (`Batch1`), theo ticket hay theo `new`.

### Nguyên tắc kiến trúc

1. **Loại file quyết định thư mục**: hook -> `hooks/`, API -> `api/`, type -> `types/`.
2. **Phụ thuộc một chiều**: `App`/`resources` -> `pages` -> `components` -> `hooks` -> `api` -> `types`/`utils`/`lib`/`constants`. Tầng dưới không import tầng trên.
3. **`types/` chỉ chứa type thuần**: không resource config, không endpoint, không hằng số.
4. **Import bằng đường dẫn đầy đủ qua alias `@/`**: không tạo `index.ts` gom export.
5. **Page mỏng**: chỉ ghép component và hook; logic ở hooks, gọi API ở api.
6. **`utils/` là hàm thuần**: không hook React, không gọi API.

## Run locally

```bash
cp .env.example .env
npm install
npm run dev
```

Authentication is configured via Lark SSO and OIDC (Authorization Code + PKCE).
In local development, the login page (`/login`) provides buttons for Lark SSO
and standard OIDC authentication against the Identity Server.
Protected endpoints and OAuth metadata are configured in `public/runtime-config.json`
and `.env`.

### API address (`VITE_API_BASE_URL`)

`VITE_API_BASE_URL` in `.env` is the only place the backend address is set
(read by `src/config/apiBaseUrl.ts`). Use the backend origin; a trailing `/api`
is accepted.

- `npm run dev`: the Vite dev server proxies `/api/**` to this address, so the
  browser stays same-origin and CORS does not apply.
- `npm run build` / deploy: the value is baked into the bundle and the browser
  calls the backend directly, so the backend `CORS_ALLOWED_ORIGINS` must list
  the frontend domain.

```bash
# .env
VITE_API_BASE_URL=https://logictics-api.onrender.com   # Render
# VITE_API_BASE_URL=http://localhost:8080              # Docker Compose (default)
# VITE_API_BASE_URL=http://localhost:18080             # IntelliJ profile "local"
```

Quality checks:

```bash
npm run lint
npm test
npm run build
```

## Backend contract

Production authentication uses Authorization Code + PKCE. Access tokens stay
in memory and the Spring API is called with a Bearer token; the browser never
overrides the tenant with a custom header. Runtime endpoints and OAuth metadata
come from `public/runtime-config.json`, which must not contain secrets.

The production Refine composition lives in `src/App.tsx` (with routing declared
in `src/router/AppRouter.tsx`). API resource contracts, filter/sort allowlists
and update methods live in `src/resources/apiResources.ts`; transport and envelope
adaptation live in `src/providers/data-provider/`.
