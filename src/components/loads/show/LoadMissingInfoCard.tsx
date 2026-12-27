/** Thông tin còn thiếu của đơn, nhập và lưu ngay trên trang chi tiết. */
import { Button, Card, Flex, Form } from "antd";
import { useTranslation } from "react-i18next";

import { LoadMissingInfo } from "@/components/loads/LoadMissingInfo";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { useLoadMissingInfo } from "@/hooks/loads/useLoadMissingInfo";
import type { Load } from "@/types/loads/load.types";

export function LoadMissingInfoCard({ load }: { load: Load }) {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const info = useLoadMissingInfo(load);
  const canEdit = useCanEditLoad();
  if (info.cards.length === 0) return null;
  const canSave = canEdit && info.canSaveInline && info.cards.some(({ fields }) => fields.length > 0);

  return (
    <Card id="load-missing">
      <Flex gap={16} vertical>
        <LoadMissingInfo form={form} info={info} load={load} />
        {canSave ? (
          <div>
            <Button loading={info.isSaving} onClick={() => form.submit()}>{t("loadList.missing.save")}</Button>
          </div>
        ) : null}
      </Flex>
    </Card>
  );
}
