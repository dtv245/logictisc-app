import { Button, Flex } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AutoOpen } from "@/components/ui/AutoOpen";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { TerminalCreateModal } from "@/components/terminals/TerminalCreateModal";
import type { Terminal } from "@/types/terminals/terminal.types";
import {
  readRecentSelections,
  rememberRecentSelection,
  type SelectionStorage,
} from "@/utils/crud/recentSelections";

const RECENT_TERMINALS_KEY = "logistics.recentTerminals";

const browserStorage = (): SelectionStorage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export interface TerminalSelectProps {
  /** Lối tắt khác đặt cạnh nút tạo mới. */
  actions?: ReactNode;
  /** `Form.Item` truyền vào để nhãn trỏ đúng ô. */
  id?: string;
  value?: string;
  onChange?: (value: string | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  required?: boolean;
  style?: React.CSSProperties;
  className?: string;
  excludeIds?: readonly string[];
  /** Hiện lối tắt tạo bến bãi mới ngay dưới dropdown. */
  allowCreate?: boolean;
}

/**
 * TerminalSelect — Dropdown chọn Terminal dùng lại cho các form (Load form SCR-T02 cho origin/destination).
 * Hỗ trợ tìm kiếm phía server, giới hạn 50 lựa chọn và debounce 300ms.
 */
export const TerminalSelect = ({
  actions,
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  style,
  className,
  excludeIds,
  allowCreate = false,
}: TerminalSelectProps) => {
  const { t } = useTranslation();
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    const storage = browserStorage();
    return storage ? readRecentSelections(storage, RECENT_TERMINALS_KEY) : [];
  });
  // Mỗi lần bấm "tạo mới" tăng key để modal remount và tự mở lại sau khi hủy.
  const [createRequest, setCreateRequest] = useState(0);

  const handleChange = (next: string | undefined) => {
    onChange?.(next);
    const storage = browserStorage();
    if (storage && next) {
      setRecentIds(rememberRecentSelection(storage, RECENT_TERMINALS_KEY, next));
    }
  };

  const handleCreated = (terminal: Terminal) => {
    handleChange(terminal.id);
    setCreateRequest(0);
  };

  return (
    <div style={style} className={className}>
      <EntityPicker
        {...(id ? { id } : {})}
        resource="terminals"
        value={value}
        onChange={handleChange}
        placeholder={placeholder ?? t("loadForm.stop.placeholder")}
        disabled={disabled}
        required={required}
        excludeValues={excludeIds}
        pageSize={50}
        preferredValues={recentIds}
        labelFormat={(r) => (r.name ? `${r.name} (${r.code ?? ""})` : String(r.id ?? ""))}
      />
      {allowCreate || actions ? (
        <Flex gap={16} wrap>
          {actions}
          {allowCreate ? (
            <Button
              onClick={() => setCreateRequest((current) => current + 1)}
              size="small"
              style={{ paddingInline: 0 }}
              type="link"
            >
              {t("loadForm.stop.createTerminal")}
            </Button>
          ) : null}
        </Flex>
      ) : null}
      {allowCreate && createRequest > 0 && (
        <TerminalCreateModal
          key={createRequest}
          onCreated={handleCreated}
          trigger={(show) => <AutoOpen show={show} />}
        />
      )}
    </div>
  );
};
