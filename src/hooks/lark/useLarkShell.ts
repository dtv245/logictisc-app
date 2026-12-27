import { useFeatureFlag } from "@/config/useFeatureFlag";

/** Trình duyệt nằm trong Lark tự khai tên, ví dụ "Lark/7.20.5" hoặc "Feishu/7.20.5". */
const LARK_CLIENT = /\b(?:Lark|Feishu)\//iu;

/** App đang mở bên trong Lark và khung dành cho Lark đã được bật. */
export const useLarkShell = (): boolean => useFeatureFlag("larkShell") && LARK_CLIENT.test(navigator.userAgent);
