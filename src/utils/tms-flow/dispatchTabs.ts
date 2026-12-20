/** Tab của màn Điều phối hợp nhất (/tms/dispatch?tab=...). */
export type DispatchTab = "queue" | "tracking" | "approvals";

export const parseDispatchTab = (value: string | null | undefined): DispatchTab =>
  value === "tracking" || value === "approvals" ? value : "queue";

/** Tab → target của buildTmsUrl, để đổi tab vẫn giữ ngữ cảnh lô/xe. */
export const dispatchTabTarget = {
  queue: "dispatch",
  tracking: "liveTracking",
  approvals: "approvals",
} as const;
