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
// Import tương đối ra khỏi thư mục sẽ lách được các luật theo `@/components/...` bên dưới.
const NO_PARENT_IMPORTS = { group: ['../**'], message: 'Import bằng alias `@/`, không dùng `../`.' }

const boundary = (name, blocked) => ({
  files: [`src/components/${name}/**/*.{ts,tsx}`, `src/pages/${name}/**/*.{ts,tsx}`],
  ignores: ['**/*.test.{ts,tsx}'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [NO_FEATURES, NO_PARENT_IMPORTS, ...(blocked.length ? [{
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
