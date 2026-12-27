/** Cài đặt AI đang có hiệu lực, chỉ đọc: `GET /api/ai/features` và mặc định ở `GET /api/ai/config`. */
export interface AiSettings {
  /** Bật cho công ty này. */
  dispatchEnabled: boolean;
  gapEnabled: boolean;
  /** Mặc định của máy chủ; khác giá trị trên nghĩa là công ty có cài đặt riêng. */
  defaults: { dispatchEnabled: boolean; gapEnabled: boolean };
  cooldownMinutes: number;
  isAutonomousLocked: boolean;
  maxAsks: number;
  maxTokens: number;
  /** Chỉ có khi đang dùng dịch vụ bên ngoài. */
  model?: string;
  provider?: string;
}

export type AiRunType = "DISPATCH_OPTIMIZATION" | "GAP_EVALUATION";

/** Một dòng của `GET /api/ai/runs`. */
export interface AiRun {
  createdAt: string;
  error?: string;
  id: string;
  inputTokens: number;
  latencyMs: number;
  loadId?: string;
  model?: string;
  outputTokens: number;
  /** Cách ra kết quả, backend ghi ở `promptVersion`. */
  source: string;
  status: string;
  summary?: string;
  type: string;
}

export interface AiRunFilter {
  /** Bắt đầu từ 1 như bảng trên màn. */
  page: number;
  size: number;
  status?: string;
  type?: string;
}
