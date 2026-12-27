import { Button, Flex, type ButtonProps } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface FormFooterBarProps {
  saveButtonProps?: ButtonProps;
  onCancel?: () => void;
  saveText?: ReactNode;
  cancelText?: ReactNode;
  extra?: ReactNode;
  isLoading?: boolean;
}

/**
 * FormFooterBar — Thanh hành động dính đáy (Sticky footer) cho các form dài.
 * Tuân thủ quy tắc:
 * - 1 nút primary duy nhất (Lưu / Tạo)
 * - Nút Hủy phụ
 * - Nút nguy hiểm (nếu có) tách xa về bên trái
 */
export const FormFooterBar = ({
  saveButtonProps,
  onCancel,
  saveText,
  cancelText,
  extra,
  isLoading,
}: FormFooterBarProps) => {
  const { t } = useTranslation();
  // Refine's saveButtonProps.onClick calls form.submit(). A submit button already submits the
  // surrounding form, so keeping both sends every save twice (the second one then gets a 409).
  const submitsForm = (saveButtonProps?.htmlType ?? "submit") === "submit";

  return (
    <div className="form-footer-bar">
      <Flex align="center" gap="middle" justify="space-between" wrap>
        <div>{extra}</div>
        <Flex align="center" gap="small">
          {onCancel && (
            <Button onClick={onCancel} disabled={Boolean(isLoading || saveButtonProps?.loading)}>
              {cancelText ?? t("actions.cancel")}
            </Button>
          )}
          <Button
            type="primary"
            htmlType="submit"
            loading={isLoading}
            {...saveButtonProps}
            onClick={submitsForm ? undefined : saveButtonProps?.onClick}
          >
            {saveText ?? saveButtonProps?.children ?? t("actions.save")}
          </Button>
        </Flex>
      </Flex>
    </div>
  );
};
