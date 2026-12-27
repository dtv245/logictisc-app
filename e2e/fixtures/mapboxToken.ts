/** Bản đồ cần khóa công khai: máy cá nhân đọc từ .env, CI đọc từ secret VITE_MAPBOX_ACCESS_TOKEN và có thể không có. */
export const isMapboxTokenMissing = Boolean(process.env.CI) && !process.env.VITE_MAPBOX_ACCESS_TOKEN;
