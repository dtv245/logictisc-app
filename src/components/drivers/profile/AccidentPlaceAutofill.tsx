/** Điền tọa độ nơi xảy ra tai nạn từ địa chỉ vừa nhập, trừ khi người dùng đã tự nhập tọa độ. */
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";

import { geocodeAddressCoordinates } from "@/api/loads/geocode.api";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";

export const AccidentPlaceAutofill = ({ form }: { form: FormInstance<Record<string, unknown>> }) => {
  const address = Form.useWatch<string | undefined>("address", form);
  const searched = useDebouncedSearch(address?.trim() ?? "", 600);

  useEffect(() => {
    if (!searched || !form.isFieldTouched("address")) return undefined;
    const controller = new AbortController();
    void geocodeAddressCoordinates({ line1: searched }, { signal: controller.signal }).then((found) => {
      const isTyped = form.isFieldTouched("latitude") || form.isFieldTouched("longitude");
      if (!controller.signal.aborted && found && !isTyped) {
        form.setFieldsValue({ latitude: found.latitude, longitude: found.longitude });
      }
    });
    return () => controller.abort();
  }, [form, searched]);

  return null;
};
