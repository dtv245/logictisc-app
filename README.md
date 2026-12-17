# Logistics frontend

React 18 + TypeScript + Vite application using Refine v4, React Router 6,
Ant Design 5, Axios, and TanStack Query 4.

## Cấu trúc thư mục (Target Global Architecture)

Dự án chuẩn hoá theo cấu trúc phân tầng theo loại file ở tầng global, loại bỏ hoàn toàn `src/features/` (chi tiết quy tắc tại `AGENTS.md`):

```
src/
├── api/          # hàm gọi API: api/<domain>/<domain>.api.ts
├── components/   # component dùng lại: components/<domain>/
├── hooks/        # mọi hook: hooks/<domain>/use*.ts
├── pages/        # mỗi màn hình một file: pages/<domain>/
├── resources/    # định nghĩa resource Refine
├── types/        # chỉ type thuần: types/<domain>/*.types.ts
├── utils/        # hàm thuần dùng chung, chia theo chủ đề
├── constants/    # routes, enum
├── lib/          # axios client, query client, i18n
├── locales/
├── App.tsx
└── main.tsx
```

File test nằm cạnh file được test.

### Nguyên tắc kiến trúc:
1. **Loại file quyết định thư mục**: hook -> `hooks/`, API -> `api/`, type -> `types/`.
2. **Chiều phụ thuộc một chiều (DAG)**: `App`/`resources` -> `pages` -> `components` -> `hooks` -> `api` -> `types`/`utils`/`lib`/`constants`. Tầng dưới không import tầng trên.
3. **`types/` chỉ chứa type thuần**: không resource config, không endpoint, không hằng số.
4. **Đường dẫn import tường minh**: Import bằng đường dẫn đầy đủ qua alias `@/`. Không tạo `index.ts` gom export.
5. **Page mỏng**: Chỉ ghép component và hook; logic ở hooks, gọi API ở api.
6. **`utils/` hàm thuần**: Không hook React, không gọi API, dùng từ 3 nơi trở lên.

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
npm run build
```

## Backend contract

Production authentication uses Authorization Code + PKCE. Access tokens stay
in memory and the Spring API is called with a Bearer token; the browser never
overrides the tenant with a custom header. Runtime endpoints and OAuth metadata
come from `public/runtime-config.json`, which must not contain secrets.

The production Refine composition lives in `src/App.tsx` (with routing declared
in `src/router/AppRouter.tsx`). API resource contracts, filter/sort allowlists
and update methods live in `src/pages/resourceRegistry.ts`; transport and envelope
adaptation live in `src/providers/api/`.

See [ADR-001](docs/adr/001-unified-runtime-foundation.md) for the architecture
decision and the [foundation integration contract](docs/foundation-integration-contract.md)
for current API, auth, tenant and resource assumptions.
