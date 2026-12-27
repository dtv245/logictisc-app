/** Ba cách lưu một đơn mới. Chưa đủ thông tin để xếp xe thì nút chính là lưu nháp. */
import { Button, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

export type LoadCreateIntent = "dispatch" | "next";

interface LoadCreateActionsProps {
  isReady: boolean;
  /** Cách lưu đang chạy. */
  savingAs: LoadCreateIntent | null;
  onSave: (intent: LoadCreateIntent) => void;
  /** Bỏ trống khi chưa biết người dùng là ai, vì nháp được giữ riêng cho từng người. */
  onSaveDraft?: (() => void) | undefined;
}

export function LoadCreateActions({ isReady, onSave, onSaveDraft, savingAs }: LoadCreateActionsProps) {
  const { t } = useTranslation();
  const isSaving = savingAs !== null;
  return (
    <Flex gap={8} vertical>
      <Button
        block
        data-testid="load-save-dispatch"
        disabled={!isReady || isSaving}
        loading={savingAs === "dispatch"}
        onClick={() => onSave("dispatch")}
        type={isReady ? "primary" : "default"}
      >
        {t("loadForm.save.dispatch")}
      </Button>
      {onSaveDraft ? (
        <Button block data-testid="load-save-draft" disabled={isSaving} onClick={onSaveDraft} type={isReady ? "default" : "primary"}>
          {t("loadForm.save.draft")}
        </Button>
      ) : null}
      <Button block data-testid="load-save-next" disabled={isSaving} loading={savingAs === "next"} onClick={() => onSave("next")}>
        {t("loadForm.save.next")}
      </Button>
      <Typography.Text type="secondary">{t("loadForm.save.hint")}</Typography.Text>
    </Flex>
  );
}
