/** Dữ liệu mẫu của màn Kết nối Lark: chỉ sống trong kiểm thử, giữ trong bộ nhớ để bấm thử được. */
import type { LarkSettingsSource } from "@/hooks/lark/larkSettingsSource";
import type { LarkBotRule, LarkSettings } from "@/types/lark/larkSettings.types";

const rule = (kind: LarkBotRule["kind"], severity: LarkBotRule["severity"], toGroup: boolean, isGroupLocked = false): LarkBotRule => ({
  isGroupLocked, kind, severity, toGroup, toPerson: true,
});
const syncedAt = "2026-12-24T01:05:00Z";

export const createLarkSettingsSample = (): LarkSettingsSource => {
  let state: LarkSettings = {
    base: {
      environment: "test",
      tables: [
        { conflicts: [], key: "loads", lastSyncedAt: syncedAt, rows: 8 },
        {
          conflicts: [{ appValue: "0903 118 204", field: "Số điện thoại", id: "c-1", larkValue: "0903 118 240", record: "Lê Minh Tuấn" }],
          key: "drivers", lastSyncedAt: syncedAt, rows: 6,
        },
      ],
    },
    bot: {
      groupName: "Nhóm điều phối",
      isEnabled: true,
      rules: [
        rule("LOAD_EXCEPTION", "CRITICAL", true), rule("LOAD_OVERDUE", "HIGH", true), rule("LOAD_DELIVERY_RISK", "MEDIUM", true),
        rule("LOAD_WITHOUT_TRUCK", "HIGH", true), rule("DRIVING_LIMIT_NEAR", "HIGH", true), rule("TRUCK_SIGNAL_LOST", "MEDIUM", false),
        rule("LOAD_DELIVERED", "INFO", false), rule("DISPATCH_PROPOSAL_READY", "INFO", false), rule("DRIVER_DOCUMENT_EXPIRY", "MEDIUM", true),
        rule("TRUCK_DOCUMENT_EXPIRED", "HIGH", true), rule("POD_MISSING", "MEDIUM", true), rule("INVOICE_DRAFT_PENDING", "MEDIUM", true),
        rule("INVOICE_OVERDUE", "HIGH", false), rule("PAYMENT_UNMATCHED", "INFO", false), rule("PAYROLL_REMINDER", "INFO", false, true),
        rule("REPORT_READY", "INFO", false, true), rule("GENERAL", "INFO", false),
      ],
      windows: { CRITICAL: "ANYTIME", HIGH: "SHIFT", INFO: "DIGEST", MEDIUM: "WORK_HOURS" },
    },
    employees: [
      { id: "e-1", isLinked: true, name: "Lê Thị Lan", title: "Điều phối viên" },
      { id: "e-2", isLinked: true, name: "Trần Thu Hoa", title: "Kế toán" },
      { id: "e-3", isLinked: false, name: "Đỗ Văn Hải", title: "Quản lý bãi" },
      { id: "e-4", isLinked: true, name: "Nguyễn Quốc Huy", title: "Chủ doanh nghiệp" },
      { id: "e-5", isLinked: true, name: "Phan Mỹ Linh", title: "Chăm sóc khách hàng" },
    ],
    signIn: {
      appName: "LogisticsX", callbackUrl: "https://app.example.invalid/auth/callback", isAutomatic: true, isEnabled: true, maskedAppId: "cli_••••8f2c",
    },
  };
  const setLinked = async (id: string, isLinked: boolean) => {
    state = { ...state, employees: state.employees.map((employee) => (employee.id === id ? { ...employee, isLinked } : employee)) };
  };

  return {
    check: async () => [
      { isOk: true, part: "credentials" },
      { detail: "bitable:app", isOk: false, part: "permissions" },
      { isOk: true, part: "callback" },
    ],
    findPeople: async (query) =>
      [
        { email: "hai.do@example.invalid", id: "p-1", name: "Đỗ Văn Hải" },
        { email: "hai.tran@example.invalid", id: "p-2", name: "Trần Hải" },
      ].filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())),
    link: (employeeId) => setLinked(employeeId, true),
    load: async () => state,
    resolveConflict: async (id) => {
      const tables = state.base.tables.map((table) => ({ ...table, conflicts: table.conflicts.filter((conflict) => conflict.id !== id) }));
      state = { ...state, base: { ...state.base, tables } };
    },
    sendTest: async () => undefined,
    setAutomaticSignIn: async (isAutomatic) => {
      state = { ...state, signIn: { ...state.signIn, isAutomatic } };
    },
    setBotEnabled: async (isEnabled) => {
      state = { ...state, bot: { ...state.bot, isEnabled } };
    },
    setRule: async (kind, channel, enabled) => {
      const field = channel === "group" ? "toGroup" : "toPerson";
      const rules = state.bot.rules.map((item) => (item.kind === kind ? { ...item, [field]: enabled } : item));
      state = { ...state, bot: { ...state.bot, rules } };
    },
    sync: async () => undefined,
    unlink: (employeeId) => setLinked(employeeId, false),
  };
};
