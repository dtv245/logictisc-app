import { Modal, Select } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLarkPeople, type LarkRun } from "@/hooks/lark/useLarkSettings";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import type { LarkEmployee } from "@/types/lark/larkSettings.types";

interface LarkLinkModalProps {
  employee?: LarkEmployee;
  isBusy: boolean;
  onClose: () => void;
  run: LarkRun;
}

/** Chọn tay người trong danh bạ Lark cho nhân viên app chưa tự ghép được. */
export const LarkLinkModal = ({ employee, isBusy, onClose, run }: LarkLinkModalProps) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [personId, setPersonId] = useState<string>();
  const people = useLarkPeople(useDebouncedSearch(search), Boolean(employee));
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.link.${key}`, values);

  const save = async () => {
    if (!employee || !personId) return;
    if (await run((source) => source.link(employee.id, personId), text("done", { name: employee.name }))) onClose();
  };

  return (
    <Modal
      afterClose={() => {
        setPersonId(undefined);
        setSearch("");
      }}
      cancelText={t("actions.cancel")}
      confirmLoading={isBusy}
      okButtonProps={{ disabled: !personId }}
      okText={text("save")}
      onCancel={onClose}
      onOk={() => void save()}
      open={Boolean(employee)}
      title={text("title", { name: employee?.name })}
    >
      <p>{text("description")}</p>
      <Select
        aria-label={text("person")}
        filterOption={false}
        loading={people.isFetching}
        notFoundContent={text(people.isError ? "error" : people.isFetching ? "searching" : "empty")}
        onChange={setPersonId}
        onSearch={setSearch}
        optionLabelProp="title"
        options={(people.data ?? []).map(({ email, id, name }) => ({
          label: <TwoLineCell main={name} sub={email} />,
          title: name,
          value: id,
        }))}
        placeholder={text("placeholder")}
        showSearch
        style={{ width: "100%" }}
        value={personId}
      />
    </Modal>
  );
};
