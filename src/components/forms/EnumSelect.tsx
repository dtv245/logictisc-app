/**
 * Ô chọn theo danh sách mã (enum).
 * Giá trị cũ nằm ngoài danh sách cho phép sẽ không hiện mã thô mà để ô trống,
 * hiện lời nhắc chọn lại và phối hợp với `allowedEnumRule` để chặn lưu trước khi chọn lại.
 */
import { Select, Typography, type SelectProps } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface EnumOption {
  label: ReactNode;
  value: string;
}

export interface EnumSelectProps extends Omit<SelectProps<string>, "options"> {
  /** Câu nhắc khi bản ghi cũ mang giá trị không còn trong danh sách. */
  legacyMessage?: string;
  options: readonly EnumOption[];
}

export const allowedEnumRule = (allowed: readonly string[], message: string) => ({
  validator: async (_: unknown, value: unknown) => {
    if (value == null || value === "") return;
    if (!allowed.includes(String(value))) throw new Error(message);
  },
});

export const EnumSelect = ({ legacyMessage, options, status, value, ...rest }: EnumSelectProps) => {
  const { t } = useTranslation();
  const hasValue = value !== undefined && value !== null && String(value) !== "";
  const isAllowed = !hasValue || options.some((option) => option.value === value);

  return (
    <>
      <Select<string>
        {...rest}
        options={options as SelectProps<string>["options"]}
        status={!isAllowed ? "warning" : status}
        value={isAllowed ? value : undefined}
      />
      {!isAllowed ? (
        <Typography.Text
          data-testid="enum-legacy-notice"
          style={{ display: "block", fontSize: 12, marginTop: 4 }}
          type="warning"
        >
          {legacyMessage ?? t("forms.enum.legacyValue")}
        </Typography.Text>
      ) : null}
    </>
  );
};
