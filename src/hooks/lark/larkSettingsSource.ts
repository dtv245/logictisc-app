/** Nơi màn Kết nối Lark lấy dữ liệu. Backend chưa có API nên mặc định là `null`, màn sẽ báo chưa kết nối. */
import { createContext } from "react";

import type { LarkBotChannel, LarkBotKind, LarkCheck, LarkPerson, LarkSettings } from "@/types/lark/larkSettings.types";

export interface LarkSettingsSource {
  check: () => Promise<readonly LarkCheck[]>;
  findPeople: (query: string) => Promise<readonly LarkPerson[]>;
  link: (employeeId: string, personId: string) => Promise<void>;
  load: () => Promise<LarkSettings>;
  resolveConflict: (conflictId: string, keep: "app" | "lark") => Promise<void>;
  sendTest: () => Promise<void>;
  setAutomaticSignIn: (enabled: boolean) => Promise<void>;
  setBotEnabled: (enabled: boolean) => Promise<void>;
  setRule: (kind: LarkBotKind, channel: LarkBotChannel, enabled: boolean) => Promise<void>;
  sync: () => Promise<void>;
  unlink: (employeeId: string) => Promise<void>;
}

export const LarkSettingsSourceContext = createContext<LarkSettingsSource | null>(null);
