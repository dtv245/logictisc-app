import { useOne } from "@refinedev/core";
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";

import { loadAddressCatalog } from "@/utils/geo/addressCatalog";
import { buildTerminalAddressValues } from "@/utils/loads/terminalAutofill";
import { countryDisplayName } from "@/utils/terminals/terminalFormValues";
import type { Terminal } from "@/types/terminals/terminal.types";

export interface TerminalAddressAutofillProps {
  addressPrefix: string;
  /** Tiền tố toạ độ, ví dụ "originLocation" — điền khi Terminal có toạ độ dùng được. */
  coordinatePrefix?: string;
  form: FormInstance;
  terminalField: string;
}

/**
 * Khi chọn bến bãi, điền địa chỉ (và toạ độ nếu có) còn trống từ dữ liệu Terminal.
 *
 * Quy tắc: field người dùng đã chạm (`isFieldTouched`) không bị ghi đè; bến lưu mã quốc gia
 * nên đổi sang tên như ô địa chỉ hiển thị.
 */
export function TerminalAddressAutofill({
  addressPrefix,
  coordinatePrefix,
  form,
  terminalField,
}: TerminalAddressAutofillProps) {
  const terminalId = Form.useWatch(terminalField, form) as string | undefined;
  const query = useOne<Terminal>({
    resource: "terminals",
    id: terminalId ?? "",
    queryOptions: { enabled: Boolean(terminalId), staleTime: 5 * 60 * 1000 },
  });

  const terminal = query.data?.data;

  useEffect(() => {
    if (!terminal || !terminalId) return;
    if (String(terminal.id) !== String(terminalId)) return;
    // Mở đơn để sửa: địa chỉ đã lưu có thể khác địa chỉ của bến, chỉ điền khi người dùng chọn bến.
    if (!form.isFieldTouched(terminalField)) return;

    let active = true;
    void loadAddressCatalog().then((catalog) => {
      if (!active) return;
      const countryField = `${addressPrefix}Country`;
      const values = buildTerminalAddressValues(terminal, addressPrefix, coordinatePrefix);
      for (const [name, value] of Object.entries(values)) {
        if (form.isFieldTouched(name)) continue;
        form.setFieldValue(name, name === countryField ? countryDisplayName(catalog, value) : value);
      }
    });
    return () => {
      active = false;
    };
  }, [addressPrefix, coordinatePrefix, form, terminal, terminalField, terminalId]);

  return null;
}
